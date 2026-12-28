# Reproduce the eight atlas exercises with base R. Read IDs as text.
script <- sub("^--file=", "", grep("^--file=", commandArgs(), value = TRUE)[1])
read_table <- function(name) {
  rows <- read.csv(file.path(dirname(script), paste0(name, ".csv")),
                   fileEncoding = "UTF-8", colClasses = "character", check.names = FALSE)
  rownames(rows) <- rows$id
  rows
}
outcomes <- read_table("outcomes")
studies <- read_table("studies")
decisions <- read_table("decisions")
v <- setNames(as.numeric(outcomes$value), outcomes$id)
emit <- function(...) cat(sprintf(...), "\n", sep = "")

# E01. The same efficacy group was examined in two medication states.
n <- v["ky_eval"]
for (state in c("off", "on")) {
  key <- paste0("ky_", state)
  stopifnot(as.numeric(outcomes[key, "denominator"]) == n)
  emit("E01 %s %.0f/%.0f = %.1f%%", toupper(state), v[key], n, 100 * v[key] / n)
}

# E02. The extension poster identifies the overlap explicitly.
stopifnot(studies["expdite", "cohort"] == studies["extension", "cohort"])
overlap <- v["br_ext"]
emit("E02 %.0f unique recipients", v["br_graft"] + v["br_ext"] - overlap)

# E03. Only compare rounded visit means for the specified group.
hours <- v["br_thi"] - v["br_thi0"]
stopifnot(round(hours, 1) == v["br_dhi"])
emit("E03 %+.1f hours/day at month 18", hours)

# E04. Different signs, states and units.
emit("E04 OFF %.1f points, ON %.1f points, PET %+.1f%%",
     v["ky_off_pts"], v["ky_on_pts"], v["ky_pet"])

# E05. People and events are different units. Keep the studies separate.
emit("E05 ASPIRO %.0f events in %.0f person, STEM-PD %.0f/%.0f at month 12",
     v["asp_sae"], v["asp_people"], v["st_end"], v["st_graft"])

# E06. Calculate a ratio from rounded group summaries.
change <- 100 * (v["ky_ki1"] - v["ky_ki0"]) / v["ky_ki0"]
emit("E06 %.3f%% from rounded means, %.1f%% reported", change, v["ky_pet"])

# E07. Multiple pilot lines can share a donor.
emit("E07 %.0f lines from %.0f donors", v["qc_lines"], v["qc_donors"])

# E08. Preserve the units and labels from the individual studies.
emit("E08 %s", paste(c(decisions["japan", "term"],
                      studies[c("japanpm", "inspire", "expdite2"), "window"]), collapse = " | "))
