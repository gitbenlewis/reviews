# Keep ranked route summaries and component checks. Omit sample identifiers and objects.
args <- commandArgs(TRUE)
tmp <- function(name) file.path(args[2], paste0("multi-", name, ".rds"))
d <- readRDS(tmp("design"))[c("support", "de", "filtered", "types")]
gc()
scores <- as.data.frame(readRDS(tmp("priority"))$group_prioritization_tbl)
gc()
activity <- as.data.frame(readRDS(tmp("activity"))$ligand_activities)
activity <- unique(activity[activity$direction_regulation == "up", c("contrast","receiver","ligand","activity")])
gc()
scores$top_group <- NULL
scores <- unique(scores)
a <- read.delim(file.path(args[2], "audit-cells.tsv"))
tab <- table(a$patient, a$tum.norm, a$celltype_alt)
ok <- apply(tab >= 5, c(1,3), all)
shared <- crossprod(ok)
stopifnot(all(vapply(d$support, function(s) shared[s$label, s$label] == s$pairs, logical(1))))
ids <- function(x) paste(x$sender, x$receiver, x$ligand, x$receptor, sep = "|")
directions <- c("Tumor-Normal","Normal-Tumor")
pieces <- setNames(lapply(directions, function(direction) {
  x <- scores[scores$contrast == direction, ]
  stopifnot(nrow(x) > 0, !anyDuplicated(ids(x)))
  x <- x[order(-x$prioritization_score, ids(x), method = "radix"), ]
  x$rank <- rank(-x$prioritization_score, ties.method = "min", na.last = "keep")
  x$within <- ave(seq_len(nrow(x)), x$sender, x$receiver, FUN = seq_along)
  x
}), directions)
keep <- unique(unlist(lapply(pieces, function(x) {
  ids(x)[is.finite(x$rank) & (x$rank <= 20 | x$within <= 2)]
})))
summary <- lapply(pieces, function(x) {
  n <- nrow(x)
  eligible <- is.finite(x$rank)
  z <- x[eligible & ids(x) %in% keep, ]
  de <- d$de[d$de$contrast == z$contrast[1], ]
  ac <- activity[activity$contrast == z$contrast[1], ]
  stat <- function(label, gene, field) {
    pos <- match(paste(label, gene), paste(de$cluster_id, de$gene))
    stopifnot(!anyNA(pos))
    de[[field]][pos]
  }
  rows <- data.frame(rank = z$rank, within = z$within, sender = z$sender, receiver = z$receiver,
                     ligand = z$ligand, receptor = z$receptor, score = z$prioritization_score,
                     pairs = shared[cbind(match(z$sender, rownames(shared)), match(z$receiver, colnames(shared)))],
                     activity = ac$activity[match(paste(z$receiver,z$ligand), paste(ac$receiver,ac$ligand))],
                     ligandFC = stat(z$sender,z$ligand,"logFC"), ligandP = stat(z$sender,z$ligand,"p_val"),
                     ligandAdj = stat(z$sender,z$ligand,"p_adj"),
                     receptorFC = stat(z$receiver,z$receptor,"logFC"), receptorP = stat(z$receiver,z$receptor,"p_val"),
                     receptorAdj = stat(z$receiver,z$receptor,"p_adj"),
                     ligandDE = (z$scaled_lfc_ligand + z$scaled_p_val_ligand_adapted)/2,
                     receptorDE = (z$scaled_lfc_receptor + z$scaled_p_val_receptor_adapted)/2,
                     response = z$max_scaled_activity, ligandRNA = z$scaled_pb_ligand,
                     receptorRNA = z$scaled_pb_receptor, fraction = z$fraction_expressing_ligand_receptor)
  stopifnot(nrow(rows)>0, !anyNA(rows), all(abs(rows$score - rowMeans(rows[,c("ligandDE","receptorDE",
            "response","ligandRNA","receptorRNA","fraction")])) < 1e-10))
  print(head(rows[,1:9],3))
  programs <- lapply(sort(d$types), function(k) {
    t <- de[de$cluster_id == k, ]
    list(receiver = k, tested = nrow(t),
         up = sum(t$logFC >= .75 & t$p_val <= .05, na.rm = TRUE),
         down = sum(t$logFC <= -.75 & t$p_val <= .05, na.rm = TRUE))
  })
  list(total = n, finite = sum(eligible), programs = programs, rows = rows)
})
jsonlite::write_json(list(support = d$support, filtered = d$filtered, runs = summary),
                     "data/multi.json", digits = 11, auto_unbox = TRUE)
