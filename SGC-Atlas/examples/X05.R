# X05 | Published trial | Distinguish progression from response
# Compare six-month progression-free survival with objective response in recurrent or metastatic adenoid cystic carcinoma.
source("common.R")
x <- read_table("accOutcomes")
value <- function(arm, endpoint) {
    as.integer(x$percent[x$arm == arm & x$endpoint == endpoint])
}
cat(sprintf("%d%% vs %d%% PFS, %d%% axitinib ORR\n",
            value("Axitinib", "6-month PFS"), value("Observation", "6-month PFS"),
            value("Axitinib", "ORR")))
