"""Ten descriptive exercises. Run with Python 3.10+ from any directory."""
import csv
from pathlib import Path

root = Path(__file__).resolve().parent


def read(name):
    with (root / (name + '.csv')).open(encoding='utf8', newline='') as f:
        return list(csv.DictReader(f))


def emit(lab, label, value):
    result = 'NA' if value is None else f'{value:.6f}'
    print(f'{lab},{label},{result}')


def solve():
    flow = {r['id']: int(r['count']) for r in read('flow')}
    for key in ('attempted', 'successful'):
        emit(1, key, flow['positive'] / flow[key] if flow[key] else None)
    for row in read('landscape'):
        if row['positive']:
            n = int(row['cohort_size'])
            emit(1, row['feature'], int(row['positive']) / n if n else None)

    profiles = read('profiles')
    for a in '10':
        for b in '10':
            emit(2, a + b, sum(r['KRAS'] == a and r['TP53'] == b for r in profiles))

    groups = {}
    for row in read('observations'):
        groups.setdefault(int(row['lab']), []).append((row['item'], row['a'], row['b'], row['c']))
    for label, a, b, c in groups[3]:
        emit(3, label + ' residual', (float(a) + float(b)) / 2 - float(c))
    for label, a, b, c in groups[4]:
        purity = float(a)
        emit(4, label, purity * float(b) / (purity * float(c) + 2 * (1 - purity)))
    paired = [(a, b) for _, a, b, _ in groups[5] if a == 'negative' and b in ('positive', 'negative')]
    emit(5, 'evaluable', len(paired))
    emit(5, 'additional', sum(b == 'positive' for a, b in paired))
    for label, a, b, c in groups[6]:
        emit(6, label, float(a) * float(b) + (1 - float(a)) * float(c))
    counts = [(int(a), int(b)) for _, a, b, _ in groups[7]]
    emit(7, 'pooled', sum(a for a, b in counts) / sum(b for a, b in counts))
    emit(7, 'donor mean', sum(a / b for a, b in counts) / len(counts))
    events = [(int(a), int(b)) for _, a, b, _ in groups[8]]
    survival = 1
    for day in sorted({t for t, event in events if event}):
        risk = sum(t >= day for t, _ in events)
        deaths = sum(t == day and event for t, event in events)
        survival *= 1 - deaths / risk
        emit(8, 'risk ' + str(day), risk)
        emit(8, 'survival ' + str(day), survival)
    for label, a, b, _ in groups[9]:
        emit(9, label, (1 - float(a)) ** int(b))
    for label, month, call, coverage in groups[10]:
        if coverage == 'covered' and call == 'detected':
            emit(10, label, int(month))


if __name__ == '__main__':
    print('exercise,measure,value')
    solve()
