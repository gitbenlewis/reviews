"""Read local exercise tables and format fractions at display precision."""
import csv
from pathlib import Path


def table(name):
    path = Path(__file__).parent / 'data' / (name + '.csv')
    with path.open(encoding='utf-8', newline='') as stream:
        return list(csv.DictReader(stream))


def counts():
    return {r['id']: int(r['value']) for r in table('cohorts')}


def pct(n, d):
    return f'{100 * n / d:.1f}%' if d else 'undefined'
