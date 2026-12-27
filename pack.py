"""Everything the page needs, as small binary blocks in web/data.js"""
import base64, json, gzip
from falling import *
from orbits import *
MU = 398600.4418; CR = 2454872.5+(16*3600+55*60+59.796)/86400
Fz = np.load('build/final.npz'); fx = {int(i): k for k, i in enumerate(Fz['id'])}
T = read_tle(open('data/crash.tle').read()); par = Sats([x[2] for x in T]); rv, _ = par.at(2454872.5, CR-2454872.5); rc = rv[:, :3].mean(0)
def osc(r, v):
    h = np.cross(r, v); e = np.cross(v, h)/MU-r/np.linalg.norm(r); return 1/(2/np.linalg.norm(r)-v@v/MU), e, h
def rates(a, e, i):
    p = 1.5*.00108263*(6378.137/(a*(1-e*e)))**2*np.sqrt(MU/a**3)*86400; c = np.cos(i); return -p*c, p*(2-2.5*np.sin(i)**2)
def kick(x, party):
    """speed of a piece just after the crash, from its first orbit carried back to that moment and place"""
    def vel(a_osc, e, i, O, w):
        n = np.array([np.sin(i)*np.sin(O), -np.sin(i)*np.cos(O), np.cos(i)]); u = rc/np.linalg.norm(rc); n = n-(n@u)*u; n /= np.linalg.norm(n); t = np.cross(n, u); R = np.linalg.norm(rc)
        lat = np.arctan2(u[2]/np.sin(i), u@np.array([np.cos(O), np.sin(O), 0])); f = lat-w; vr = np.sqrt(MU/(a_osc*(1-e*e)))*e*np.sin(f); v2 = MU*(2/R-1/a_osc); return vr*u+np.sqrt(max(v2-vr*vr, 1))*t
    def back(el):
        a = size(el[2], el[3], el[4]); i, O, w = np.radians(el[4:7]); dO, dw = rates(a, el[3], i); d = CR-el[0]-el[1]; return a, el[3], i, O+dO*d, w+dw*d
    p = back(T[party][2]); q = back(x); dv = vel(osc(rv[party, :3], rv[party, 3:])[0]+q[0]-p[0], *q[1:])-vel(osc(rv[party, :3], rv[party, 3:])[0], *p[1:]); return dv
rec, pcs, dvs = [], [], []; t2 = lambda jd: (jd-CR)
ids = IDS[PARTY < 2]; end = 2461401.5
for i in ids:
    r = ROWS[ROWS[:, 0] == i]; r = r[np.argsort(r[:, 2]+r[:, 3])]; r = r[r[:, 2]+r[:, 3] > CR+5]; party = int(PARTY[IDS == i][0]); d = float(DECAY[IDS == i][0])
    if not len(r): continue
    # drop wild rows, thin to one a month at most
    a = size(r[:, 4], r[:, 5], r[:, 6]); keep = [0]
    for k in range(1, len(r)):
        if r[k, 2]-r[keep[-1], 2] >= 45 or k == len(r)-1: keep.append(k)
    first = r[0]; dv = np.zeros(3); w = (i in (24946, 22675))
    if first[2]+first[3] < CR+500: dv = kick(first[2:], party)
    dvs.append((party, np.linalg.norm(dv)*1000, first[2]-CR))
    j = fx.get(int(i)); s = len(rec)
    for k in keep:
        x = r[k]; rec.append([t2(x[2]+x[3]), a[k], x[5], x[6], x[7], x[8], x[9]])
    P0 = [int(i), party, s, len(keep), t2(d) if np.isfinite(d) else -1, 1 if first[2]+first[3] < CR+500 else 0]
    M = [Fz['a'][j], Fz['e'][j], Fz['i'][j], Fz['B'][j], Fz['start'][j]] if j is not None else [0]*5
    pcs.append(P0+[float(v) for v in dv]+[float(m) for m in M[:4]]+[t2(M[4]) if j is not None else -1])
