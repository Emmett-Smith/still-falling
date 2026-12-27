"""Dated element files -> one history per piece. Writes build/hist.npz"""
import glob, os, csv, numpy as np
from orbits import *
now = {}
for f in ('cosmos-2251-debris', 'iridium-33-debris', 'fengyun-1c-debris'):
    for i, n, e in read_csv(f'data/raw/now/{f}.csv'): now[i] = e
sat = {}
for r in csv.DictReader(open('data/raw/now/satcat.csv')):
    p = r['OBJECT_ID'][:8]
    if p in ('1997-051', '1993-036', '1999-025'):
        i = int(r['NORAD_CAT_ID']); d = r['DECAY_DATE']
        # keep only the wreck and its pieces (these launches also carried other satellites)
        if 'DEB' in r['OBJECT_NAME'] or i in (24946, 22675, 25730): sat[i] = (p, jd_of(dt.datetime.fromisoformat(d))[0] if d else np.nan)
H = {}
for d, name in enumerate(('iridium-33-debris', 'cosmos-2251-debris', '1999-025')):
    for f in sorted(glob.glob(f'data/raw/wb/{name}/*.txt')):
        t = os.path.basename(f)[:14]; got = jd_of(dt.datetime.strptime(t, '%Y%m%d%H%M%S')); got = got[0]+got[1]
        for i, n, e in read_tle(open(f, errors='replace').read()):
            if i in sat and e[0]+e[1] < got+1: H.setdefault(i, {})[round(e[0]+e[1], 6)] = (e, got)
for i, e in now.items():
    if i in sat: H.setdefault(i, {})[round(e[0]+e[1], 6)] = (e, 2461401.6)
rows = []
for i in sorted(H):
    for k in sorted(H[i]): e, got = H[i][k]; rows.append([i, got]+e)
rows = np.array(rows); ids = np.array(sorted(sat)); 
np.savez('build/hist.npz', rows=rows, ids=ids, party=np.array([('1997-051', '1993-036', '1999-025').index(sat[i][0]) for i in ids]), decay=np.array([sat[i][1] for i in ids]))
if __name__ == '__main__':
    party = np.array([('1997-051', '1993-036', '1999-025').index(sat[i][0]) for i in ids]); dec = np.array([sat[i][1] for i in ids])
    for p in range(3):
        m = party == p; h = np.isin(ids, list(H)) & m
        cut = 2455593.5 if p < 2 else 2454863.5
        r = rows[np.isin(rows[:, 0], ids[m]) & (rows[:, 1] < cut)]; seen = np.unique(r[:, 0]); up = [(np.isnan(dec[ids == s][0]) or dec[ids == s][0] > cut) for s in seen]
        span = [np.ptp(r[r[:, 0] == s, 2]) for s in seen]
        print(p, 'catalogued', m.sum(), 'down', np.isfinite(dec[m]).sum(), 'with history', h.sum(), 'elements', np.isin(rows[:, 0], ids[m]).sum(), '| before cutoff', len(seen), 'still up then', sum(up), 'median span', np.median(span), 'n el', np.median(np.unique(r[:, 0], return_counts=True)[1]))
