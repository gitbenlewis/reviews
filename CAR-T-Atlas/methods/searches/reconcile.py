"""Compare two complete runs and retain the later membership deltas without double counting."""

from collections import Counter
from pathlib import Path
import json
import sys

from index_records import identifier, table


def manifests(folder):
    result = {}
    for f in sorted(folder.glob('*/manifest.json')):
        x = json.loads(f.read_text())
        result[x['search']] = x
    return result


def compare(first,second):
    before, after = manifests(first), manifests(second)
    if before.keys()!=after.keys() or not before:
        raise ValueError('Missing or unmatched query blocks')
    initial, final, rows = set(), set(), []
    for name, a in before.items():
        b=after[name]
        if (a['platform'],a['query'])!=(b['platform'],b['query']):
            raise ValueError('Strategy changed in '+name)
        old,new=[Counter(identifier(row['platform'],k)for k in row['ids']) for row in (a,b)]
        initial.update(old)
        final.update(new)
        repeats=lambda z:' | '.join(sorted(k for k,v in z.items() if v>1))
        difference=lambda x,y:' | '.join(sorted(x.keys()-y.keys()))
        rows.append([name,a['date'],b['date'],len(a['ids']),len(b['ids']),len(old),len(new),
                     repeats(old),repeats(new),difference(new,old),difference(old,new)])
    table('refresh.csv','search initial refreshed initial_hits refreshed_hits initial_unique refreshed_unique initial_repeats refreshed_repeats new_to_block lost_from_block',rows)
    print('Refreshed blocks',len(rows),'total distinct',len(final))
    print('New identifiers',sorted(final-initial))
    print('No longer retrieved',sorted(initial-final))


if __name__=='__main__':
    compare(Path(sys.argv[1]),Path(sys.argv[2]))
