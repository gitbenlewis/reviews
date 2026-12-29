# Compact, reconstructible summaries of supplied skin networks and local refits.
suppressPackageStartupMessages(library(Matrix))
args <- commandArgs(TRUE)
src <- function(name) file.path(args[1], name)
tmp <- function(name) file.path(args[2], paste0(name, ".rds"))
load(src("CellChatDB.human.rda"))
load(src("skin.rda"))
db <- CellChatDB.human
dbi <- db$interaction
expand <- function(key, tab) {
  if (key == "") return(character())
  if (!key %in% rownames(tab)) return(key)
  members <- unname(unlist(tab[key, , drop = FALSE]))
  members[!is.na(members) & members != ""]
}
annotation <- function(i, database = CellChatDB.human) {
  db <- database
  x <- db$interaction[i, ]
  mods <- c(agonist = x$agonist, antagonist = x$antagonist,
            activating = x$co_A_receptor, inhibitory = x$co_I_receptor)
  modifiers <- lapply(mods[mods != ""], function(k) list(name = unname(k), genes = I(expand(k, db$cofactor))))
  list(pathway = x$pathway_name, ligand = x$ligand, receptor = x$receptor,
       send = I(expand(x$ligand, db$complex)), receive = I(expand(x$receptor, db$complex)),
       modifiers = modifiers, evidence = x$evidence, category = x$annotation)
}
sample_counts <- function(meta, labels) {
  samples <- if ("patient.id" %in% names(meta)) meta$patient.id else meta$samples
  tab <- table(factor(meta$labels, levels = labels), droplevels(factor(samples)))
  matrix(as.integer(tab), nrow = length(labels))
}
summarize_fit <- function(file, study, deposit = FALSE) {
  x <- attributes(readRDS(file))
  net <- x$net
  scores <- net$prob
  groups <- dimnames(scores)[[1]]
  ids <- dimnames(scores)[[3]]
  p <- net$pval
  stopifnot(identical(groups, dimnames(scores)[[2]]), !anyDuplicated(ids),
            identical(dimnames(scores), dimnames(p)), all(p >= 0 & p <= 1),
            all(is.finite(scores)), all(scores >= 0), identical(rownames(x$LR$LRsig), ids))
  adm <- scores
  adm[p >= .05] <- 0
  counts <- apply(adm > 0, 1:2, sum)
  weights <- apply(adm, 1:2, sum)
  stopifnot(max(abs(counts - net$count)) == 0, max(abs(weights - net$weight)) < 1e-10)
  path <- x$DB$interaction[ids, "pathway_name"]
  stopifnot(identical(as.character(path), as.character(x$LR$LRsig$pathway_name)))
  eligible <- scores
  eligible[p > .05] <- 0
  netP <- x$netP$prob
  for (key in unique(path)) {
    m <- apply(eligible[, , path == key, drop = FALSE], 1:2, sum)
    if (key %in% dimnames(netP)[[3]]) stopifnot(max(abs(m - netP[, , key])) < 1e-10)
    else stopifnot(all(m == 0))
  }
  if (study != "tumor") {
    meta <- data_humanSkin$meta
    meta <- meta[meta$condition == study, , drop = FALSE]
    stopifnot(identical(rownames(meta), rownames(x$meta)),
              identical(as.character(meta$labels), as.character(x$idents)))
  } else meta <- x$meta
  if (deposit) {
    params <- x$options$parameter
    stopifnot(params$nboot == 100, params$seed.use == 1, params$raw.use, !params$population.size,
              params$type.mean == "triMean")
  }
  cells <- sample_counts(meta, groups)
  ix <- which(scores > 0, arr.ind = TRUE)
  rows <- data.frame(i = ix[,1] - 1, j = ix[,2] - 1, id = ids[ix[,3]], value = scores[ix], p = p[ix])
  cat(study, nrow(x$DB$interaction), length(ids), nrow(rows), sum(counts), sum(rows$p == .05), "\n")
  out <- list(groups = groups, samples = cells, database = nrow(x$DB$interaction),
              tested = ids, positives = rows, count = unname(counts), weight = unname(weights),
              pathways = I(dimnames(netP)[[3]]), total = sum(counts), boundary = sum(rows$p == .05))
  if (deposit) {
    used <- unique(c(as.character(rows$id), "CCL19_CCR7", "CXCL12_CXCR4", "IL2_IL2RA_IL2RB_IL2RG"))
    out$links <- setNames(lapply(used, annotation, database = x$DB), used)
  }
  if (study == "NL") {
    out$filteredP <- p["Inflam. FIB", "Inflam. DC", "CCL19_CCR7"]
  }
  if (study == "tumor") {
    signal <- x$data.signaling
    grouped <- lapply(groups, function(k) {
      expression <- as.matrix(signal[, x$idents == k]) / max(signal)
      fun <- if (x$options$parameter$type.mean == "triMean") {
        function(z) sum(quantile(z, c(.25,.5,.5,.75)))/4
      } else function(z) mean(z, trim = .1)
      apply(expression, 1, fun)
    })
    selected <- intersect(rownames(signal), c("TGFB1","TGFB2","TGFB3","TGFBR1","TGFBR2","TGFBR3",
                                             "CXCL12","CXCR4","ACKR3","INHBA","ACVR1B","ACVR2A","BMP8A"))
    out$expression <- setNames(lapply(selected, function(g) unname(sapply(grouped, "[", g))), selected)
  }
  out
}
runs <- list(LS = summarize_fit(src("lesion.rds"), "LS", TRUE),
             NL = summarize_fit(src("reference.rds"), "NL", TRUE))
