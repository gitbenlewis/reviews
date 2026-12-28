# DEE Atlas · Data dictionary

Selected public records checked through 28 December 2026. Each CSV is one flat table encoded in UTF-8, with a header. The curated JSON inputs are in the chapter’s data directory. Commas inside cells are quoted by the writer. Descriptions and questions are editorial interpretations. No participant-level records, private observations, synthetic cases or model-generated study values are included.

## How the records connect

| Table | One row represents | Key fields |
| --- | --- | --- |
| sources | One public report, study record or correction | id is the citation key. Row order gives the bracketed number starting at 1. author, year, title, venue, kind and locator describe the source. url opens it. pmid and doi are optional. correction points to a separate source ID. |
| facts | One reported aggregate measurement | value is numeric. unit identifies people, events, observations, points or a rate. measure names the group, interval or contrast. refs identifies the original record. |
| patterns | One selected syndrome | label and title name the syndrome. age preserves the meaning of the reported age interval. seizures, eeg, development and caution describe selected features and limits. lesson links to the course. |
| events | One conceptual event relationship | scale identifies within-event or between-event timing. pattern and interpretation describe what can be inferred. There are no EEG samples. |
| tracks | One ICISS observation window | label and clock distinguish time from enrollment from participant age. seizures, eeg, development and treatment reflect report-specific observations. |
| lessons | One lesson | id begins with G or K. title, lead, head and body frame the question. example and interpretation give the worked reading. exampleRefs cites that reading. next points to related reading and tool to an internal route. |
| questions | One lesson assessment | lesson links the item to its parent. question, a, b, answer and why give the prompt, alternatives, correct letter and reasoning. |
| cases | One study walkthrough | origin is the public study setting. chapter and lab are related course IDs. |
| steps | One case decision | caseId identifies the parent. step gives order. context supplies evidence. question, a, b, answer and why work as for lesson questions. |
| studies | One evidence record | group, topic, title, code, design and date describe the record. population, endpoint, result, safety and caution distinguish scope and limits. tool opens the related route. |
| glossary | One term | term and meaning give the context-specific definition. |
| labs | One reproducible exercise | intro and caution describe the question and inference. inputs lists available fact IDs. lesson identifies the linked teaching unit. |
| calculations | One worked step | lab links to the lab. prompt is the question. keys gives the ordered subset of fact IDs. op identifies the arithmetic below. expected is the checked display value in unit. explanation gives the interpretation. |

All IDs are unique within a table. The refs and exampleRefs fields list space-separated source IDs. Each input sequence is also space-separated. Internal routes are fragment paths after the hash symbol in the offline HTML file. Optional blank metadata means unavailable or inapplicable. No numerical value is imputed.

## Calculations

For the ordered input values a, b, c and d, apply the relevant rule to full-precision inputs and round the display to one decimal where appropriate. Counts are integers. Supplied percentages may already be rounded at publication. Check the original precision and direction before comparing.

| op | Rule |
| --- | --- |
| pct | 100 × a / b, for a positive denominator |
| sum | Sum the listed components for a defined partition |
| share | 100 × a / sum of the listed groups, for mutually exclusive groups with a positive total |
| diff | a − b, preserving the unit or reporting percentage points for a difference of percentages |
| change | 100 × (a − b) / a for a positive baseline, a descriptive drop between two published group medians |
| gap | 100 × (a/b − c/d), with both denominators positive |
| remaining | a − (b + c) |
| coverage | (a + b) − (c + d) |
| both | The two reported outcomes each cover the entire same group. Their intersection equals the total only under this condition. |

## Limits on reuse

1. The rows are linked observations. Do not sum publication snapshots, nested groups or measurements in different units. ICISS reports share assignment. KYRON reports can overlap. KANDLE enrollment is estimated, and K1Te enrollment is actual.
2. Distinguish seizure frequency, proportions of people meeting a response threshold, seizure-free days and adverse events. The same person may experience multiple events. A group median ratio cannot reconstruct the distribution of individual changes.
3. The cases use only public aggregate findings and clinical definitions. Incorrect answer alternatives are teaching questions. Do not treat answer options as observations.
4. The ASO report’s seizure observations and ventricular safety findings belong together. The ASO series and KANDLE protocol are separate. The preliminary JZP6979 report is sponsor communication about open-label Part 1.
5. The tables support descriptive education. Published intervals, adjusted estimates and statistical models are not recalculated from missing individual data. See the source location for each report’s design and stated limitations.
