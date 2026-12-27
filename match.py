import numpy as np, csv, sys, datetime as dt, glob
from orbits import jd_of
Z = np.load('build/now.npz'); ids, el, act, nm = Z['ids'], Z['el'], Z['active'], Z['names']; ix = {i: k for k, i in enumerate(ids)}; ep = el[:, 0]+el[:, 1]
d0, days = float(sys.argv[1]), float(sys.argv[2]); jd, jf = jd_of(dt.datetime(2026, 12, 26, 13)); T0 = jd+jf+d0
R = np.load(f'build/passes_{sys.argv[1]}.npy')
print('mine by speed', np.histogram(R['kms'], [0, .01, .05, .2, 1, 5, 20])[0])
S = []; miss_obj = 0
for r in csv.DictReader(open(sys.argv[3] if len(sys.argv) > 3 else 'data/raw/now/sort-minRange.csv')):
    j = jd_of(dt.datetime.fromisoformat(r['TCA'])); t = (j[0]-jd+j[1]-jf-d0)*86400
    if not 0 <= t < days*86400: continue
    a, b = int(r['NORAD_CAT_ID_1']), int(r['NORAD_CAT_ID_2'])
    if a not in ix or b not in ix: miss_obj += 1; continue
    a, b = ix[a], ix[b]; TT = j[0]+j[1]; same = abs(TT-float(r['DSE_1'])-ep[a]) < .0012 and abs(TT-float(r['DSE_2'])-ep[b]) < .0012
    S.append((min(a, b), max(a, b), t, float(r['TCA_RANGE']), float(r['TCA_RELATIVE_SPEED']), same))
S = np.array(S); print('published', len(S), 'objects I lack', miss_obj, 'same elements', int(S[:, 5].sum()), 'by speed', np.histogram(S[:, 4], [0, .01, .05, .2, 1, 5, 20])[0])
D = {}
for k, r in enumerate(R): D.setdefault((min(r['a'], r['b']), max(r['a'], r['b'])), []).append(k)
def look(S, tag):
    if not len(S): print(tag, 0); return set(), []
    hit, dt_, dr = 0, [], []; lost = []; used = set()
    for s in S:
        c = D.get((int(s[0]), int(s[1])), []); c = [k for k in c if abs(R['t'][k]-s[2]) < 30]
        if c: k = min(c, key=lambda k: abs(R['t'][k]-s[2])); hit += 1; dt_.append(R['t'][k]-s[2]); dr.append(R['km'][k]-s[3]); used.add(k)
        else: lost.append(s)
    dt_, dr = np.abs(dt_), np.abs(dr); print(tag, len(S), 'found %.3f' % (hit/max(1, len(S))), 'time off median %.4f s p95 %.4f' % tuple(np.quantile(dt_, [.5, .95])), 'range off median %.1f m p95 %.1f' % tuple(1000*np.quantile(dr, [.5, .95])))
    return used, lost
fast = S[:, 4] > .2
look(S[fast & (S[:, 5] == 0)], 'older elements, over 0.2 km/s'); u, lost = look(S[fast & (S[:, 5] == 1)], 'same elements, over 0.2 km/s'); look(S[~fast & (S[:, 5] == 1)], 'same elements, slow')
for s in lost[:12]: print('  lost', nm[int(s[0])], '/', nm[int(s[1])], s[2:].round(3))
# the other way: my passes between pairs whose elements all match
# elements known the same, by object
okk = set(); bad = set()
for s in S:
    for w in s[:2]: (okk if s[5] else bad).add(int(w))
okk = np.array(sorted(okk)); m = np.isin(R['a'], okk) & np.isin(R['b'], okk) & (R['kms'] > .2) & (R['km'] < 4.99)
P = {}
for s in S: P.setdefault((int(s[0]), int(s[1])), []).append(s[2])
ex = [r for r in R[m] if not any(abs(t-r['t']) < 30 for t in P.get((min(r['a'], r['b']), max(r['a'], r['b'])), []))]
print('my fast passes between vetted objects', m.sum(), 'not published', len(ex)); 
for r in ex[:12]: print('  extra', nm[r['a']], act[r['a']], '/', nm[r['b']], act[r['b']], r['t'], r['km'], r['kms'])
fam = lambda k: str(nm[k]).split('-')[0].split(' ')[0]
from collections import Counter
print('extras by family', Counter(tuple(sorted((fam(r['a']), fam(r['b'])))) for r in ex).most_common(8)); same = [r for r in ex if fam(r['a']) == fam(r['b'])]; print('extras within one fleet', len(same), 'other', len(ex)-len(same))
print('published within Starlink', sum(fam(int(s[0])) == fam(int(s[1])) == 'STARLINK' for s in S))
