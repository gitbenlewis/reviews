# X09 | Published salivary cohort | Reconcile response groups
# Trace access, scan assessment and response in the tipifarnib report. How many stable cases contribute to objective response?
source("common.R")
c <- counts()
treated <- c["protocol"] + c["access"]
d <- sum(c[c("pr", "sd", "pd")])
stopifnot(treated == c["tip"], treated == d + c["ne"], d == c["eval"])
cat(sprintf("%d treated, %d evaluable, %s PR, %s SD, %s PR + SD\n",
            treated, d, pct(c["pr"], d), pct(c["sd"], d), pct(c["pr"] + c["sd"], d)))
