# X09 | Published salivary cohort | Reconcile response groups
# Trace access, scan assessment and response in the tipifarnib report. How many stable cases contribute to objective response?
from common import counts, pct

c = counts()
treated = c['protocol'] + c['access']
d = c['pr'] + c['sd'] + c['pd']
assert treated == c['tip'] == d + c['ne']
assert d == c['eval']
print(f"{treated} treated, {d} evaluable, {pct(c['pr'], d)} PR, "
      f"{pct(c['sd'], d)} SD, {pct(c['pr'] + c['sd'], d)} PR + SD")
