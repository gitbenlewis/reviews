# Compact companion to analysis.py. Run at project root using dplyr and survival.
suppressPackageStartupMessages(library(dplyr))
read_ad <- function(nm) read.csv(file.path("data/adam", paste0(nm, ".csv")), na.strings="")
id <- c("STUDYID", "USUBJID")

# ADSL | Membership and assignment
adsl <- read_ad("ADSL")
stopifnot(!anyDuplicated(adsl[id]))
print(count(adsl, TRT01P, SAFFL))
safety <- filter(adsl, SAFFL == "Y")

# ADAE | People and events
read_ad("ADAE") |> filter(TRTEMFL == "Y") |> group_by(TRT01A, AEDECOD) |>
  summarise(episodes=n(), people=n_distinct(USUBJID), .groups="drop") |> print()

# ADLB | Retain treated people with missing lab data
lb <- filter(read_ad("ADLB"), PARAMCD == "NEUT")
sh <- safety |> left_join(filter(lb, ABLFL=="Y")[c(id,"BTOXGR")], by=id, relationship="one-to-one") |>
  left_join(filter(lb, WORSTFL=="Y")[c(id,"ATOXGR")], by=id, relationship="one-to-one")
print(table(sh$BTOXGR, sh$ATOXGR, useNA="always"))

# ADVS | Visit-level weight change
read_ad("ADVS") |> filter(PARAMCD=="WEIGHT", AVISITN==29, ANL01FL=="Y", SAFFL=="Y") |>
  group_by(TRT01A) |> summarise(n=sum(!is.na(CHG)), mean=mean(CHG, na.rm=TRUE)) |> print()

# ADEX | Count only previously uncovered days
read_ad("ADEX") |> arrange(USUBJID, ADT, AENDT) |> group_by(USUBJID, TRT01A) |>
  summarise(days=sum(pmax(0,AENDT-pmax(ADT,lag(cummax(as.numeric(AENDT)),default=-Inf)+1)+1)),
            .groups="drop") |> group_by(TRT01A) |> summarise(median=median(days)) |> print()

# ADCM | Distinct people by medication category
read_ad("ADCM") |> filter(SAFFL=="Y", ONTRTFL=="Y") |> group_by(TRT01A, CMCAT) |>
  summarise(people=n_distinct(USUBJID), courses=n(), .groups="drop") |> print()

# ADRS | Day-60 remission and complete remission
read_ad("ADRS") |> filter(PARAMCD %in% c("RESP","CR"), ITTFL=="Y") |>
  group_by(PARAMCD, TRT01P) |> summarise(rate=mean(AVALC=="Y"), .groups="drop") |> print()

# ADTTE | Use the event indicator, not the numeric censoring indicator
library(survival)
os <- filter(read_ad("ADTTE"), PARAMCD=="OS")
print(survfit(Surv(AVAL, CNSR==0) ~ TRT01P, os, conf.type="log-log"))

# Biomarkers | Inspect the size of each subgroup
os |> left_join(adsl[c(id,"FLT3")], by=id, relationship="one-to-one") |>
  count(FLT3, TRT01P) |> print()

# ORR | Separate fictional solid-tumor panel under the default settings
first <- c("PR","CR","PR","SD","PD","NE")
last <- c("PD","CR","PR","PR",NA,"NE")
resp <- function(x) x %in% c("CR","PR")
print(c(both=mean(resp(first) & resp(last)), either=mean(resp(first) | resp(last))))
