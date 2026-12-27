"""Every close pass in a week, against CelesTrak's published list."""
import ctypes as C, numpy as np, csv, sys, time, datetime as dt
from concurrent.futures import ThreadPoolExecutor
from orbits import jd_of
L = C.CDLL('build/screen.dylib'); PD = np.ctypeslib.ndpointer(np.float64)
L.sats_load.argtypes = [C.c_void_p, PD, C.c_int]; PT = np.dtype([('a', 'i4'), ('b', 'i4'), ('t', 'f8'), ('km', 'f8'), ('kms', 'f8')])
L.screen.argtypes = [C.c_void_p, C.c_int, C.c_char_p]+[C.c_double]*5+[C.c_void_p, C.c_int]
def screen(el, prim, jd, jf, s0, s1, lim=5., th=4, piece=3600.):
    prim = np.asarray(prim, np.uint8).tobytes(); el = np.ascontiguousarray(el)
    def one(lohi):
        buf = C.create_string_buffer(L.sat_size()*len(el)); L.sats_load(buf, el, len(el)); out = np.zeros(200000, PT)
        n = L.screen(buf, len(el), prim, jd, jf, lohi[0], lohi[1], lim, out.ctypes.data, len(out)); assert n <= len(out); return out[:n].copy()
    k = np.linspace(s0, s1, max(1, round((s1-s0)/piece))+1)
    with ThreadPoolExecutor(th) as p: return np.concatenate(list(p.map(one, zip(k[:-1], k[1:]))))
if __name__ == '__main__':
    d0, days = float(sys.argv[1]), float(sys.argv[2]); Z = np.load('build/now.npz'); el, ids, act = Z['el'], Z['ids'], Z['active']; jd, jf = jd_of(dt.datetime(2026, 12, 26, 13)); jf += d0
    t = time.time(); R = screen(el, act, jd, jf, 0, days*86400); print(len(R), 'passes under 5 km in', days, 'days;', round(time.time()-t, 1), 's')
    np.save(f'build/passes_{sys.argv[1]}.npy', R)
