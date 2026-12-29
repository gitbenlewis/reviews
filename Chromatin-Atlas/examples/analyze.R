# Run in the unpacked examples directory with Rscript --vanilla analyze.R [X01 ...].
script <- sub("^--file=", "", grep("^--file=", commandArgs(FALSE), value = TRUE))
root <- file.path(dirname(normalizePath(script)), "data")
read_table <- function(name) {
  read.csv(file.path(root, paste0(name, ".csv")), check.names = FALSE, stringsAsFactors = FALSE,
           na.strings = "", fileEncoding = "UTF-8", colClasses = "character")
}
region <- read_table("region")
start <- as.numeric(region$start)
end <- as.numeric(region$end)
width <- end - start
files <- read_table("files")
build <- setNames(files$assembly, files$id)
peaks <- read_table("peaks")
atac <- subset(peaks, track == "ATAC-seq")
first <- atac[atac$start == atac$start[1] & atac$end == atac$end[1] & as.numeric(atac$offset) >= 0, ]

# Local one-base mask for this small interval. BED ends are excluded.
coverage <- function(title) {
  mask <- rep(FALSE, width)
  x <- peaks[peaks$track == title, ]
  for (i in seq_len(nrow(x))) {
    left <- max(start, as.numeric(x$start[i]))
    right <- min(end, as.numeric(x$end[i]))
    if (right > left) mask[seq.int(left - start + 1, right - start)] <- TRUE
  }
  mask
}
a <- coverage("ATAC-seq")
b <- coverage("H3K27ac")
c4 <- coverage("H3K4me3")
d <- coverage("H3K27me3")
quality <- read_table("qc")
qc <- function(id, field) as.numeric(quality$value[quality$file == id & quality$field == field])
bams <- c("ENCFF534DCE", "ENCFF128WZG", "ENCFF077FBI")
mito <- sapply(bams, function(id) 100 * qc(id, "mito_reads") / (qc(id, "mito_reads") + qc(id, "non_mito_reads")))
tss <- sapply(bams, qc, field = "tss_enrichment")
reported <- read_table("reported")
r <- as.list(setNames(as.numeric(reported$value), reported$key))
medians <- sort(c(r$wilcox, r$lrClusters, r$lrPeaks))
proteins <- read_table("proteins")
cells <- read_table("sites")
k4 <- subset(cells, accession == "P68431" & site == "4" & label == "me3")
families <- table(factor(proteins$family, levels = c("H1", "H2A", "H2B", "H3", "H4")))
direct <- r$ltp + r$htp
retrieved <- direct + r$isd
article <- retrieved + r$iss
# Count each overlapping ambiguous label once, excluding CL1b from the comparison.
retrieved_cells <- subset(cells, level != "1b")
positions <- with(retrieved_cells, paste(accession, sequencePosition))
overlaps_label <- function(label, specific) {
  sum(positions[retrieved_cells$label == label] %in% positions[retrieved_cells$label %in% specific])
}
flagged <- overlaps_label("meX (K)", c("me (K)", "me2", "me3")) +
  overlaps_label("meX (R)", c("Nω-me", "sym/asym me2", "sym me2", "asym me2")) +
  overlaps_label("sym/asym me2", c("sym me2", "asym me2"))
optimal <- qc("ENCFF843VHC", "N_optimal")
conservative <- qc("ENCFF843VHC", "N_conservative")

cg <- subset(read_table("wgbs"), reference == "CG")
cg$coverage <- as.numeric(cg$coverage)
cg$percent <- as.numeric(cg$percent)
left <- subset(cg, file == "ENCFF750NZN")
right <- subset(cg, file == "ENCFF610YDF")
joined <- merge(left, right, by = c("chrom", "start", "strand"), all = TRUE)
common <- subset(joined, !is.na(coverage.x) & !is.na(coverage.y))
at_depth <- function(minimum) sum(common$coverage.x >= minimum & common$coverage.y >= minimum)
hic <- function(field) qc("ENCFF080DPJ", field)
pairs <- hic("sequenced_read_pairs")
unique_pairs <- hic("total_unique")
contacts <- hic("hic_contacts")
cis <- hic("intra_chromosomal")
trans <- hic("inter_chromosomal")
long_cis <- hic("long_range_greater_than_20kb")
overlaps <- function(chr, x, y) chr == region$chrom & as.numeric(x) < end & as.numeric(y) > start
loops <- read_table("loops")
l1 <- with(loops, overlaps(chrom1, start1, end1))
l2 <- with(loops, overlaps(chrom2, start2, end2))
domains <- read_table("domains")
orders <- 2:5
values <- list(
  X01 = c(width, start + 1, end, as.numeric(build["ENCFF333TAT"] == build["ENCFF001TOL"])),
  X02 = sort(as.numeric(first$start) + as.numeric(first$offset)),
  X03 = c(nrow(atac), nrow(unique(atac[c("start", "end")])), sum(a), 100 * mean(a),
          100 * qc("ENCFF333TAT", "frip"), mito, which.max(tss), max(tss)),
  X04 = c(100 * r$v2In / r$v2All, 100 * r$multiIn / r$multiAll),
  X05 = c(medians, diff(range(medians)), r$pseudo),
  X06 = c(as.numeric(k4$site), as.numeric(k4$sequencePosition), as.numeric(families), sum(families)),
  X07 = c(direct, retrieved, article, nrow(cells), nrow(cells) - article, flagged, nrow(cells) - flagged),
  X08 = sapply(c("ENCFF038DDS", "ENCFF909PMV"), function(id) 100 * qc(id, "nreads_in_peaks") / qc(id, "nreads")),
  X09 = c(optimal, conservative, optimal - conservative),
  X10 = 100 * c(mean(b), mean(c4), mean(d)),
  X11 = c(nrow(left), nrow(right), nrow(common), nrow(joined), sum(common$called.x == "CG" & common$called.y == "CG")),
  X12 = sapply(c(1, 5, 10), at_depth),
  X13 = c(mean(common$percent.x), mean(common$percent.y), weighted.mean(common$percent.x, common$coverage.x),
          weighted.mean(common$percent.y, common$coverage.y)),
  X14 = c(100 * r$discordant / r$tested, 100 * r$selected / r$subset),
  X15 = c(pairs, unique_pairs, contacts, 100 * contacts / pairs, 100 * contacts / unique_pairs),
  X16 = c(cis, trans, cis + trans, 100 * cis / contacts, long_cis, 100 * long_cis / cis),
  X17 = c(sum(l1 | l2), sum(l1 & l2), sum(with(domains, overlaps(chrom, start, end)))),
  X18 = c(choose(orders, 2), max(orders) - 1),
  X19 = c(2 * r$h1Loops / r$h1Anchors, 2 * r$hffLoops / r$hffAnchors),
  X20 = c(sum(a), sum(a & b), 100 * sum(a & b) / sum(a), sum(a & b & c4))
)
requested <- commandArgs(trailingOnly = TRUE)
if (!length(requested)) requested <- names(values)
for (key in requested) {
  if (!key %in% names(values)) stop("Unknown exercise ", key)
  cat(paste(c(key, sprintf("%.17g", values[[key]])), collapse = "\t"), "\n", sep = "")
}
