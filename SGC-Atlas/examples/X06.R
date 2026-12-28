# X06 | Published pathology series | Condition on histology and origin
# Compare Q61R among mutant and all epithelial–myoepithelial carcinomas. Then divide the series by precursor history.
source("common.R")
c <- counts()
stopifnot(c["denovo"] + c["expa"] == c["emc"],
          c["denovom"] + c["expam"] == c["mut"])
n <- c[c("mut", "q61r", "q61r", "denovom", "expam")]
d <- c[c("emc", "mut", "emc", "denovo", "expa")]
values <- mapply(pct, c(n, 0), c(d, 0))
cat(paste(values, collapse = " / "), "\n", sep = "")
