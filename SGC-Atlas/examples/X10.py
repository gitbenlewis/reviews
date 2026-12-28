# X10 | Conference poster and sponsor plan | Audit a selected table
# Trace the FIT-001 monotherapy counts. Decide whether the highlighted cases or an announced future study can supply a salivary response rate.
from common import counts, table

c = counts()
assert c['fitpr'] + c['fitsd'] == c['fits'] <= c['fitb'] <= c['fithe']
salivary = next(r for r in table('cohorts') if r['id'] == 'fits')
plan = next(r for r in table('evidence') if r['id'] == 'plan')
# Neither the outcome-selected group nor planned enrollment is a usable denominator.
assert salivary['parent'] == 'fitb' and plan['kind'] == 'Sponsor forecast'
print(f"All {c['fit']} treated, {c['fite']} evaluable. HRAS {c['fith']} treated, {c['fithe']} evaluable. "
      f"{c['fitb']} selected, {c['fits']} salivary. SGC ORR unavailable.")
