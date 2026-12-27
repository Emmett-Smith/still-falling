import numpy as np, ctypes as C
D = C.CDLL('build/decay.dylib'); D.air.restype = C.c_double; D.air.argtypes = [C.c_double]*2; D.column.argtypes = [C.c_double, np.ctypeslib.ndpointer(np.float64)]
D.air_init(); c = np.zeros(500); D.column(1000., c)
print('1000 K column', {z: '%.2e' % c[(z-90)//5] for z in (100, 120, 150, 200, 300, 400, 600, 800, 1000)})
import pymsis
la = np.degrees(np.arcsin(np.sin(np.radians(80))*np.sin((np.arange(12)+.5)*np.pi/6))); lo = np.arange(12)*30.-180
for F in (70, 100, 140, 200):
    ts = np.array(['2010-01-15', '2010-04-15', '2010-07-15', '2010-10-15'], 'datetime64[s]'); al = np.array([200, 400, 600, 700, 800, 900.])
    o = pymsis.calculate(ts, lo, la, al, [F]*4, [F]*4, [[8]*7]*4, version=0)[..., 0].mean((0, 1, 2))
    print(F, 'mine/NRLMSISE-00', [round(D.air(z, 379+3.24*F+28*2)/v, 2) for z, v in zip(al, o)])
