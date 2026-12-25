import json, sys
r = json.load(open(sys.argv[1] if len(sys.argv) > 1 else '/tmp/simout.json'))
print('DEATHS:')
for d in r['deaths']: print(' ', d)
print('ATTACKS:')
for a in r['attacks']: print(' ', a)
print('PEAK:', r['peak'], 'at', r['peakAt'])
print('FINAL:', r['final'])
