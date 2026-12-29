# Run with Rscript --vanilla answers.R. Only base R and its standard packages are used.
script <- sub("^--file=", "", grep("^--file=", commandArgs(), value=TRUE)[1])
here <- dirname(normalizePath(script))
read_table <- function(name) {
  read.csv(file.path(here, paste0(name, ".csv")), check.names=FALSE, stringsAsFactors=FALSE,
           na.strings="", fileEncoding="UTF-8")
}
obs <- read_table("observations")
value <- function(key) obs$value[match(key, obs$id)]
percent <- function(key) 100 * value(key) / obs$denominator[match(key, obs$id)]
out <- sprintf("E01  Motifs inside peaks %.1f%%", percent("motif"))
out[2] <- sprintf("E02  Cut fractions %.2f%% and %.2f%% | HbF cells %g%% | RNA %g%%",
                  percent("WT"), percent("D3"), value("hbf"), value("hbg"))
edges <- read_table("circuit")
path <- edges[match(c("R2", "R3", "R4", "R5"), edges$id), ]
stopifnot(all(head(path$target, -1) == tail(path$source, -1)))
out[3] <- sprintf("E03  Path sign %+d", prod(c(positive=1, negative=-1)[path$sign]))

fits <- read_table("decay")
kd <- fits$kd[match(c("CDKN1A", "DDB2"), fits$gene)]
half <- log(0.5) / log(1 - kd)
time <- read_table("timecourse")
out[4] <- sprintf("E04  Half-times %.2f and %.2f h | at 3 h %.2f%% and %.2f%% | CDKN1A peak %g h",
                  half[1], half[2], 100*(1-kd[1])^3, 100*(1-kd[2])^3, time$hour[which.max(time$mean)])
stages <- read_table("stages")
p5 <- subset(stages, stage == "P5")
out[5] <- sprintf("E05  P5 %g profiles from %g donors | %g profiles overall",
                  p5$profiles, p5$donors, sum(stages$profiles))

g <- read_table("gene_pairs")
rho <- with(g, cross / sqrt(ss_gene*ss_partner))
stopifnot(all(g$gene != g$partner), all(abs(g$r - rho) < 1e-7))
degree <- tapply(((1+rho)/2)^4, g$gene, sum)
hub <- names(which.max(degree))
best <- read_table("predictors")
best <- best[which.max(best$importance), ]
out[6] <- sprintf("E06  r %.6f | ISG15 k %.4f | hub %s %.4f | predictor %s %.4f",
                  rho[g$gene == "ISG15" & g$partner == "IFIT1"], degree["ISG15"],
                  hub, degree[hub], best$source, best$importance)
pairs <- read_table("donor_pairs")
diffs <- with(pairs, log2(1 + 1e6*stim_gene/stim_library) - log2(1 + 1e6*control_gene/control_library))
omit <- (sum(diffs) - diffs)/(length(diffs) - 1)
out[7] <- sprintf("E07  Positive %d/%d | mean %.4f | leave-one-out %.4f to %.4f",
                  sum(diffs>0), length(diffs), mean(diffs), min(omit), max(omit))
cover <- read_table("target_coverage")
out[8] <- sprintf("E08  SCENIC count ratio %.2f%% | STAT1 mapped %d/%d | shortlist union %d, common %d",
                  percent("brain"), cover$mapped, cover$eligible, cover$union_size, cover$intersection_size)
links <- read_table("released_edges")
extra <- subset(links, prior_regions == 0 & extra_prior == 1)
tf_region <- TRUE
region_gene <- FALSE
out[9] <- sprintf("E09  Complete triplet %d | extra-only %d rows across %d pairs",
                  as.integer(tf_region && region_gene), nrow(extra), nrow(unique(extra[c("source","target")])))

ranked <- read_table("shared")
ranked <- ranked[order(-ranked$CellOracle, ranked$source, ranked$target, method="radix"), ]
stopifnot(all(ranked$joint == ranked$binding * ranked$perturbation))
ap <- function(labels, scores) {
  if (!any(labels)) return("undefined")
  # Each tied block contributes once, at its last position.
  ends <- cumsum(rle(scores)$lengths)
  hits <- cumsum(labels)[ends]
  sprintf("%.7f", sum(diff(c(0, hits)) * hits/ends)/sum(labels))
}
out[10] <- sprintf("E10  1:10 baseline %.2f%% | first 25 hits %d and %d | binding AP %s | joint AP %s",
                   100/11, sum(head(ranked$binding, 25)), sum(head(ranked$perturbation, 25)),
                   ap(ranked$binding, ranked$CellOracle), ap(ranked$joint, ranked$CellOracle))
targets <- function(label) links$target[links$cluster == label & links$source == "Gata1"]
a <- targets("Ery_4")
b <- targets("MEP_0")
common <- length(intersect(a,b))
all_targets <- length(union(a,b))
out[11] <- sprintf("E11  Gata1 overlap %d/%d = %.2f%%", common, all_targets, 100*common/all_targets)

v <- read_table("vectors")
score <- with(v, dx*gx + dy*gy)
control <- with(v, control_x*gx + control_y*gy)
stopifnot(all(abs(v$score - score) < 1e-7), all(abs(v$control_score - control) < 1e-7))
j <- which.min(v$score)
out[12] <- sprintf("E12  Unit opposition %d | minimum at grid %d | score %.6f | control %.6f",
                   sum(c(-1,0)*c(1,0)), v$position[j], score[j], control[j])
writeLines(out)
stopifnot(identical(unname(out), readLines(file.path(here, "expected.txt"))))
