"""The scored run. See PROTOCOL.md."""
import json
from falling import *
cut = jd_of(dt.datetime(2011, 2, 1))[0]; end = jd_of(dt.datetime(2026, 12, 26))[0]; RESP, SC = 1.0, 1.1
f0, k0 = sun_forecast('data/raw/solar/predict_20110105.txt', cut); Tf = heat(f0, k0, RESP); f1, k1, _ = sun_real(); Tr = heat(f1, k1, RESP)
fa = [float(r['F10.7_ADJ']) for r in csv.DictReader(open('data/raw/now/sw.csv')) if r['F10.7_DATA_TYPE'] in ('OBS', 'INT') and r['DATE'] < '2011' and r['F10.7_ADJ']]
f2 = f0.copy(); c = int((cut-JD0)/30.4375); f2[c:] = np.mean(fa); Ta = heat(f2, k0, RESP)
D_ = dict(zip(IDS, DECAY)); Pt = dict(zip(IDS, PARTY)); F, known = fits([0, 1], cut, Tf); X = [x for x in F if x[1]]; pid = np.array([x[0] for x in X]); real = np.array([D_[i] for i in pid]); par = np.array([Pt[i] for i in pid])
st = np.array([x[1][4] for x in X]); B = np.array([x[1][1] for x in X]); med = np.array([np.median(B[par == p]) for p in (0, 1)])[par]
def go(T, b): r = np.array(pool(lambda j: run(X[j][1][0], X[j][1][5], X[j][1][6], b[j], st[j], T, [], 80*365.)[0], range(len(X)))); return np.where(r < 0, np.inf, r+st)
def line():
    out = []
    for x in X:
        r = ROWS[(ROWS[:, 0] == x[0]) & (ROWS[:, 1] < cut)]; t = r[:, 2]+r[:, 3]; a = size(r[:, 4], r[:, 5], r[:, 6]); s, c0 = np.polyfit(t-t[0], a, 1); out.append(t[0]+(6378+180-c0)/s if s < 0 else np.inf)
    return np.array(out)
P_ = {'forecast': go(Tf, B*SC), 'real sun': go(Tr, B*SC), 'average sun': go(Ta, B*SC), 'same drag': go(Tf, med*SC), 'straight line': line()}
yr = lambda jd: 2011+(jd-cut)/365.25*(1)+31/365.25; down = np.isfinite(real); res = {'known': known, 'scored': len(X), 'fell': int(down.sum())}
years = list(range(2011, 2027)); ends = [jd_of(dt.datetime(y+1, 1, 1))[0] if y < 2026 else end for y in years]; res['years'] = years; res['real by year'] = [int((real < e).sum()) for e in ends]
for n, p in P_.items():
    fc = p < end; miss = np.abs(np.minimum(p, end+20*365)-real)[down]/365.25
    res[n] = dict(right=float((fc == down).mean()), right_by_wreck=[float((fc == down)[par == q].mean()) for q in (0, 1)], said_down=int(fc.sum()), wrong_down=int((fc & ~down).sum()), wrong_up=int((~fc & down).sum()), miss=float(np.median(miss)), within1=float((miss < 1).mean()), by_year=[int((p < e).sum()) for e in ends])
    print('%-14s right %.3f  said down %4d (wrong %d, missed %d)  middle miss %.2f y  within a year %.2f' % (n, res[n]['right'], fc.sum(), res[n]['wrong_down'], res[n]['wrong_up'], res[n]['miss'], res[n]['within1']), res[n]['by_year'])
print('real', res['fell'], 'of', len(X), res['real by year'], 'known', known, [int((par == q).sum()) for q in (0, 1)])
rng = np.random.default_rng(1); a, b = ((P_['forecast'] < end) == down), ((P_['average sun'] < end) == down)
json.dump(res, open('final.json', 'w'), indent=1); np.savez('build/final.npz', id=pid, real=real, party=par, B=B, start=st, a=[x[1][0] for x in X], e=[x[1][5] for x in X], i=[x[1][6] for x in X], err=[x[1][2] for x in X], **{n.replace(' ', '_'): p for n, p in P_.items()})
