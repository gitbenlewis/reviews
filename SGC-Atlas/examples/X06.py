# X06 | Published pathology series | Condition on histology and origin
# Compare Q61R among mutant and all epithelial–myoepithelial carcinomas. Then divide the series by precursor history.
from common import counts, pct

c = counts()
assert c['denovo'] + c['expa'] == c['emc']
assert c['denovom'] + c['expam'] == c['mut']
groups = [('mut', 'emc'), ('q61r', 'mut'), ('q61r', 'emc'),
          ('denovom', 'denovo'), ('expam', 'expa')]
values = [pct(c[n], c[d]) for n, d in groups]
print(' / '.join(values + [pct(0, 0)]))
