"""Practice again on the 2007 wreck, but looking at it over the same months as the real test (Apr 2009 to Jan 2011)."""
import sys
from dev2 import *
import falling
cut = jd_of(dt.datetime(2011, 2, 1))[0]; import dev2; dev2.cut = cut
falling.ROWS = falling.ROWS[falling.ROWS[:, 1] > jd_of(dt.datetime(2009, 4, 1))[0]]
for resp in map(float, sys.argv[1].split(',')):
    T = heat(f, k, resp); F, n = fits([2], cut, T); print(n, sum(x[1] is not None for x in F))
    for sc in map(float, sys.argv[2].split(',')):
        s = score(F, T, sc); print(resp, sc, 'log err %.3f right %.3f bias %+.2f miss %.2f y' % s[:4], s[4])
