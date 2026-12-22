# 1. Read the fictional LUMEN-301 transfer
# From the project root, run Rscript examples/worked.R with dplyr >= 1.1.1.
# This compact companion uses USUBJID as the unique subject key in a single study.
suppressPackageStartupMessages(library(dplyr))
read_data <- function(name, layer = "sdtm") {
  read.csv(file.path("data", layer, paste0(name, ".csv")), na.strings = "")
}
day <- function(x) as.numeric(as.Date(x) - as.Date("1960-01-01"))
cutoff <- day("2026-06-30")
dm <- read_data("DM")
ds <- read_data("DS")
ex <- read_data("EX") |> filter(EXDOSE > 0) |> arrange(USUBJID, EXSTDTC, EXSEQ)

# 2. Resolve revisions and map selected LB variables
latest <- read_data("RAWLAB", "raw") |>
  slice_max(REV, by = c(ID, ACCESSION, ANALYTE)) |> arrange(ID, DRAW, ROWID)
stopifnot(!anyDuplicated(latest[c("ID", "ACCESSION", "ANALYTE")]))
lb <- latest |>
  mutate(USUBJID = ID, LBSEQ = row_number(), .by = ID) |>
  mutate(LBTESTCD = case_when(ANALYTE == "ANC" ~ "NEUT", ANALYTE == "PLT" ~ "PLAT"),
         divisor = case_when(UNIT == "cells/uL" ~ 1000, UNIT == "10^9/L" ~ 1),
         amount = as.numeric(sub("^<", "", RESULT)) / divisor,
         LBSTRESC = if_else(grepl("^<", RESULT), paste0("<", amount), as.character(amount)),
         LBSTRESN = if_else(grepl("^<", RESULT), NA_real_, amount),
         LBDTC = DRAW, LBTPT = TIMING)
stopifnot(!anyNA(lb$LBTESTCD), !any(!is.na(lb$RESULT) & is.na(lb$divisor)))

# 3. Construct the subject-level analysis fields
rand <- ds |> filter(DSDECOD == "RANDOMIZED") |> transmute(USUBJID, RANDDT = day(DSSTDTC))
doses <- ex |> summarise(TRT01A = first(EXTRT), TRTSDT = min(day(EXSTDTC)),
                         TRTEDT = max(day(EXENDTC)), .by = USUBJID)
strata <- read_data("SC") |> filter(SCTESTCD == "CYTORISK") |> transmute(USUBJID, CYTORISK = SCSTRESC)
adsl <- dm |> transmute(STUDYID, USUBJID, AGE, SEX, TRT01P = ARM, DTHDT = day(DTHDTC)) |>
  left_join(strata, by = "USUBJID", relationship = "one-to-one") |>
  left_join(rand, by = "USUBJID", relationship = "one-to-one") |>
  left_join(doses, by = "USUBJID", relationship = "one-to-one") |>
  mutate(ITTFL = if_else(is.na(RANDDT), "N", "Y"), SAFFL = if_else(is.na(TRTSDT), "N", "Y"))
gf <- read_data("GF") |> inner_join(rand, by = "USUBJID") |> filter(day(GFDTC) <= RANDDT) |>
  arrange(GFDTC, GFSEQ) |> slice_tail(n = 1, by = c(USUBJID, GFSYM))
for (gene in c("FLT3", "NPM1")) {
  test <- filter(gf, GFSYM == gene)
  adsl[[gene]] <- coalesce(test$GFSTRESC[match(adsl$USUBJID, test$USUBJID)], "UNKNOWN")
}

# 4. Select baseline, visits and worst low counts for ADLB
grade <- function(test, x) if_else(test == "NEUT", 4L - findInterval(x, c(.5, 1, 1.5, 2)),
                                  4L - findInterval(x, c(25, 50, 75, 150)))
