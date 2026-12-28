# X08 | Simulated | Read a variant allele fraction
# Change the tissue context and the sequencing depth. Can equal read fractions determine tumor purity or clonality?
from common import pct, table

values = []
for specimen in table('reads'):
    n, d = int(specimen['variant']), int(specimen['depth'])
    assert 0 <= n <= d
    values.append(pct(n, d))
print(' / '.join(values))