rec = np.array(rec); pcs = np.array(pcs); print(len(pcs), 'pieces', len(rec), 'records')
D3 = np.array(dvs); 
for p in (0, 1):
    for lo, hi in ((0, 100), (100, 500)): m = (D3[:, 0] == p) & (D3[:, 2] >= lo) & (D3[:, 2] < hi); print('kick', p, lo, m.sum(), np.quantile(D3[m, 1], [.1, .5, .9]).round(0))
q = np.zeros(len(rec), [('t', '<f8'), ('a', '<f4'), ('e', '<f4'), ('i', '<f4'), ('O', '<f4'), ('w', '<f4'), ('M', '<f4')])
for k, n in enumerate(q.dtype.names): q[n] = rec[:, k]
b64 = lambda b: base64.b64encode(b).decode()
Z = np.load('build/now.npz'); el = Z['el']; U = np.zeros(len(el), [('id', '<u4'), ('ed', '<u4'), ('n', '<u4'), ('e', '<u4'), ('i', '<u4'), ('O', '<u4'), ('w', '<u4'), ('M', '<u4'), ('b', '<f4')])
d0 = 2461000.5; U['id'] = Z['ids']; day = el[:, 0]-d0+el[:, 1]; base = min(0, np.floor(day.min())); U['ed'] = np.round((day-base)*2e6)   # 0.04 s steps
print('oldest', day.min(), 'max', day.max()-base); assert (day-base).max()*2e6 < 2**32
U['n'] = np.round(el[:, 2]*1e8); U['e'] = np.round(el[:, 3]*1e8)
for n, k in (('i', 4), ('O', 5), ('w', 6), ('M', 7)): U[n] = np.round(el[:, k]*1e6)
U['b'] = el[:, 8]
# what each thing is: 0 working, 1 rocket body, 2 fragment, 3 wreck of 2009, 4 unknown or dead
nm = [str(x) for x in Z['names']]; W = set(int(i) for i in ids); kind = np.array([3 if int(i) in W else 0 if a else 1 if 'R/B' in n else 2 if 'DEB' in n else 4 for i, a, n in zip(Z['ids'], Z['active'], nm)], np.uint8)
print('kinds', np.bincount(kind))
f0, k0 = sun_forecast('data/raw/solar/predict_20110105.txt', jd_of(dt.datetime(2011, 2, 1))[0]); f1f, k1f, last = sun_real()
R = json.load(open('final.json'))
ordr = [int(p[0]) for p in pcs if p[-1] >= 0]; dv_ = {n: b64((Fz[k]-CR)[[fx[i] for i in ordr]].astype('<f4').tobytes()) for n, k in (('noaa', 'forecast'), ('real', 'real_sun'))}
J = dict(outlook=json.load(open('outlook.json')), days=dv_, cr=CR, rc=rc.tolist(), rv=rv.tolist(), n=len(pcs), rec=b64(q.tobytes()), pcs=b64(pcs.astype('<f8').tobytes()), cols=pcs.shape[1], jd0=JD0, sun=dict(noaa=np.round(f0, 1).tolist(), real=np.round(f1f, 1).tolist(), kn=np.round(k0, 2).tolist(), kr=np.round(k1f, 2).tolist(), avg=float(np.mean([float(r['F10.7_ADJ']) for r in csv.DictReader(open('data/raw/now/sw.csv')) if r['F10.7_DATA_TYPE'] in ('OBS', 'INT') and r['DATE'] < '2011' and r['F10.7_ADJ']])), seen=int(last)), final=R, crash=[x[2] for x in T])
open('web/wreck.js', 'w').write('window.WRECK='+json.dumps(J, separators=(',', ':')))
N = dict(base=d0+base, n=len(U), el=b64(U.tobytes()), kind=b64(kind.tobytes()), names=b64(gzip.compress('\n'.join(nm).encode(), 9)), at='2026-12-27T01:32Z')
open('web/now.js', 'w').write('window.NOW='+json.dumps(N, separators=(',', ':'))); open('web/engine.js', 'w').write('window.ENGINE="'+b64(open('build/orbit.wasm', 'rb').read())+'"')