adlb <- lb |> left_join(adsl, by = "USUBJID") |>
  mutate(PARAMCD = LBTESTCD, SRCSEQ = LBSEQ, ADT = day(LBDTC), AVAL = LBSTRESN,
         ADY = ADT - TRTSDT + (ADT >= TRTSDT), pre = !is.na(TRTSDT) &
           (ADT < TRTSDT | (ADT == TRTSDT & LBTPT %in% "PREDOSE")),
         post = !is.na(TRTSDT) & !pre, eligible = pre & !is.na(AVAL)) |>
  group_by(USUBJID, PARAMCD) |>
  mutate(BASE = last(AVAL[eligible]), ABLFL = if_else(SRCSEQ == last(SRCSEQ[eligible]), "Y", NA),
         CHG = if_else(post, AVAL - BASE, NA_real_), PCHG = 100 * CHG / na_if(BASE, 0),
         ATOXGR = grade(PARAMCD, AVAL), BTOXGR = grade(PARAMCD, BASE),
         AVISITN = case_when(ABLFL %in% "Y" ~ 0, !post ~ NA_real_, ADY %in% 5:11 ~ 8,
             ADY %in% 12:18 ~ 15, ADY %in% 26:32 ~ 29, ADY %in% 54:60 ~ 57, ADY %in% 82:88 ~ 85)) |>
  arrange(desc(ATOXGR), ADT, SRCSEQ) |>
  mutate(WORSTFL = if_else(post & !is.na(ATOXGR) & cumsum(post & !is.na(ATOXGR)) == 1, "Y", NA)) |>
  group_by(USUBJID, PARAMCD, AVISITN) |> arrange(abs(ADY - AVISITN), ADY, SRCSEQ) |>
  mutate(ANL01FL = if_else(!is.na(AVISITN) & !is.na(AVAL) & cumsum(!is.na(AVAL)) == 1, "Y", NA)) |>
  ungroup() |> arrange(USUBJID, SRCSEQ)

# 5. Derive overall survival from all eligible evidence through the cutoff
dated <- function(rows, field) transmute(rows, USUBJID, alive = day(.data[[field]]))
last_alive <- bind_rows(transmute(rand, USUBJID, alive = RANDDT),
  dated(filter(read_data("SS"), SSSTRESC == "ALIVE"), "SSDTC"),
  dated(filter(lb, !is.na(LBSTRESN)), "LBDTC"),
  dated(filter(read_data("VS"), !is.na(VSSTRESN)), "VSDTC"),
  dated(ex, "EXSTDTC"), dated(ex, "EXENDTC"), dated(read_data("PR"), "PRSTDTC"),
  dated(read_data("CM"), "CMSTDTC"), dated(filter(read_data("RS"), RSSTRESC != "NE"), "RSDTC")) |>
  left_join(rand, by = "USUBJID") |> filter(between(alive, RANDDT, cutoff)) |>
  summarise(alive = max(alive), .by = USUBJID)
os <- adsl |> filter(ITTFL == "Y", RANDDT <= cutoff) |> left_join(last_alive, by = "USUBJID") |>
  mutate(STARTDT = RANDDT, event = !is.na(DTHDT) & between(DTHDT, RANDDT, cutoff),
         ADT = if_else(event, DTHDT, alive), AVAL = ADT - RANDDT + 1, CNSR = as.integer(!event))

# 6. Compare selected fields to the application and print summaries
compare <- function(a, b, fields) {
  for (field in fields) stopifnot(isTRUE(all.equal(a[[field]], b[[field]], tolerance = 1e-10)))
}
compare(lb, read_data("LB"), c("USUBJID", "LBSEQ", "LBTESTCD", "LBSTRESC", "LBSTRESN"))
compare(adsl, read_data("ADSL", "adam"), names(adsl))
compare(adlb, arrange(read_data("ADLB", "adam"), USUBJID, SRCSEQ),
        c("USUBJID", "SRCSEQ", "PARAMCD", "AVAL", "ADY", "ADT", "ABLFL", "BASE", "CHG",
          "PCHG", "AVISITN", "ANL01FL", "ATOXGR", "BTOXGR", "WORSTFL"))
compare(os, filter(read_data("ADTTE", "adam"), PARAMCD == "OS"),
        c("USUBJID", "STARTDT", "ADT", "AVAL", "CNSR"))
adlb |> filter(SAFFL == "Y", PARAMCD == "NEUT", AVISITN == 29, ANL01FL == "Y", !is.na(CHG)) |>
  summarise(n = n(), mean_change = round(mean(CHG), 4), .by = TRT01A) |> arrange(TRT01A) |> print()
os |> summarise(n = n(), deaths = sum(event), .by = TRT01P) |> arrange(TRT01P) |> print()
