"""The 2009 crash from the last public orbits before it."""
from orbits import *
import numpy as np
T = open('data/crash.tle').read()
a = read_tle(T); s = Sats([x[2] for x in a]); jd = 2454872.5
from scipy.optimize import minimize_scalar
def gap(sec):
    r, e = s.at(jd, sec/86400); return np.linalg.norm(r[0, :3]-r[1, :3])
t0 = 16*3600+56*60; g = [(gap(t0+k*.25), t0+k*.25) for k in range(-400, 400)]
m = minimize_scalar(gap, bounds=(min(g)[1]-1, min(g)[1]+1), method='bounded', options=dict(xatol=1e-6)); r, _ = s.at(jd, m.x/86400)
print('closest %.0f m at 16:55:%.3f, %.2f km/s, height %.0f km' % (m.fun*1000, m.x-16*3600-55*60, np.linalg.norm(r[0, 3:]-r[1, 3:]), np.linalg.norm(r[0, :3])-6371))
d = r[1, :3]-r[0, :3]; up = r[0, :3]/np.linalg.norm(r[0, :3]); print('gap up/down %.0f m' % (d@up*1000), 'angle', np.degrees(np.arccos(r[0, 3:]@r[1, 3:]/np.linalg.norm(r[0, 3:])/np.linalg.norm(r[1, 3:]))))
