# X07 | Published and simulated | Reverse the condition
# Keep the published salivary duct carcinoma subset intact. Reverse the question in a separate table with both assays complete.
source("common.R")
c <- counts()
x <- read_table("profiles")
h <- as.integer(x$hras)
p <- as.integer(x$pik3ca)
both <- sum(h * p)
cat(sprintf("%d/%d published, %d/%d vs %d/%d simulated\n",
            c["sdcp"], c["sdcm"], both, sum(h), both, sum(p)))
