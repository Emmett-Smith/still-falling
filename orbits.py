"""Python side of the orbit model: reading element files and calling src/sgp4.c."""
import ctypes as C, numpy as np, datetime as dt
L = C.CDLL('build/orbit.dylib'); P = np.ctypeslib.ndpointer
L.sats_load.argtypes = [C.c_void_p, P(np.float64), C.c_int]
L.sats_at.argtypes = [C.c_void_p, C.c_int, C.c_double, C.c_double, P(np.float64), P(np.int32)]
SZ = L.sat_size()
class Sats:
    def __init__(s, el):
        s.el = np.ascontiguousarray(el, float); s.n = len(el); s.buf = C.create_string_buffer(SZ*s.n); L.sats_load(s.buf, s.el, s.n)
    def at(s, jd, jf=0.0):
        rv = np.zeros((s.n, 6)); err = np.zeros(s.n, np.int32); L.sats_at(s.buf, s.n, jd, jf, rv, err); return rv, err
def jd_of(d):  # datetime -> (jd at midnight, fraction)
    m = dt.datetime(d.year, d.month, d.day); return m.toordinal()+1721424.5, (d-m).total_seconds()/86400
def _exp(x):
    x = x.strip()
    return float(x[:-2]+'e'+x[-2:])*1e-5 if x and x.strip('0+- ') else 0.0
def read_tle(text):
    """-> list of (catalog number, name, 9 elements)"""
    out = []; L_ = [l.rstrip() for l in text.replace('\r', '\n').split('\n') if l.strip()]
    for k, l in enumerate(L_[:-1]):
        b = L_[k+1]
        if not (l.startswith('1 ') and b.startswith('2 ') and len(l) >= 61 and len(b) >= 63 and l[2:7] == b[2:7]): continue
        try:
            yy = int(l[18:20]); y = yy+(1900 if yy > 56 else 2000); doy = l[20:32]
            jd = dt.date(y, 1, 1).toordinal()+1721424.5+int(doy[:3])-1; jf = float('0'+doy[3:].strip())
            el = [jd, jf, float(b[52:63]), float('.'+b[26:33].strip().replace(' ', '0')), float(b[8:16]), float(b[17:25]), float(b[34:42]), float(b[43:51]), _exp(l[53:61])]
            out.append((int(l[2:7]), L_[k-1].strip() if k and not L_[k-1].startswith(('1 ', '2 ')) else '', el))
        except ValueError: pass
    return out
def read_csv(path):
    import csv; out = []
    for r in csv.DictReader(open(path)):
        jd, jf = jd_of(dt.datetime.fromisoformat(r['EPOCH']))
        out.append((int(r['NORAD_CAT_ID']), r['OBJECT_NAME'], [jd, jf]+[float(r[k]) for k in ('MEAN_MOTION', 'ECCENTRICITY', 'INCLINATION', 'RA_OF_ASC_NODE', 'ARG_OF_PERICENTER', 'MEAN_ANOMALY', 'BSTAR')]))
    return out
