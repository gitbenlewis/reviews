# Thirty days of clinical data practice

Open the [offline course](CDISC_Interactive_Masterclass.html#plan). Set aside about 30–45 minutes per day. Use the original fictional trial settings unless an exercise asks you to change them. The in-app plan saves your checkmarks.

1. **[Read the trial before the data](CDISC_Interactive_Masterclass.html#course/1)** · [Module 1](CDISC_Interactive_Masterclass.html#course/1)
   35 min. Read the study design for LUMEN-301, a fictional Phase III acute myeloid leukemia trial. Sketch the path from consent to follow-up. Mark the evidence for participant 001.
   **Checkpoint** Draw five dated milestones. Distinguish consent on 22 December 2024, randomization on 1 January 2025 and first dose on 2 January 2025.

2. **[Map the standards to one result](CDISC_Interactive_Masterclass.html#course/2)** · [Module 2](CDISC_Interactive_Masterclass.html#course/2)
   35 min. Follow participant 001’s neutrophil count from a vendor report to a change score. Expand CDISC, CDASH, SDTM and ADaM. Explain where each fits.
   **Checkpoint** Label the source, tabulation, analysis and reported result. Identify where the original unit, standard unit and chosen baseline belong.

3. **[Define the grain of a domain](CDISC_Interactive_Masterclass.html#atlas/LB)** · [Module 3](CDISC_Interactive_Masterclass.html#course/3)
   30 min. Compare Demographics (DM), Laboratory Test Results (LB) and Adverse Events (AE). Write one sentence describing a row in each. Open three LB variable definitions.
   **Checkpoint** Name the subject key and two different sequence fields. Explain why a visit alone cannot identify a single lab observation.

4. **[Count days without a day zero](CDISC_Interactive_Masterclass.html#datasets/AE)** · [Module 3](CDISC_Interactive_Masterclass.html#course/3)
   35 min. Use participant 001’s dates to calculate days relative to first dose. Compare participant 009’s month-only event onset. Review the study-day rule before checking your answer.
   **Checkpoint** Map 1, 2 and 3 January 2025 to −1, 1 and 2. Explain why 2025-01 alone cannot support a precise onset day.

5. **[Compare the planned and actual paths](CDISC_Interactive_Masterclass.html#atlas/TA)** · [Module 4](CDISC_Interactive_Masterclass.html#course/4)
   35 min. Read the entries for Trial Arms, Trial Elements and Trial Visits. Compare Subject Elements and Subject Visits. Apply the distinction to participant 003’s assignment and treatment.
   **Checkpoint** Write five code-to-name pairs. Identify the source of assigned treatment and the separate evidence showing what 003 received.

6. **[Account for held doses](CDISC_Interactive_Masterclass.html#mapping/EC)** · [Module 4](CDISC_Interactive_Masterclass.html#course/4)
   40 min. Use Exposure as Collected (EC) and Exposure (EX) for 001. Trace each treatment interval and find the explicit hold. Rebuild the exposure-day calculation.
   **Checkpoint** Show 9 + 16 + 28 = 53 treated days within a 56-day span. Locate the three-day interruption and explain why the hold has no positive EX record.

7. **[Check your clinical vocabulary](CDISC_Interactive_Masterclass.html#cards)** · [Module 4](CDISC_Interactive_Masterclass.html#course/4)
   30 min. Review 15 flashcards on collection and tabulation. Explain each answer aloud before revealing it. Revisit the first four lessons for any missed concepts.
   **Checkpoint** Mark every card known or for review. Write a short example for each of three easily confused pairs, including EC versus EX.

8. **[Choose an analysis structure](CDISC_Interactive_Masterclass.html#course/5)** · [Module 5](CDISC_Interactive_Masterclass.html#course/5)
   35 min. Sort the eight analysis datasets into subject-level, Basic Data Structure and Occurrence Data Structure examples. Explain the meaning of the AD prefix in each dataset name.
   **Checkpoint** Give one row definition for each of the eight datasets. Explain why ADTTE uses the time-to-event form of the Basic Data Structure.

9. **[Reconcile the two populations](CDISC_Interactive_Masterclass.html#derive/ADSL)** · [Module 6](CDISC_Interactive_Masterclass.html#course/6)
   40 min. Start from the Subject-Level Analysis Dataset (ADSL). Tabulate planned and actual treatment separately. Inspect 002, 003, 010 and 079 before checking your totals.
   **Checkpoint** Reconcile 60 versus 60 randomized and 60 experimental versus 57 control treated. Account for three nonstarters and one wrong-arm start.

10. **[Audit a baseline and a change score](CDISC_Interactive_Masterclass.html#lineage/lab)** · [Module 6](CDISC_Interactive_Masterclass.html#course/6)
   35 min. Trace 001’s selected day 29 neutrophil change through the laboratory analysis dataset (ADLB) to the baseline and follow-up results. Inspect the experimental arm’s contributing records.
   **Checkpoint** Identify LB sequences 5 and 11. Show 0.80 − 1.32 = −0.52 in 10⁹/L and −39.39% change. Verify that 55 changes give an arm mean of 0.0478 in 10⁹/L.

11. **[Check vital signs and medication overlap](CDISC_Interactive_Masterclass.html#derive/ADVS)** · [Module 6](CDISC_Interactive_Masterclass.html#course/6)
   35 min. Reconstruct the baseline and day 8 weight for 001 in the vital signs analysis (ADVS). Open the medication analysis (ADCM) and compare the supportive medication interval with the first and last treatment dates.
   **Checkpoint** Report a weight change of −1.7 kg. Use the dates to explain why one medication can be both prior and concurrent.

12. **[Read the leukemia history](CDISC_Interactive_Masterclass.html#patient)** · [Module 7](CDISC_Interactive_Masterclass.html#course/7)
   45 min. Select participant 001. Reconstruct randomization, exposure, remission, transplantation, relapse, subsequent therapy and death. Compare the first two disease assessments with the source evidence.
   **Checkpoint** Place complete remission with partial hematologic recovery on 29 January and strict complete remission on 26 February 2025. Identify the count differences and the 10 September relapse.

13. **[Resolve a laboratory correction](CDISC_Interactive_Masterclass.html#mapping/LB)** · [Module 8](CDISC_Interactive_Masterclass.html#course/8)
   35 min. Inspect accession S001-03 in the raw laboratory transfer and its LB record. Identify which result changed, how the revision was selected and what an equal-revision conflict would require.
   **Checkpoint** Record both source row IDs. Convert the final 1,320 cells/µL to 1.32 × 10⁹/L and explain why averaging the two revisions would be wrong.

14. **[Reshape a collected form](CDISC_Interactive_Masterclass.html#mapping/VS)** · [Module 8](CDISC_Interactive_Masterclass.html#course/8)
   40 min. Inspect a vital-sign form for 001. Sketch a pandas melt that keeps the participant, source row, date and visit while separating weight and temperature. Compare the two output rows.
   **Checkpoint** Produce a two-row mapping with the right test names and units. Explain how both rows trace back to one input form without a date-only join.

15. **[Change one analysis rule at a time](CDISC_Interactive_Masterclass.html#derive/ADLB)** · [Module 9](CDISC_Interactive_Masterclass.html#course/9)
   45 min. Reset the scenario. For 001 compare the two day 29 candidates. Switch the tie break, restore it, then exclude same-day baseline draws. Inspect 004 and 006 before resetting.
   **Checkpoint** Reconcile 0.80 versus 0.94 for the visit and 1.32 versus 1.06 for baseline. Show which changes can still be computed with a zero baseline and which require a measured baseline.

16. **[Derive treatment-emergent events](CDISC_Interactive_Masterclass.html#derive/ADAE)** · [Module 9](CDISC_Interactive_Masterclass.html#course/9)
   40 min. Inspect the linked grade increase and late onsets for 001. Compare the partial-onset rules for 009. Record changes to the treatment-emergent adverse event flag, then reset.
   **Checkpoint** Explain inclusion on 28 March and exclusion on 29 March 2025 for 001. Identify why 009 receives an imputed onset of 12 January while the source retains the month only.

17. **[Vary the remission definition](CDISC_Interactive_Masterclass.html#derive/ADRS)** · [Module 9](CDISC_Interactive_Masterclass.html#course/9)
   35 min. Compare broad remission and strict complete remission by trial day 60. Follow 011 from trial day 57 to day 85. Reconcile these visits with dose-relative days and restore the broad rule.
   **Checkpoint** Reconcile 85 broad responses and 75 strict complete remissions among 120 randomized participants. Explain how a late remission can still start a duration analysis.

18. **[Compute four survival durations](CDISC_Interactive_Masterclass.html#datasets/ADTTE)** · [Module 10](CDISC_Interactive_Masterclass.html#course/10)
   40 min. At default settings, write the origin, end, event and censor code for each time-to-event record of 001. Work from calendar dates before checking the analysis values.
   **Checkpoint** Reconstruct 401, 253, 225 and 197 inclusive days for overall survival, event-free survival, relapse-free survival and duration of response respectively.

19. **[Rebuild a tied Kaplan–Meier step](CDISC_Interactive_Masterclass.html#survival)** · [Module 10](CDISC_Interactive_Masterclass.html#course/10)
   40 min. Use overall survival with randomized treatment and all markers. Inspect day 236 in the experimental arm. Rebuild the risk set and check the survival multiplier and median display.
   **Checkpoint** Show 51 at risk and two deaths. Calculate 0.89582 × 49/51 ≈ 0.86069. Explain why the experimental median is unreached at the default cutoff.

20. **[Test the cutoff and transplant policy](CDISC_Interactive_Masterclass.html#survival)** · [Module 10](CDISC_Interactive_Masterclass.html#course/10)
   40 min. For 001, move the overall survival cutoff to 31 December 2025. Restore the default, then censor before transplant. Change one assumption at a time and reset when done.
   **Checkpoint** Record censor dates of 3 December and 23 April 2025, respectively. Identify the evidence of life before each boundary.

21. **[Interpret treatment contrasts](CDISC_Interactive_Masterclass.html#survival)** · [Module 10](CDISC_Interactive_Masterclass.html#course/10)
   45 min. Under default overall survival, inspect the Cox and log-rank calculations. Then open competing risks and distinguish relapse from death before relapse. Reset afterward.
   **Checkpoint** Report the experimental-to-control hazard ratio near 0.752 and log-rank p near 0.294. Explain why treating competing deaths as censored can overstate relapse incidence.

22. **[Use a separate solid-tumor case](CDISC_Interactive_Masterclass.html#survival)** · [Module 10](CDISC_Interactive_Masterclass.html#course/10)
   30 min. Open the solid-tumor simulator. Compare a 50 mm baseline, 35 mm nadir and 42 mm current sum under RECIST 1.1. Inspect lesion identification (TU), lesion results (TR) and disease response (RS).
   **Checkpoint** Calculate 30% shrinkage and then a 20% increase of 7 mm. State which reference applies each time and why these rules do not classify leukemia remission.

23. **[Count people and inspect safety shifts](CDISC_Interactive_Masterclass.html#safety)** · [Module 11](CDISC_Interactive_Masterclass.html#course/11)
   45 min. With defaults restored, open Upper digestive symptoms for the experimental arm. Check the distinct people, event rows and person-time. Inspect 001’s neutrophil shift.
   **Checkpoint** Explain 18 rows, 17 people and a denominator of 60. Identify 001’s move from teaching grade 2 to 4 and why a tied worst grade contributes once.

24. **[Walk a reviewer through the files](CDISC_Interactive_Masterclass.html#submission)** · [Module 12](CDISC_Interactive_Masterclass.html#course/12)
   35 min. Open the simulated submission. Find the metadata, annotated case report form and two reviewer guides. Choose one analysis variable and specify the supporting documentation.
   **Checkpoint** Name four deliverables and their jobs. Explain which source establishes FDA version applicability and which document supplies study-specific analysis rules.

25. **[Diagnose data defects](CDISC_Interactive_Masterclass.html#validate)** · [Module 12](CDISC_Interactive_Masterclass.html#course/12)
   45 min. Work through the nine short validation cases. Correct each from the supplied evidence. Choose one incorrect date or flag and describe a downstream result it could change.
   **Checkpoint** Verify the nine corrections. Write one disposition that includes the affected key, cause, consequence, fix and rerun check.

26. **[Reproduce a result in Python](CDISC_Interactive_Masterclass.html#code)** · [Module 13](CDISC_Interactive_Masterclass.html#course/13)
   45 min. Use a Python example or trace it against the CSV rows. Compare the R companion and identify the equivalent SAS operation. Try Rust or Python + Rust on the same files. Check which defaults matter.
   **Checkpoint** Produce one output with its keys, population and unit. Note one possible join mismatch and one date-conversion mistake. Mark whether you executed or hand-traced the code.

27. **[Connect a molecular assay to ADSL](CDISC_Interactive_Masterclass.html#lineage/marker)** · [Module 14](CDISC_Interactive_Masterclass.html#course/14)
   35 min. Follow specimen BM-001 through Genomics Findings (GF) to the baseline FLT3 result. Compare 005. Inspect collection date, assay scope, pipeline version and quality. Open Biomarkers to count each subgroup.
   **Checkpoint** Separate FLT3 internal tandem duplication detection from generic mutation status. Reconcile 39 positive, 77 negative and four unknown results.

28. **[Audit a biomarker subgroup](CDISC_Interactive_Masterclass.html#markers)** · [Module 14](CDISC_Interactive_Masterclass.html#course/14)
   45 min. Select 001 and open the FLT3-positive subgroup. In Survival analysis, use overall survival and randomized treatment. Inspect how 001 contributes on day 401, then reset.
   **Checkpoint** Verify 23 experimental and 16 control participants. Rebuild the experimental arm’s step, 0.62133 × 11/12 ≈ 0.5696. Explain why an interaction test is needed to assess effect modification.

29. **[Rehearse a technical interview](CDISC_Interactive_Masterclass.html#interview)** · [Module 15](CDISC_Interactive_Masterclass.html#course/15)
   40 min. Answer one question from each difficulty tier, one scenario and one programming exercise. Support an answer with a LUMEN-301 record, then compare with the model answers.
   **Checkpoint** Give a two-minute trace from source to statistic. Name one direct accomplishment you can substantiate and one production skill you still need to practice.

30. **[Assess and plan the next review](CDISC_Interactive_Masterclass.html#quiz/0)** · [Module 15](CDISC_Interactive_Masterclass.html#course/15)
   45 min. Take the cumulative assessment. Revisit missed items or the two least certain answers. Return to one underlying dataset and reproduce the supporting result without a model answer.
   **Checkpoint** Record the score, two corrected explanations and one independently reconstructed result. Select three review cards and export your learning progress.
