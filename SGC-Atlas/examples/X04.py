# X04 | Simulated | Locate an observation gap
# Examine the scan and symptom history after surgery and radiation. What is the last assessment for distant recurrence?
from common import table

visits = table('visits')


def endpoint(horizon):
    seen = [int(r['month']) for r in visits
            if int(r['month']) <= horizon and r['distant'] != 'Missing']
    events = [int(r['month']) for r in visits
              if int(r['month']) <= horizon and r['distant'] == 'Recurrence']
    return f'{min(events)} months detected' if events else f'{max(seen)} months censored'


print(endpoint(18), '->', endpoint(24))
