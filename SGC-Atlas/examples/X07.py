# X07 | Published and simulated | Reverse the condition
# Keep the published salivary duct carcinoma subset intact. Reverse the question in a separate table with both assays complete.
from common import counts, table

c = counts()
x = table('profiles')
both = sum(int(r['hras']) * int(r['pik3ca']) for r in x)
hras = sum(int(r['hras']) for r in x)
pik3ca = sum(int(r['pik3ca']) for r in x)
print(f"{c['sdcp']}/{c['sdcm']} published, {both}/{hras} vs {both}/{pik3ca} simulated")
