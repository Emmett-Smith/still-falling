"""What falls next. First checks the recipe on 2022-2026, then forecasts from today."""
import json, sys
import falling
from falling import *
f, k, _ = sun_real(); T = heat(f, k); D_ = dict(zip(IDS, DECAY)); R0 = falling.ROWS
def go(party, lo, cut, sc):
    falling.ROWS = R0[R0[:, 1] > lo]; F, n = fits(party, cut, T, 5.); X = [x for x in F if x[1]]; L_ = falling.ROWS[falling.ROWS[:, 1] < cut]; last = {int(r[0]): size(r[4], r[5], r[6]) for r in L_[np.argsort(L_[:, 2]+L_[:, 3])]}
    p = np.array([a[0] for a in pool(lambda x: run(last[x[0]], x[1][5], x[1][6], x[1][1]*sc, x[1][4], T, [], 40*365.), X)]); st = np.array([x[1][4] for x in X]); return np.array([x[0] for x in X]), np.where(p < 0, np.inf, p+st), [x[1] for x in X]
end = 2461401.5; j = lambda y, m, d: jd_of(dt.datetime(y, m, d))[0]
if len(sys.argv) > 1:
    for party, name in (([2], 'practice wreck'), ([0, 1], 'this wreck')):
        for sc in (1., 1.1, 1.2, 1.3):
            i, p, X = go(party, j(2017, 1, 1), j(2022, 1, 8), sc); r = np.array([D_[x] for x in i]); dn = np.isfinite(r); fc = p < end; m = np.abs(np.minimum(p, end+3650)-r)[dn]/365.25
            print(name, sc, len(i), 'fell', dn.sum(), 'said', fc.sum(), 'right %.3f' % (fc == dn).mean(), 'middle miss %.2f y' % np.median(m), 'bias %+.2f' % np.median((np.minimum(p, end+3650)-r)[dn]/365.25))
else:
    i, p, X = go([0, 1], j(2019, 1, 1), end+1, float(json.load(open('outlook_scale.json')))); up = ~np.isfinite([D_[x] for x in i]) & np.array([x[4] > end-5 for x in X]); last_ = {int(r[0]): size(r[4], r[5], r[6]) for r in R0[np.argsort(R0[:, 2]+R0[:, 3])]}; i, p, X = i[up], p[up], [x for x, u in zip(X, up) if u]; o = np.argsort(p); P = dict(zip(IDS, PARTY))
    print(len(i), 'still up'); 
    out = [dict(id=int(i[q]), party=int(P[i[q]]), day=(dt.datetime(2000, 1, 1)+dt.timedelta(days=float(p[q]-JD0))).strftime('%Y-%m-%d'), km=round(last_[int(i[q])]-6371)) for q in o[:12]]
    n = {y: int((p < j(y+1, 1, 1)).sum()) for y in (2026, 2027, 2028, 2030, 2035)}
    for x in out: print(x)
    print(n); json.dump(dict(made='2026-12-26', up=len(i), next=out, by=n), open('outlook.json', 'w'), indent=1)
