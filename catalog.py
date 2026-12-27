"""Everything tracked, from today's files. Writes build/now.npz"""
import csv, numpy as np
from orbits import *
A = {}; act = set()
for f in ('name-RB', 'name-DEB', 'name-UNKNOWN', 'cosmos-2251-debris', 'iridium-33-debris', 'fengyun-1c-debris', 'cosmos-1408-debris', 'last-30-days', 'decaying', 'active'):
    for i, n, e in read_csv(f'data/raw/now/{f}.csv'):
        if i not in A or e[0]+e[1] > A[i][1][0]+A[i][1][1]: A[i] = (n, e)
        if f == 'active': act.add(i)
ids = np.array(sorted(A)); el = np.array([A[i][1] for i in ids]); s = Sats(el)
np.savez('build/now.npz', ids=ids, el=el, names=np.array([A[i][0] for i in ids]), active=np.array([i in act for i in ids]))
print(len(ids), 'objects', len(act), 'active; deep', (el[:, 2] < 6.4).sum())
