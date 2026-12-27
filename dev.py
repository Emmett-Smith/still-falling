"""Practice on a different wreck: China's 2007 missile test."""
from falling import *; import time
t0 = time.time(); cut = jd_of(dt.datetime(2009, 2, 1))[0]; end = 2461401.5
f, k = sun_seen(); Tc = heat(f, k); F, n = fits([2], cut, Tc); good = [x for x in F if x[1]]; print(n, 'pieces,', len(good), 'fitted', round(time.time()-t0, 1), 's')
B = np.array([x[1][1] for x in good]); er = np.array([x[1][2] for x in good]); print('drag quantiles', np.quantile(B, [.05, .25, .5, .75, .95]).round(3), 'err', np.quantile(er, [.1, .5, .9]).round(2), 'scatter km', np.median([x[1][3] for x in good]).round(3))
dec = np.array([DECAY[IDS == i][0] for i, _ in good])
for resp in (.6, .8, 1., 1.2):
    T2 = heat(f, k, resp) + (1-resp)*3.24*70*0; G, _ = (F, 0) if resp == 1 else fits([2], cut, T2); q = {i: x for i, x in G if x}
    use = [j for j, (i, _) in enumerate(good) if i in q]; X = [q[good[j][0]] for j in use]; d = dec[use]
    p = np.array(pool(lambda x: run(x[0], x[5], x[6], x[1], x[4], T2, [], 60*365.)[0]+x[4], X)); p[p < X[0][4]] = np.inf
    down = np.isfinite(d); fc = p < end
    y = (p-d)/365.25; ys = (d-cut)/365.25; yp = (p-cut)/365.25; m = down
    print(resp, 'really down', down.sum(), 'forecast down', fc.sum(), 'right call %.3f' % (down == fc).mean(), 'median ratio forecast/real %.2f' % np.median(yp[m]/ys[m]), 'median abs miss %.2f y' % np.median(np.abs(y[m])), 'by year real/fc', [(int(Y), int((ys < Y).sum()), int((yp < Y).sum())) for Y in (2, 4, 6, 8, 10, 14, 17.8)])