for (study in c("LS", "NL", "tumor")) {
  for (setting in c("tri", "trim", "weighted")) {
    key <- paste(study, setting, sep = "-")
    runs[[key]] <- summarize_fit(tmp(key), study)
    stopifnot(identical(runs[[key]]$tested, runs[[paste0(study, "-tri")]]$tested))
  }
}
before <- readRDS(tmp("NL-sentinel"))
sentinel <- c(before$prob["Inflam. FIB", "Inflam. DC", "CCL19_CCR7"],
              before$pval["Inflam. FIB", "Inflam. DC", "CCL19_CCR7"])
focus <- dbi$ligand %in% c("TGFB2", "TGFB3", "CXCL12", "INHBA", "BMP8A", "CCL19")
# Include interaction definitions used in the comparison, plus every positive skin record.
selected <- unique(c(rownames(dbi)[focus], unlist(lapply(runs[-(1:2)], function(x) x$positives$id)), "IL2_IL2RA_IL2RB",
                     runs[["tumor-tri"]]$tested))
stopifnot(!anyNA(match(selected, rownames(dbi))))
links <- setNames(lapply(selected, annotation), selected)
studies <- list()
for (k in c("LS", "NL")) {
  s <- runs[[k]]
  t <- runs[[paste0(k, "-tri")]]
  stopifnot(identical(s$groups, t$groups), identical(s$samples, t$samples))
  common <- intersect(s$tested, t$tested)
  a <- s$positives
  b <- t$positives
  ab <- merge(a[a$id %in% common, ], b[b$id %in% common, ], by = c("i","j","id"), all = TRUE)
  ab[is.na(ab)] <- 0
  studies[[k]] <- list(common = length(common), maxAbsDiff = max(abs(ab$value.x - ab$value.y)),
                       changed = sum(abs(ab$value.x - ab$value.y) > 1e-8),
                       savedOnly = I(setdiff(s$tested, t$tested)), refitOnly = I(setdiff(t$tested, s$tested)))
}
jsonlite::write_json(list(runs = runs, sentinel = sentinel, comparison = studies, links = links,
                          counts = c(nrow(dbi), nrow(db$complex), nrow(db$cofactor))),
                     "data/chat.json", auto_unbox = TRUE, digits = 11)
