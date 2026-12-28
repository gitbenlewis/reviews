# X01 | Published series | Change the denominator
# Count mucoepidermoid carcinomas among all salivary tumors and again among the malignant tumors.
from common import counts, pct

c = counts()
assert c['benign'] + c['malignant'] == c['all']
print(pct(c['mec'], c['all']), '/', pct(c['mec'], c['malignant']))
