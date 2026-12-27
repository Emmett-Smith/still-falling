"""Fit each piece's drag from its early orbits, then forecast when it falls."""
import numpy as np, csv, ctypes as C, re
from concurrent.futures import ThreadPoolExecutor
from orbits import jd_of
import datetime as dt
D = C.CDLL('build/decay.dylib'); P = np.ctypeslib.ndpointer(np.float64, flags='C')
D.decay.restype = C.c_double; D.decay.argtypes = [C.c_double]*5+[P, C.c_int, P, C.c_int, P, C.c_double]; D.air_init()
JD0 = jd_of(dt.datetime(2000, 1, 1))[0]; NM = 540   # months of 30.4375 days from 2000
Z = np.load('build/hist.npz'); ROWS, IDS, PARTY, DECAY = Z['rows'], Z['ids'], Z['party'], Z['decay']
def size(n, e, i):   # mean motion (revs/day) -> mean orbit size in km
    no = n*2*np.pi/1440; k = 60/np.sqrt(6378.135**3/398600.8); d = .75*.001082616*(3*np.cos(np.radians(i))**2-1)/(1-e*e)**1.5
    a = (k/no)**(2/3); x = d/a**2; a = a*(1-x*x-x*(1/3+134*x*x/81)); return (k/(no/(1+d/a**2)))**(2/3)*6378.135
def months(y, m): return (jd_of(dt.datetime(y, m, 15))[0]-JD0)/30.4375
def sun_seen(until=None):
    """observed sunlight index and magnetic index by month; nothing after `until`"""
    f = np.full(NM, np.nan); k = f.copy(); acc = [[] for _ in range(NM)]
    for r in csv.DictReader(open('data/raw/now/sw.csv')):
        d = dt.datetime.fromisoformat(r['DATE'])
        if d.year < 2000 or r['F10.7_DATA_TYPE'] not in ('OBS', 'INT') or not r['KP_SUM']: continue
        jd = jd_of(d)[0]
        if until and jd >= until: continue
        acc[int((jd-JD0)/30.4375)].append((float(r['F10.7_ADJ']), float(r['KP_SUM'])/80))
    for i, a in enumerate(acc):
        if len(a) > 8: f[i], k[i] = np.mean(a, 0)
    return f, k
def sun_forecast(path, until, col=3):
    """seen up to `until`, then the published forecast, then the same cycle again 11 years on"""
    f, k = sun_seen(until)
    for l in open(path):
        p = l.split()
        if re.match(r'^20\d\d \d\d ', l):
            m = int(round(months(int(p[0]), int(p[1]))))
            if np.isnan(f[m]): f[m] = float(p[2+col])
    for m in range(1, NM):
        if np.isnan(f[m]): f[m] = f[m-132] if not np.isnan(f[m-132]) else f[m-1]
    k[np.isnan(k)] = np.nanmean(k); return f, k
def sun_real():
    """what really happened, then NOAA's current forecast for the months after the data ends"""
    import json
    f, k = sun_seen(); last = np.flatnonzero(np.isfinite(f))[-1]
    for r in json.load(open('data/raw/solar/swpc_now.json')):
        m = int(round(months(*map(int, r['time-tag'].split('-')))))
        if last < m < NM: f[m] = r['predicted_f10.7']
    for m in range(1, NM):
        if np.isnan(f[m]): f[m] = f[m-132] if m > last else f[m-1]
    k[np.isnan(k)] = 2.0; return f, k, last
def heat(f, k, resp=1.0):
    f = np.where(np.isnan(f), 80, f); k = np.where(np.isnan(k), 2, k); s = np.convolve(np.pad(f, 1, 'edge'), [1/3]*3, 'valid')
    return 379+resp*(3.24*s+1.3*(f-s))+28*k+.03*np.exp(k)
def run(a, e, i, B, t0, Tc, tq, tend):
    tq = np.asarray(tq, float); out = np.zeros(max(len(tq), 1)); r = D.decay(a, e, np.radians(i), B, t0-JD0, Tc, NM, tq if len(tq) else out, len(tq), out, tend); return r, out[:len(tq)]
def fit(r, Tc, floor=.01):
    """r: rows of one piece in time order -> size at the last look, drag, its error (log), scatter in km"""
    t = r[:, 2]+r[:, 3]; a = size(r[:, 4], r[:, 5], r[:, 6]); e = np.median(r[:min(5, len(r)), 5]); i = r[0, 6]
    if len(t) < 3 or np.ptp(t) < 45: return None
    A, B = a[0], .1; J = None
    for it in range(12):
        _, m = run(A, e, i, B, t[0], Tc, t-t[0], np.ptp(t)+1)
        if (m == 0).any(): B *= .5; continue
        d = m-A; res = a-m; s = max(1.4826*np.median(np.abs(res-np.median(res))), floor); w = 1/(1+(res/(2.5*s))**2)
        X = np.stack([np.ones_like(d), d], 1); N = X.T@(X*w[:, None])+np.diag([0, 1e-12]); p = np.linalg.solve(N, X.T@(w*res)); step = np.clip(p[1], -.8, 3)
        A += p[0]; B = np.clip(B*(1+step), 1e-5, 50)
        if abs(step) < 1e-3 and it > 3: break
    err = np.sqrt(np.linalg.inv(N)[1, 1])*s
    _, m = run(A, e, i, B, t[0], Tc, t-t[0], np.ptp(t)+1); return m[-1], B, max(err, .02), s, t[-1], r[-1, 5], i
def pool(f, xs):
    with ThreadPoolExecutor(3) as p: return list(p.map(f, xs))
def fits(party, cut, Tc, floor=.01):
    """every piece known and still up at the cutoff, using only files dated before it"""
    m = np.isin(PARTY, party); ids = IDS[m]; dec = DECAY[m]; R = ROWS[(ROWS[:, 1] < cut) & np.isin(ROWS[:, 0], ids)]; R = R[np.lexsort((R[:, 2]+R[:, 3], R[:, 0]))]
    g = np.split(R, np.flatnonzero(np.diff(R[:, 0]))+1); ok = []
    for x in g:
        d = dec[ids == x[0, 0]][0]
        if np.isfinite(d) and d < cut or cut-x[-1, 1] > 120: continue   # already down, or lost before the cutoff
        ok.append(x)
    return [(int(x[0, 0]), f) for x, f in zip(ok, pool(lambda x: fit(x, Tc, floor), ok))], len(ok)
