# X02 | Simulated | Count people and specimens
# Add a second biopsy. How many people, primary sites and specimens does it add?
from common import table

records = table('specimens')
first = [r for r in records if r['phase'] != 'Repeat biopsy at recurrence']


def summarize(rows):
    people = {r['person'] for r in rows}
    sites = {r['primary'] for r in rows} - {'Unknown'}
    unknown = {r['person'] for r in rows if r['primary'] == 'Unknown'}
    return people, sites, unknown


assert summarize(first) == summarize(records)
people, known, missing = map(len, summarize(first))
print(f'{people} people, {known} known sites, {missing} unknown, '
      f'{len(first)} specimens -> {len(records)} specimens')
