"""Published test set (Vallado et al. 2006) against src/sgp4.c."""
import sys, numpy as np, ctypes as C
from orbits import *
L.sat_at.argtypes = [C.c_void_p, C.c_double, P(np.float64)]
tle = {i: e for i, n, e in read_tle(open('tests/sgp4/SGP4-VER.TLE').read())}
s = None; worst = []; k = None
for l in open('tests/sgp4/tcppver.out'):
    p = l.split()
    if len(p) == 2 and p[1] == 'xx': k = int(p[0]); s = Sats([tle[k]]); continue
    v = np.array(p[:7], float); rv = np.zeros(6); e = L.sat_at(s.buf, v[0], rv)
    worst.append((np.abs(rv[:3]-v[1:4]).max()*1e6 if not e else np.nan, k, v[0], e))
w = np.array([a[0] for a in worst]); print(len(w), 'positions,', len({a[1] for a in worst}), 'satellites; worst error', round(np.nanmax(w), 4), 'mm; errors', [a for a in worst if a[3]])
print(sorted(worst, key=lambda a: -np.nan_to_num(a[0]))[:6]); sys.exit(not np.nanmax(w) < 1)
