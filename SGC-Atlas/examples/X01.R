# X01 | Published series | Change the denominator
# Count mucoepidermoid carcinomas among all salivary tumors and again among the malignant tumors.
source("common.R")
c <- counts()
stopifnot(c["benign"] + c["malignant"] == c["all"])
cat(pct(c["mec"], c["all"]), " / ", pct(c["mec"], c["malignant"]), "\n", sep = "")
