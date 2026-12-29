# Match Slingshot clusters to the Palantir tutorial anchors in the fixed input order.
suppressPackageStartupMessages(library(slingshot))
work <- commandArgs(trailingOnly=TRUE)[1]
a <- as.matrix(read.csv(file.path(work,"marrow-pc.csv"),header=FALSE))
cl <- paste0("c",a[,1])
anchor <- c(2330,2447,1193)
start <- cl[2694]
ends <- cl[anchor]
stopifnot(length(unique(c(start,ends))) == 4)
set.seed(711)
fit <- slingshot(a[,-1], clusterLabels=cl, start.clus=start,
                 end.clus=ends, approx_points=150, shrink=TRUE)
paths <- slingLineages(fit)
pos <- match(ends, sapply(paths,tail,1))
stopifnot(!anyNA(pos))
pt <- slingPseudotime(fit)[,pos]
wt <- slingCurveWeights(fit)[,pos]
pt <- apply(pt,2,function(z)(z-min(z,na.rm=TRUE))/diff(range(z,na.rm=TRUE)))
print(paths)
print(colSums(!is.na(pt)))
write.table(cbind(pt,wt), file=file.path(work,"curves.csv"), row.names=FALSE,
            col.names=FALSE, sep=",",na="NaN")
jsonlite::write_json(list(paths=unname(paths), selected=pos, start=start,
                          anchors=unname(ends)),file.path(work,"curves.json"),auto_unbox=TRUE)
