# X03 | Simulated | Trace the testing sequence
# Change the second RNA test. Which specimens have a conclusive result for a named fusion?
from common import table

tests = table('testing')


def conclusive(key):
    calls = [r[key] for r in tests]
    n = calls.count('ETV6::NTRK3')
    return f"{n}/{n + calls.count('Negative')} confirmed"


followup = [r['repeat'] for r in tests]
print(f"{conclusive('rna')} -> {conclusive('repeat')}, "
      f"{followup.count('Not tested')} untested, {followup.count('Unresolved')} unresolved")
