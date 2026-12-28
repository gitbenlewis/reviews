# X05 | Published trial | Distinguish progression from response
# Compare six-month progression-free survival with objective response in recurrent or metastatic adenoid cystic carcinoma.
from common import table

# Look up the reported estimates without deriving participant counts.
p = {(r['arm'], r['endpoint']): int(r['percent']) for r in table('accOutcomes')}
ax = p['Axitinib', '6-month PFS']
obs = p['Observation', '6-month PFS']
orr = p['Axitinib', 'ORR']
print(f'{ax}% vs {obs}% PFS, {orr}% axitinib ORR')
