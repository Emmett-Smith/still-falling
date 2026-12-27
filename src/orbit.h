#pragma once
#include <math.h>
/* One tracked object. Angles in radians, times in minutes, lengths in Earth radii unless said. */
typedef struct {
  double jd, jf;                       /* epoch: whole and part Julian day */
  double n0, e0, i0, node0, argp0, m0, bstar;
  int id, deep, simple, irez, err;
  /* near-Earth */
  double n, a, con41, x1mth2, x7thm1, cc1, cc4, cc5, d2, d3, d4, eta, argpdot, mdot, nodedot,
      omgcof, xmcof, nodecf, t2cof, t3cof, t4cof, t5cof, delmo, sinmo, xlcof, aycof;
  /* Moon, Sun and resonance */
  double gst, e3, ee2, se2, se3, sgh2, sgh3, sgh4, sh2, sh3, si2, si3, sl2, sl3, sl4, xgh2, xgh3, xgh4,
      xh2, xh3, xi2, xi3, xl2, xl3, xl4, zmol, zmos, dedt, didt, dmdt, dnodt, domdt, del1, del2, del3,
      d2201, d2211, d3210, d3222, d4410, d4422, d5220, d5232, d5421, d5433, xfact, xlamo, xli, xni, atime;
} Sat;
void sat_init(Sat *s);                          /* fill the fields above from the elements */
int sat_at(Sat *s, double tmin, double *rv);    /* km and km/s, true-equator mean-equinox; 0 if fine */
double sidereal(double jd);
