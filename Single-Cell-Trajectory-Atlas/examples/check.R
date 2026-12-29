# Run from the extracted exercise archive with base R.
options(OutDec=".")
rows <- function(file) read.csv(file.path("data",paste0(file,".csv")), na.strings=c("", "NA"))
emit <- function(label, ...) cat(paste(c(label, sprintf("%.6f",c(...))),collapse=" "), "\n", sep="")
cohorts <- rows("cohorts")
sizes <- colSums(cohorts[c("full","shared")])
emit("E01_removed",sizes[1]-sizes[2])
emit("E02_delta",unlist(cohorts[cohorts$annotation=="Delta",c("full","shared")])/sizes)
m <- rows("molecules")
emit("E02_unspliced",m$unspliced/(m$spliced+m$unspliced))
cells <- rows("pancreas")
roots <- c(which.min(cells$dpt_low),which.min(cells$dpt_beta))
stopifnot(cells$dpt_beta[roots[1]]>cells$dpt_beta[roots[2]])
emit("E03_roots",cells$cell[roots])
emit("E05_derivative",2*4-1*6)
genes <- rows("velocity_genes")
stopifnot(all(genes$mask[match(c("Cpe","Gcg","Sst","Mki67"),genes$gene)]==
              c("included","excluded","unfitted","outside")))
w <- rows("first_row")$mass
emit("E07_row",length(w),sum(w))
a <- 0.6*0.5
b <- 0.4
d <- 0.6*0.5
emit("E08_continue",a,b+d)
emit("E08_rescale",c(a,b)/(a+b))
p <- rep(.25,4)
h <- -sum(p*log(p))
emit("E09_entropy",h,exp(h))
emit("E10_missing_tests",sum(is.na(rows("gene_tests")$positionP)))
mass <- rows("coupling_row")$mass
emit("E12_conditional",max(mass)/sum(mass))
tr <- rows("transport")
for (model in c("mixture","balanced","diffuse","growth")){
    emit(paste0("E13_",model),sum(abs(tr[[model]]-tr$n175/sum(tr$n175)))/2)
}
rec <- rows("recovery")
a <- setNames(rec$value,rec$metric)
emit("E14_recovery",a["assignedEarly"]/a["earlyCells"],a["both"]/a["earlyClones"])
clones <- rows("clones")
mat <- function(key) as.matrix(clones[paste0(key,c("_M","_N","_O","_U"))])
y <- mat("later")/rowSums(mat("later"))
for (model in c("pred","base","pool")){
    emit(paste0("E15_",model),mean(rowSums((mat(model)-y)^2)))
}
cyc <- rows("cycle")
for (model in c("prediction","baseline")){
    gaps <- abs(cyc$reference-cyc[[model]])
    emit(paste0("E16_",model),mean(pmin(gaps,1-gaps)))
}
