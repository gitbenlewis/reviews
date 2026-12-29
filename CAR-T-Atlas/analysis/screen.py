"""Keep recall-oriented title routing separate from eligibility decisions."""

from collections import Counter, defaultdict

TITLE_CODES = {
    'P': 'Possible primary report',
    'R': 'Apparent secondary source',
    'U': 'Unclear, retain for review',
    'X': 'No clear connection at title level',
}


def title_pass(votes):
    """Prefer a possible study to every other route, and keep disagreements."""
    rows=[]
    compact={}
    distribution=defaultdict(Counter)
    for row in votes:
        a,b=row['first'],row['second']
        if a==b:
            chosen=a
            basis='Initial routes agreed'
        elif 'P' in (a,b):
            chosen='P'
            basis='Retain a possible primary study identified in either pass'
        else:
            chosen='U'
            basis='Review the disagreement at abstract or report level'
        key=row['report']
        batch=row['batch']
        distribution[batch.rsplit('-',1)[0]].update([chosen,'same' if a==b else 'split'])
        rows.append([key,batch,a,b,chosen,basis])
        compact[key]=a+b+chosen
    totals=sum(distribution.values(),Counter())
    return rows,compact,dict(
        pairs=len(rows),
        agreed=totals['same'],
        routes={c:totals[c] for c in TITLE_CODES},
        queues={k:dict(x)for k,x in distribution.items()},
        codebook=TITLE_CODES,
    )
