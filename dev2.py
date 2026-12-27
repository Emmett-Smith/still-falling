"""Two knobs, set on the practice wreck: how strongly air answers the Sun, and a correction for the unusually thin air of 2008-10."""
from falling import *
cut = jd_of(dt.datetime(2009, 2, 1))[0]; end = 2461401.5; f, k = sun_seen(); D_ = dict(zip(IDS, DECAY))
def score(F, T, sc, show=False):
    X = [x for x in F if x[1]]; d = np.array([D_[i] for i, _ in X]); p = np.array([a[0] for a in pool(lambda x: run(x[1][0], x[1][5], x[1][6], x[1][1]*sc, x[1][4], T, [], 60*365.), X)]); st = np.array([x[1][4] for x in X])
    p = np.where(p < 0, np.inf, p+st); dn = np.isfinite(d); fc = p < end; ys, yp = (np.minimum(d, end)-cut)/365.25, (np.minimum(p, end+5*365)-cut)/365.25; ys[~dn] = np.inf
    m = dn & (d > cut+180); r = np.log(np.maximum(yp[m], .2)/ys[m])
    # over- and under-calls both count: pieces wrongly down are scored against the end date
    w = fc & ~dn; r2 = np.log(np.maximum(yp[w], .2)/((end-cut)/365.25)); allr = np.abs(np.r_[r, r2])
    return allr.mean(), (dn == fc).mean(), np.median(r), np.median(np.abs((p-d)[m]))/365.25, [(Y, int((ys < Y).sum()), int((yp < Y).sum())) for Y in (2, 4, 6, 8, 10, 14, 17.8)]
if __name__ == '__main__':
    for resp in (.8, .9, 1., 1.1, 1.2):
        T = heat(f, k, resp); F, _ = fits([2], cut, T)
        for sc in (1., 1.15, 1.3, 1.5):
            s = score(F, T, sc); print(resp, sc, 'log err %.3f right %.3f bias %+.2f miss %.2f y' % s[:4], s[4])
