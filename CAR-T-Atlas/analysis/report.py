"""Compose the printed evidence trail from the same records the offline reader uses."""

from html import escape
import re


def plain(text):
    return re.sub(r'([\\\[\]*_|])', r'\\\1', escape(' '.join(text.split()), quote=False))


def cite(ids):
    return ' · '.join(f'[{ref}](../REFERENCES.md#{ref.lower()})' for ref in ids)


def references(atlas):
    groups = {'C':'Clinical reports', 'T':'Technology reports', 'R':'Regulatory records',
              'S':'Supplementary readings', 'G':'Methods and guidance', 'D':'Document and version checks'}
    rows = ['# CAR-T therapy · Evidence sources',
            '[Review methods](methods/report.md) · [Selection flow](methods/flow.md) · [Findings](methods/results.md) · [Citation table](data/sources.csv)',
            'These IDs identify readings of source documents. Two IDs can refer to the same paper, for example when one records a clinical outcome and the other verifies a feature. Count the report key once. Use cohort and follow-up links for patient counts. A source link opens the original document or its index entry. Some publishers restrict access.',
            ' · '.join(f'[{label}](#{label.lower().replace(" ","-")})' for label in groups.values())]
    for prefix,title in groups.items():
        rows.append('## '+title)
        entries=[s for s in atlas['sources'] if s['id'].startswith(prefix)]
        for r in sorted(entries,key=lambda s:int(s['id'][1:])):
            rows.extend(['### '+r['id'],
                         f'{plain(r["author"])} ({plain(r["year"])}). [{plain(r["title"])}](<{r["url"]}>)',
                         f'**{plain(r["kind"])}** · `{r["report"]}` · {r["eligibility"]}',
                         f'{plain(r["locator"])} {plain(r["reason"])}'])
            if r.get('materials'):
                links = ' · '.join(f'[{m["label"]}](<{m["url"]}>)' for m in r['materials'])
                rows.append(f'Supporting files checked 1 January 2027 · {links}')
    return '\n\n'.join(rows)+'\n'


def flow_summary(f):
    titles=f['title_screen']
    rows=['# Selection and evidence coverage',
          f'**{f["phase"]}** · {f["as_of"]} UTC',
          '[Methods](report.md) · [Numeric flow](flow.json) · [Selection log](../data/selection.csv)',
          '## Identification',
          '```text\n'+
          f'{f["hits"]:>7,} search occurrences from {f["blocks"]} executed search blocks\n'
          f'        ├── {f["repeated_occurrences"]:,} repeated occurrences of an identifier\n'
          f'        └── {f["identifiers"]:,} distinct identifiers\n'
          f'            ├── {f["doi_index_pairs"]:,} provisional preprint and index links by DOI\n'
          f'            └── {f["indexed_report_keys"]:,} indexed report keys\n'
          f'{f["additional_report_keys"]:>7,} additional report keys from other retrieval routes\n'
          f'{f["report_keys"]:>7,} total report keys for assessment\n```',
          'The same document can have multiple identifiers. A report key is a working link. It does not imply one study or one patient group. Additional sources include product documents, targeted reports and methods sources. Platform totals can overlap.',
          '## First reading of the indexed set',
          f'The initial queues are disjoint. The clinical subset contains **{f["priority"]:,}** title or title-and-abstract records, including {f["priority_agree"]:,} identical initial routes and {f["priority"]-f["priority_agree"]:,} resolved differences. A separate pair of title passes covers **{titles["pairs"]:,}** keys. Another **{f["recovered"]:,}** records needed title recovery. **{f["index_unrouted"]:,}** indexed keys await an initial route. See the [clinical votes](../data/priority.csv), [title routes](../data/title_screen.csv) and [recovery log](../data/citation_recovery.csv).',
          'Title judgments agreed on '+f'{titles["agreed"]:,} of {titles["pairs"]:,} records. A possible primary report flagged in either pass stays on the retrieval list. All other disagreements remain unclear. No title decision alone determines inclusion or exclusion.',
          '| Queue | Possible primary | Apparent secondary | Unclear | No clear connection | Different votes |\n| --- | ---: | ---: | ---: | ---: | ---: |\n'+
          '\n'.join(f'| {k.capitalize()} | '+' | '.join(f'{v.get(c,0):,}'for c in ['P','R','U','X','split'])+' |'for k,v in titles['queues'].items()),
          '## Current report status',
          'A report has one current status. This table gives a cross-section, not consecutive stages of full-text review. Status can change after retrieval. The primary event counts and voting records remain available separately.',
          '| Status | Indexed | Additional | Total |\n| --- | ---: | ---: | ---: |\n'+
          '\n'.join(f'| `{k}` | {f["by_origin"]["indexed"][k]:,} | {f["by_origin"]["additional"][k]:,} | {v:,} |'for k,v in sorted(f['status'].items()))+
          f'\n| **All keys** | **{f["indexed_report_keys"]:,}** | **{f["additional_report_keys"]:,}** | **{f["report_keys"]:,}** |',
          f'The `unreviewed` group contains {f["status"]["unreviewed"]:,} records with no eligibility decision. Many have a preliminary title judgment. Some positive screens remain in `retrieve`. Abstract-only readings can inform a provisional profile. The [scope-specific full-text exclusions](../data/full_text_exclusions.csv) document only those decisions reached so far. Access attempts are incomplete. Full-text and final inclusion counts cannot yet be supplied.',
          '## Evidence used in this edition',
          f'The {f["included_article_or_record"]:,} keys used for a primary evidence track include {f["use"]["A"]:,} for technology only, {f["use"]["B"]:,} for clinical outcomes only and {f["use"]["A+B"]:,} for both. Background and notices also appear in the {f["source_locators"]:,} source readings covering {f["unique_cited"]:,} keys.',
          f'{f["profiles"]:,} technology profiles contain {f["features"]:,} cited features. {f["clinical_profiles"]:,} clinical profiles contain {f["outcomes"]:,} observations, including {f["outcome_types"]["harm"]:,} about harms. These are neither patient totals nor unique trial counts. {f["registrations_checked"]:,} selected registrations have a separate record check.',
          f'{f["independent_checks"]:,} separate source checks and {f["technology_checks"]:,} feature checks on {f["profiles_checked"]:,} profiles are documented. These counts include targeted checks and do not establish complete independent extraction. See [methods and limitations](report.md).']
    return '\n\n'.join(rows)+'\n'


