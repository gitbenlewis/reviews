# X10 | Conference poster and sponsor plan | Audit a selected table
# Trace the FIT-001 monotherapy counts. Decide whether the highlighted cases or an announced future study can supply a salivary response rate.
source("common.R")
c <- counts()
salivary <- subset(read_table("cohorts"), id == "fits")
plan <- subset(read_table("evidence"), id == "plan")
stopifnot(c["fitpr"] + c["fitsd"] == c["fits"], c["fits"] <= c["fitb"],
          c["fitb"] <= c["fithe"], salivary$parent == "fitb", plan$kind == "Sponsor forecast")
# Neither the selected group nor planned enrollment is a usable denominator.
cat(sprintf("All %d treated, %d evaluable. HRAS %d treated, %d evaluable. %d selected, %d salivary. SGC ORR unavailable.\n",
            c["fit"], c["fite"], c["fith"], c["fithe"], c["fitb"], c["fits"]))
