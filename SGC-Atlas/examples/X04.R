# X04 | Simulated | Locate an observation gap
# Examine the scan and symptom history after surgery and radiation. What is the last assessment for distant recurrence?
source("common.R")
x <- read_table("visits")
x$month <- as.integer(x$month)
endpoint <- function(horizon) {
    seen <- subset(x, month <= horizon & distant != "Missing")
    events <- seen$month[seen$distant == "Recurrence"]
    if (length(events)) return(paste(min(events), "months detected"))
    paste(max(seen$month), "months censored")
}
cat(endpoint(18), " -> ", endpoint(24), "\n", sep = "")
