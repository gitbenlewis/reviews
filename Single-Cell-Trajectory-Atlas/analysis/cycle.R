# Predict an image-derived phase from endogenous RNA while holding out each cell line.
suppressPackageStartupMessages(library(Biobase))
args <- commandArgs(trailingOnly=TRUE)
folder <- args[1]
wells <- read.delim(gzfile(file.path(folder, "wells.tsv.gz")))
# GEO distributes a gzip-compressed RDS whose internal stream is also compressed.
outer <- gzfile(file.path(folder, "cycle.rds.gz"), "rb")
payload <- rawConnection(memDecompress(readBin(outer, "raw", n=1e8), "gzip"))
close(outer)
eset <- readRDS(payload)
close(payload)
p <- pData(eset)
theta <- p$theta
stopifnot(all(is.finite(theta)), all(theta >= 0 & theta <= 2*pi), !anyNA(p$chip_id))
panel <- c("MKI67","TOP2A","CDK1","CCNB1","PCNA","CCNA2","UBE2C","MCM5","TYMS","MCM2","RRM2","CENPF")
index <- match(panel, fData(eset)$name)
stopifnot(!anyNA(index), all(colSums(exprs(eset))>0))
x <- log1p(1e4 * t(exprs(eset)[index,,drop=FALSE]) / colSums(exprs(eset)))
y <- cbind(cos(theta), sin(theta))
group <- as.integer(factor(p$chip_id))
estimate <- baseline <- rep(NA_real_, length(theta))
for (g in unique(group)) {
    test <- group == g
    tr <- scale(x[!test,])
    te <- scale(x[test,], center=attr(tr, "scaled:center"), scale=attr(tr, "scaled:scale"))
    design <- cbind(1, tr)
    coef <- solve(crossprod(design)+diag(c(0,rep(10,ncol(tr)))), crossprod(design, y[!test,]))
    z <- cbind(1, te) %*% coef
    estimate[test] <- atan2(z[,2], z[,1]) %% (2*pi)
    baseline[test] <- atan2(mean(y[!test,2]), mean(y[!test,1])) %% (2*pi)
}
error <- function(pred) mean(abs(atan2(sin(pred-theta),cos(pred-theta))))/(2*pi)
cat("Mean absolute circular errors in turns", error(estimate), error(baseline), "\n")
# Export anonymous phase pairs in shuffled order, without donor or cell identifiers.
set.seed(711)
rows <- cbind(theta,estimate,baseline)[sample.int(length(theta)),] / (2*pi)
data <- list(wells=nrow(wells), flagged=sum(wells$filter_all), groups=length(unique(group)),
             panel=panel, pairs=unname(rows), error=error(estimate), baseline=error(baseline))
jsonlite::write_json(data, args[2], digits=8, auto_unbox=TRUE)
