"""Run the six examples from their directory or pass another input directory."""

import csv
from pathlib import Path
from statistics import mean, median
import sys


def ratio(n, total):
    return n / total if total else None


def survival(rows, horizon):
    # An event and a censoring on the same day both enter the risk set.
    observations = [(float(r['months']), r['status']) for r in rows if r['months']]
    times = sorted({t for t, s in observations if t <= horizon and s == 'event'})
    km = 1.0
    for t in times:
        at_risk = sum(x >= t for x, s in observations)
        events = sum(x == t and s == 'event' for x, s in observations)
        km *= 1 - events / at_risk
    if km and not any(x >= horizon for x, s in observations):
        return None
    return km


def analyze(folder):
    def read(name):
        with (folder / (name+'.csv')).open(encoding='utf-8', newline='') as source:
            return list(csv.DictReader(source))

    for row in read('remission'):
        yield '1', row['population'], ratio(int(row['n']), int(row['N']))
    reports = read('reports')
    yield '2', 'reports', len({r['report'] for r in reports})
    yield '2', 'studies', len({r['study'] for r in reports})
    yield '2', 'survey_reports', len({r['report'] for r in reports if r['population']=='survey'})

    pairs = {(r['variant'], r['feature']) for r in read('features')}
    yield '3', 'variants', len({v for v,f in pairs})
    yield '3', 'memberships', len(pairs)
    for label in ('two_targets', 'one_receptor', 'two_populations'):
        yield '3', label, sum(f == label for v,f in pairs)

    people = read('flow')
    treated = [p for p in people if p['infusion']]
    for start in ('referral','enrollment','collection'):
        group = [p for p in people if p[start]]
        days = [float(p['infusion'])-float(p[start]) for p in treated if p[start]]
        yield '4', start+'_to_infusion', ratio(len(days),len(group))
        yield '4', start+'_days_among_treated', median(days) if days else None
    rows = read('km')
    known = [r for r in rows if r['months'] and (float(r['months'])>=12 or r['status']=='event')]
    at_12 = sum(float(r['months'])>12 or (float(r['months'])==12 and r['status']=='censored')
                for r in known)
    yield '5', 'observed_at_12', ratio(at_12,len(known))
    yield '5', 'km_at_12', survival(rows,12)

    surveys = read('surveys')
    def average(field):
        scores = [float(r[field]) for r in surveys if r[field]]
        return mean(scores) if scores else None
    before, after = average('baseline'), average('month3')
    changes = [float(r['month3'])-float(r['baseline']) for r in surveys if r['baseline'] and r['month3']]
    yield '6', 'pairs', len(changes)
    yield '6', 'difference_in_means', after-before if None not in (after,before) else None
    yield '6', 'paired_change', mean(changes) if changes else None


def render(folder):
    lines = ['exercise\tmetric\tvalue']
    for exercise, metric, value in analyze(folder):
        result = 'NA' if value is None else f'{value:.6f}'
        lines.append('\t'.join((exercise,metric,result)))
    return '\n'.join(lines)+'\n'


if __name__ == '__main__':
    source = Path(sys.argv[1]) if len(sys.argv)>1 else Path(__file__).parent/'data'
    print(render(source), end='')
