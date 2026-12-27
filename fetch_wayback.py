"""Dated copies of CelesTrak's debris files from the Internet Archive.
usage: fetch_wayback.py <cdx file> <name> <max per year>"""
import sys, os, time, urllib.request
cdx, name, per = sys.argv[1], sys.argv[2], int(sys.argv[3])
rows = [l.split() for l in open(cdx) if l.strip()]
years = {}
for r in rows: years.setdefault(r[0][:4], []).append(r[0])
pick = []
for y, ts in sorted(years.items()):
    k = per if int(y) > 2011 else 99
    pick += ts if len(ts) <= k else [ts[round(i*(len(ts)-1)/(k-1))] for i in range(k)]
os.makedirs(f'data/raw/wb/{name}', exist_ok=True)
for t in pick:
    out = f'data/raw/wb/{name}/{t}.txt'
    if os.path.exists(out): continue
    for k in range(5):
        try:
            b = urllib.request.urlopen(f'https://web.archive.org/web/{t}id_/http://celestrak.com/NORAD/elements/{name}.txt', timeout=60).read()
            if b[:2] == b'\x1f\x8b':
                import gzip; b = gzip.decompress(b)
            open(out, 'wb').write(b); print(name, t, len(b), flush=True); break
        except Exception as e:
            print(name, t, e, flush=True); time.sleep(5*(k+1))
    time.sleep(1)