def results(a):
    f=a['flow']
    studies={r['id']:r for r in a['studies']}
    rows=['# CAR-T therapy · Findings and uncertainty',
          f'**Interim systematic review · {f["as_of"]} UTC.** Selection and appraisal are incomplete. The evidence includes models, clinical trials, routine-care cohorts and selected abstracts. These results are educational. They cannot establish individual eligibility for treatment.',
          '[Protocol](protocol.md) · [Methods](report.md) · [Selection](flow.md) · [Observations](../data/outcomes.csv) · [Sources](../REFERENCES.md)',
          '## Main comparative findings',
          'Assignment to CAR-T strategies improved measures of disease control in several specific settings. The lymphoma trials differ on what constitutes an event and when it can occur. Survival findings depend on population, follow-up, subsequent therapy and the analysis used. These trials do not establish a ranking of products or a preferred receptor component.',
          'A hazard ratio (HR) describes the relative rates of an event over follow-up. When the event is unfavorable, a ratio below one favors the cellular strategy under the stated analysis. It does not tell a patient the absolute chance of experiencing the event. An interval including one leaves differences in either direction plausible. EFS means event-free survival, PFS progression-free survival and OS overall survival. Definitions and time origins vary.',
          '| Trial | Outcome | HR (95% CI) | Analysis | Preliminary reading | Source |\n| --- | --- | --- | --- | --- | --- |\n'+
          '\n'.join(f'| {studies[r["study"]]["name"]} | {r["result"]} | {r["hr"]} ({r["low"]}–{r["high"]}) | {r["estimate"]} | {r["confidence"]} | {cite([r["ref"]])} |' for r in a['contrasts']),
          '### Early relapsed or refractory large B-cell lymphoma',
          'ZUMA-7 and TRANSFORM favored the cellular strategy for their event-free outcomes. BELINDA did not demonstrate superiority. The protocols differ in when persistent disease becomes an event, opportunities for bridging, timing of imaging and decisions about new treatment. In ZUMA-7, one FDA display separates two retreatments from other new therapy. Including them accounts for a difference between published event categories. The totals agree. '+cite(['C8','C9','D7','C12','C4']),
          'For ZUMA-7 the survival look after 153 deaths did not cross its early stopping boundary. The prespecified later analysis after 177 deaths did meet its boundary. The hazard ratios are similar. More information and a different decision threshold changed the inference. In TRANSFORM later cellular treatment in controls complicates a comparison of receipt. DALY 2-EU addresses patients ineligible for transplant and compares 82 assigned to zamto-cel with 78 assigned to rituximab, gemcitabine and oxaliplatin (R-GemOx). The eight other controls received a different regimen. Its adjusted survival comparison relies on assumptions about switching. '+cite(['D5','D6','C10','C13','C51']),
          '### Multiple myeloma',
          'KarMMa-3 and CARTITUDE-4 both showed longer progression-free survival. KarMMa-3 included patients after two to four regimens. Its interim survival analysis includes early deaths and later switching. CARTITUDE-4 studied lenalidomide-refractory disease after one to three lines. Its primary test assigned zero weight to events in the first eight weeks while retaining the randomized population. During those weeks 22 people assigned to cilta-cel and eight controls progressed or died. An unweighted estimate of 0.40 still favored the assigned strategy. The second interim overall survival result also favored assignment to cilta-cel. Applying one average effect across the populations would conceal these differences. '+cite(['C14','C15','C18','C19']),
          'Early mortality deserves a separate reading. In KarMMa-3, 45 of 254 people assigned to ide-cel and 15 of 132 controls died within nine months. In CARTITUDE-4, 29 of 208 assigned to cilta-cel and 25 of 211 controls died within ten months. Both comparisons start at randomization and include deaths before infusion. They describe all causes of death. These early numerical differences cannot identify which deaths the cells caused. '+cite(['C16','C120']),
          '### Gastric and gastroesophageal junction cancers',
          'In the biomarker-selected CT041-ST-01 trial, median progression-free survival was 3.25 months with satri-cel and 1.77 months with physician’s choice. The overall survival interval includes one. The efficacy analysis included 104 and 52 randomized patients. Among the people who started treatment, 87 of 88 and 30 of 48 experienced a grade 3 or worse adverse event, respectively. Later receipt of the cellular therapy in controls and the requirements of a switching adjustment limit interpretation. Separate early studies of other CLDN18.2 products cannot substitute for that comparator. '+cite(['C33','T200','C253']),
          '### How secure are the comparisons?',
          'Separate AI readings checked the selected hazard ratios and limits against trial sources. Review [domain assessments](../data/result_appraisal.csv), [independent checks and disagreements](../data/comparison_checks.csv), [other direct comparisons](../data/direct_appraisal.csv) and [study-level limitations](../data/bias.csv). “Moderate support” and “Uncertain” are descriptive judgments. Formal result-level bias assessment and certainty grading remain incomplete. No meta-analysis or score across products was calculated.',
          '## Documented technology coverage',
          f'The {f["profiles"]:,} profiles include different stages, courses, comparator technologies and versions. A product can have multiple profiles. A reported feature counts once per profile in the table below even where there are multiple supporting papers. The denominator includes boundary examples, so a blank has no interpretation as a biological absence.',
          '| Dimension | Profiles with cited features | Distinct feature reports |\n| --- | ---: | ---: |\n'+
          '\n'.join(f'| {axis["title"]} | {len({v["id"] for v in a["variants"]for x in v["features"] if x["axis"]==axis["id"]})} | {len({a["sourcesByID"][x["ref"]]["report"] for v in a["variants"]for x in v["features"] if x["axis"]==axis["id"]})} |' for axis in a['axes']),
          'The [coverage table](../data/coverage.csv) distinguishes incomplete extraction, uncertain descriptions, explicit absences and inapplicable questions. [Related versions](../data/version_links.csv) trace distinct and possibly related products. For example, a receptor that recognizes two sites on one antigen differs from one recognizing two antigens. Detecting two markers in a clinical record does not establish how the receptors were arranged. '+cite(['T1','T13','T15'])]
    group=None
    for entry in a['findings']:
        if group!=entry['group']:
            group=entry['group']
            rows.append('## '+group)
        rows.extend(['### '+entry['title'],entry['text']+' '+cite(entry['refs']),entry['meaning']])
    rows.extend(['## Limits of generalization',
                 'Commercial approval documents answer a regulatory question at a particular date. For instance, US approval history distinguishes an accelerated action from a later conversion for a specific indication. New safety information can change product warnings even after approval. Read the [dated decisions](../data/decisions.csv) and current jurisdiction-specific information. '+cite(['R8','R25','R26','R27','R28','R30']),
                 'The evidence map is skewed toward indexed, retrievable, named technologies and trial reports. Unpublished designs, incompletely described products, disconnected follow-up, inaccessible documents, language coverage, article corrections and selective outcome reporting may change these conclusions. Human appraisal, complete eligibility assessment and a final search update remain necessary before a definitive review.'])
    return '\n\n'.join(rows)+'\n'
