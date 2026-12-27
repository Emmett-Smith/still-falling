/* The standard orbit model (SGP4 with its deep-space part), written from the published equations:
   Hoots and Roehrich, Spacetrack Report 3 (1980), with the corrections in
   Vallado, Crawford, Hujsak and Kelso, Revisiting Spacetrack Report 3 (2006). WGS-72 constants. */
#include "orbit.h"
#define PI 3.14159265358979323846
#define TAU (2 * PI)
#define RE 6378.135
#define J2 0.001082616
#define J3 (-0.00000253881)
#define J4 (-0.00000165597)
#define J32 (J3 / J2)
#define XKE 0.07436691613317342 /* 60 / sqrt(RE^3 / 398600.8) */
#define ROT 4.37526908801129966e-3
#define ZNS 1.19459e-5
#define ZES 0.01675
#define ZNL 1.5835218e-4
#define ZEL 0.05490
static double wrap(double x) { return fmod(x, TAU); }
static double cube(double x) { return x * x * x; }

double sidereal(double jd) {
  double u = (jd - 2451545.0) / 36525.0;
  double s = -6.2e-6 * u * u * u + 0.093104 * u * u + (876600.0 * 3600 + 8640184.812866) * u + 67310.54841;
  s = fmod(s * PI / 180 / 240, TAU);
  return s < 0 ? s + TAU : s;
}

typedef struct { double s1, s2, s3, s4, s5, s6, s7, z1, z2, z3, z11, z12, z13, z21, z22, z23, z31, z32, z33; } Body;

/* pull of one outside body (Sun or Moon) averaged over the orbit */
static Body body(const Sat *s, double cg, double sg, double ci, double si, double ch, double sh, double cc) {
  Body b;
  double so = sin(s->argp0), co = cos(s->argp0), sinI = sin(s->i0), cosI = cos(s->i0), e = s->e0, e2 = e * e, b2 = 1 - e2;
  double a1 = cg * ch + sg * ci * sh, a3 = -sg * ch + cg * ci * sh, a7 = -cg * sh + sg * ci * ch, a8 = sg * si;
  double a9 = sg * sh + cg * ci * ch, a10 = cg * si;
  double a2 = cosI * a7 + sinI * a8, a4 = cosI * a9 + sinI * a10, a5 = -sinI * a7 + cosI * a8, a6 = -sinI * a9 + cosI * a10;
  double x1 = a1 * co + a2 * so, x2 = a3 * co + a4 * so, x3 = -a1 * so + a2 * co, x4 = -a3 * so + a4 * co;
  double x5 = a5 * so, x6 = a6 * so, x7 = a5 * co, x8 = a6 * co;
  b.z31 = 12 * x1 * x1 - 3 * x3 * x3; b.z32 = 24 * x1 * x2 - 6 * x3 * x4; b.z33 = 12 * x2 * x2 - 3 * x4 * x4;
  b.z1 = 3 * (a1 * a1 + a2 * a2) + b.z31 * e2; b.z2 = 6 * (a1 * a3 + a2 * a4) + b.z32 * e2; b.z3 = 3 * (a3 * a3 + a4 * a4) + b.z33 * e2;
  b.z11 = -6 * a1 * a5 + e2 * (-24 * x1 * x7 - 6 * x3 * x5);
  b.z12 = -6 * (a1 * a6 + a3 * a5) + e2 * (-24 * (x2 * x7 + x1 * x8) - 6 * (x3 * x6 + x4 * x5));
  b.z13 = -6 * a3 * a6 + e2 * (-24 * x2 * x8 - 6 * x4 * x6);
  b.z21 = 6 * a2 * a5 + e2 * (24 * x1 * x5 - 6 * x3 * x7);
  b.z22 = 6 * (a4 * a5 + a2 * a6) + e2 * (24 * (x2 * x5 + x1 * x6) - 6 * (x4 * x7 + x3 * x8));
  b.z23 = 6 * a4 * a6 + e2 * (24 * x2 * x6 - 6 * x4 * x8);
  b.z1 = 2 * b.z1 + b2 * b.z31; b.z2 = 2 * b.z2 + b2 * b.z32; b.z3 = 2 * b.z3 + b2 * b.z33;
  b.s3 = cc / s->n; b.s2 = -0.5 * b.s3 / sqrt(b2); b.s4 = b.s3 * sqrt(b2); b.s1 = -15 * e * b.s4;
  b.s5 = x1 * x3 + x2 * x4; b.s6 = x2 * x3 + x1 * x4; b.s7 = x2 * x4 - x1 * x3;
  return b;
}

static void deep_init(Sat *s) {
  double day = (s->jd - 2433281.5) + s->jf + 18261.5, e2 = s->e0 * s->e0, sinI = sin(s->i0), cosI = cos(s->i0);
  double cn = cos(s->node0), sn = sin(s->node0);
  double moon = wrap(4.5236020 - 9.2422029e-4 * day), st = sin(moon), ct = cos(moon);
  double cil = 0.91375164 - 0.03568096 * ct, sil = sqrt(1 - cil * cil), shl = 0.089683511 * st / sil, chl = sqrt(1 - shl * shl);
  double gam = 5.8351514 + 0.0019443680 * day;
  double w = gam + atan2(0.39785416 * st / sil, chl * ct + 0.91744867 * shl * st) - moon;
  Body S = body(s, 0.1945905, -0.98088458, 0.91744867, 0.39785416, cn, sn, 2.9864797e-6);
  Body L = body(s, cos(w), sin(w), cil, sil, chl * cn + shl * sn, sn * chl - cn * shl, 4.7968065e-7);
  s->zmol = wrap(4.7199672 + 0.22997150 * day - gam);
  s->zmos = wrap(6.2565837 + 0.017201977 * day);
  s->se2 = 2 * S.s1 * S.s6; s->se3 = 2 * S.s1 * S.s7; s->si2 = 2 * S.s2 * S.z12; s->si3 = 2 * S.s2 * (S.z13 - S.z11);
  s->sl2 = -2 * S.s3 * S.z2; s->sl3 = -2 * S.s3 * (S.z3 - S.z1); s->sl4 = -2 * S.s3 * (-21 - 9 * e2) * ZES;
  s->sgh2 = 2 * S.s4 * S.z32; s->sgh3 = 2 * S.s4 * (S.z33 - S.z31); s->sgh4 = -18 * S.s4 * ZES;
  s->sh2 = -2 * S.s2 * S.z22; s->sh3 = -2 * S.s2 * (S.z23 - S.z21);
  s->ee2 = 2 * L.s1 * L.s6; s->e3 = 2 * L.s1 * L.s7; s->xi2 = 2 * L.s2 * L.z12; s->xi3 = 2 * L.s2 * (L.z13 - L.z11);
  s->xl2 = -2 * L.s3 * L.z2; s->xl3 = -2 * L.s3 * (L.z3 - L.z1); s->xl4 = -2 * L.s3 * (-21 - 9 * e2) * ZEL;
  s->xgh2 = 2 * L.s4 * L.z32; s->xgh3 = 2 * L.s4 * (L.z33 - L.z31); s->xgh4 = -18 * L.s4 * ZEL;
  s->xh2 = -2 * L.s2 * L.z22; s->xh3 = -2 * L.s2 * (L.z23 - L.z21);

  int flat = s->i0 < 5.2359877e-2 || s->i0 > PI - 5.2359877e-2;
  double shs = flat ? 0 : -ZNS * S.s2 * (S.z21 + S.z23), shl2 = flat ? 0 : -ZNL * L.s2 * (L.z21 + L.z23);
  if (sinI != 0) shs /= sinI;
  s->dedt = S.s1 * ZNS * S.s5 + L.s1 * ZNL * L.s5;
  s->didt = S.s2 * ZNS * (S.z11 + S.z13) + L.s2 * ZNL * (L.z11 + L.z13);
  s->dmdt = -ZNS * S.s3 * (S.z1 + S.z3 - 14 - 6 * e2) - ZNL * L.s3 * (L.z1 + L.z3 - 14 - 6 * e2);
  s->domdt = S.s4 * ZNS * (S.z31 + S.z33 - 6) - cosI * shs + L.s4 * ZNL * (L.z31 + L.z33 - 6);
  s->dnodt = shs;
  if (sinI != 0) { s->domdt -= cosI / sinI * shl2; s->dnodt += shl2 / sinI; }

  s->irez = 0;
  if (s->n > 0.0034906585 && s->n < 0.0052359877) s->irez = 1;                      /* once a day */
  if (s->n >= 8.26e-3 && s->n <= 9.24e-3 && s->e0 >= 0.5) s->irez = 2;              /* twice a day, stretched */
  if (!s->irez) return;
  double av = pow(s->n / XKE, 2.0 / 3), c2 = cosI * cosI, th = s->gst, n2a = 3 * s->n * s->n * av * av;
  if (s->irez == 2) {
    double e = s->e0, e3 = e * e2, si2 = sinI * sinI, g201 = -0.306 - (e - 0.64) * 0.440, g211, g310, g322, g410, g422, g520, g533, g521, g532;
#define P(a, b, c, d) ((a) + (b) * e + (c) * e2 + (d) * e3)
    if (e <= 0.65) {
      g211 = P(3.616, -13.2470, 16.2900, 0); g310 = P(-19.302, 117.3900, -228.4190, 156.5910);
      g322 = P(-18.9068, 109.7927, -214.6334, 146.5816); g410 = P(-41.122, 242.6940, -471.0940, 313.9530);
      g422 = P(-146.407, 841.8800, -1629.014, 1083.4350); g520 = P(-532.114, 3017.977, -5740.032, 3708.2760);
    } else {
      g211 = P(-72.099, 331.819, -508.738, 266.724); g310 = P(-346.844, 1582.851, -2415.925, 1246.113);
      g322 = P(-342.585, 1554.908, -2366.899, 1215.972); g410 = P(-1052.797, 4758.686, -7193.992, 3651.957);
      g422 = P(-3581.690, 16178.110, -24462.770, 12422.520);
      g520 = e > 0.715 ? P(-5149.66, 29936.92, -54087.36, 31324.56) : P(1464.74, -4664.75, 3763.64, 0);
    }
    if (e < 0.7) {
      g533 = P(-919.22770, 4988.6100, -9064.7700, 5542.21); g521 = P(-822.71072, 4568.6173, -8491.4146, 5337.524);
      g532 = P(-853.66600, 4690.2500, -8624.7700, 5341.4);
    } else {
      g533 = P(-37995.780, 161616.52, -229838.20, 109377.94); g521 = P(-51752.104, 218913.95, -309468.16, 146349.42);
      g532 = P(-40023.880, 170470.89, -242699.48, 115605.82);
    }
    double f220 = 0.75 * (1 + 2 * cosI + c2), f221 = 1.5 * si2, f321 = 1.875 * sinI * (1 - 2 * cosI - 3 * c2),
           f322 = -1.875 * sinI * (1 + 2 * cosI - 3 * c2), f441 = 35 * si2 * f220, f442 = 39.3750 * si2 * si2,
           f522 = 9.84375 * sinI * (si2 * (1 - 2 * cosI - 5 * c2) + 0.33333333 * (-2 + 4 * cosI + 6 * c2)),
           f523 = sinI * (4.92187512 * si2 * (-2 - 4 * cosI + 10 * c2) + 6.56250012 * (1 + 2 * cosI - 3 * c2)),
           f542 = 29.53125 * sinI * (2 - 8 * cosI + c2 * (-12 + 8 * cosI + 10 * c2)),
           f543 = 29.53125 * sinI * (-2 - 8 * cosI + c2 * (12 + 8 * cosI - 10 * c2));
    double t = n2a * 1.7891679e-6; s->d2201 = t * f220 * g201; s->d2211 = t * f221 * g211;
    n2a *= av; t = n2a * 3.7393792e-7; s->d3210 = t * f321 * g310; s->d3222 = t * f322 * g322;
    n2a *= av; t = 2 * n2a * 7.3636953e-9; s->d4410 = t * f441 * g410; s->d4422 = t * f442 * g422;
    n2a *= av; t = n2a * 1.1428639e-7; s->d5220 = t * f522 * g520; s->d5232 = t * f523 * g532;
    t = 2 * n2a * 2.1765803e-9; s->d5421 = t * f542 * g521; s->d5433 = t * f543 * g533;
    s->xlamo = wrap(s->m0 + 2 * s->node0 - 2 * th);
    s->xfact = s->mdot + s->dmdt + 2 * (s->nodedot + s->dnodt - ROT) - s->n;
  } else {
    double g200 = 1 + e2 * (-2.5 + 0.8125 * e2), g310 = 1 + 2 * e2, g300 = 1 + e2 * (-6 + 6.60937 * e2);
    double f220 = 0.75 * (1 + cosI) * (1 + cosI), f311 = 0.9375 * sinI * sinI * (1 + 3 * cosI) - 0.75 * (1 + cosI), f330 = 1.875 * cube(1 + cosI);
    s->del2 = 2 * n2a * f220 * g200 * 1.7891679e-6; s->del3 = 3 * n2a * f330 * g300 * 2.2123015e-7 * av;
    s->del1 = n2a * f311 * g310 * 2.1460748e-6 * av;
    s->xlamo = wrap(s->m0 + s->node0 + s->argp0 - th);
    s->xfact = s->mdot + s->argpdot + s->nodedot - ROT + s->dmdt + s->domdt + s->dnodt - s->n;
  }
  s->xli = s->xlamo; s->xni = s->n; s->atime = 0;
}

void sat_init(Sat *s) {
  s->err = 0;
  double e = s->e0, e2 = e * e, om = 1 - e2, rt = sqrt(om), c = cos(s->i0), c2 = c * c, c4 = c2 * c2, si = sin(s->i0);
  double ak = pow(XKE / s->n0, 2.0 / 3), d = 0.75 * J2 * (3 * c2 - 1) / (rt * om), del = d / (ak * ak);
  ak *= 1 - del * del - del * (1.0 / 3 + 134 * del * del / 81);
  s->n = s->n0 / (1 + d / (ak * ak));
  double a = s->a = pow(XKE / s->n, 2.0 / 3), po = a * om, rp = a * (1 - e), pinv = 1 / (po * po);
  s->con41 = 3 * c2 - 1; s->x1mth2 = 1 - c2; s->x7thm1 = 7 * c2 - 1;
  if (!(e >= 0 && e < 1)) { s->err = 1; return; }
  s->deep = TAU / s->n >= 225;
  s->simple = s->deep || rp < 220 / RE + 1;
  double sf = 78 / RE + 1, q = pow(42 / RE, 4), peri = (rp - 1) * RE;
  if (peri < 156) { sf = peri < 98 ? 20 : peri - 78; q = pow((120 - sf) / RE, 4); sf = sf / RE + 1; }
  double ts = 1 / (a - sf), eta = s->eta = a * e * ts, et2 = eta * eta, ee = e * eta, psi = fabs(1 - et2);
  double cf = q * ts * ts * ts * ts, cf1 = cf / pow(psi, 3.5), n = s->n;
  double cc2 = cf1 * n * (a * (1 + 1.5 * et2 + ee * (4 + et2)) + 0.375 * J2 * ts / psi * s->con41 * (8 + 3 * et2 * (8 + et2)));
  double c1 = s->cc1 = s->bstar * cc2, cc3 = e > 1e-4 ? -2 * cf * ts * J32 * n * si / e : 0;
  s->cc4 = 2 * n * cf1 * a * om * (eta * (2 + 0.5 * et2) + e * (0.5 + 2 * et2) -
      J2 * ts / (a * psi) * (-3 * s->con41 * (1 - 2 * ee + et2 * (1.5 - 0.5 * ee)) + 0.75 * s->x1mth2 * (2 * et2 - ee * (1 + et2)) * cos(2 * s->argp0)));
  s->cc5 = 2 * cf1 * a * om * (1 + 2.75 * (et2 + ee) + ee * et2);
  double t1 = 1.5 * J2 * pinv * n, t2 = 0.5 * t1 * J2 * pinv, t3 = -0.46875 * J4 * pinv * pinv * n;
  s->mdot = n + 0.5 * t1 * rt * s->con41 + 0.0625 * t2 * rt * (13 - 78 * c2 + 137 * c4);
  s->argpdot = -0.5 * t1 * (1 - 5 * c2) + 0.0625 * t2 * (7 - 114 * c2 + 395 * c4) + t3 * (3 - 36 * c2 + 49 * c4);
  s->nodedot = -t1 * c + (0.5 * t2 * (4 - 19 * c2) + 2 * t3 * (3 - 7 * c2)) * c;
  s->omgcof = s->bstar * cc3 * cos(s->argp0);
  s->xmcof = e > 1e-4 ? -2.0 / 3 * cf * s->bstar / ee : 0;
  s->nodecf = 3.5 * om * -t1 * c * c1; s->t2cof = 1.5 * c1;
  s->xlcof = -0.25 * J32 * si * (3 + 5 * c) / (fabs(c + 1) > 1.5e-12 ? 1 + c : 1.5e-12);
  s->aycof = -0.5 * J32 * si; s->delmo = cube(1 + eta * cos(s->m0)); s->sinmo = sin(s->m0);
  s->gst = sidereal(s->jd + s->jf);
  if (s->deep) deep_init(s);
  if (!s->simple) {
    double q2 = c1 * c1; s->d2 = 4 * a * ts * q2; double t = s->d2 * ts * c1 / 3;
    s->d3 = (17 * a + sf) * t; s->d4 = 0.5 * t * a * ts * (221 * a + 31 * sf) * c1;
    s->t3cof = s->d2 + 2 * q2; s->t4cof = 0.25 * (3 * s->d3 + c1 * (12 * s->d2 + 10 * q2));
    s->t5cof = 0.2 * (3 * s->d4 + 12 * c1 * s->d3 + 6 * s->d2 * s->d2 + 15 * q2 * (2 * s->d2 + q2));
  }
}

static void resonance(Sat *s, double t, double *nm, double *mm, double node, double argp) {
  double th = wrap(s->gst + t * ROT);
  if (s->atime == 0 || t * s->atime <= 0 || fabs(t) < fabs(s->atime)) { s->atime = 0; s->xni = s->n; s->xli = s->xlamo; }
  double h = t > 0 ? 720 : -720, nd, ld, ndd;
  for (;;) {
    double x = s->xli;
    if (s->irez == 1) {
      double p = x - 0.13130908, q = 2 * (x - 2.8843198), r = 3 * (x - 0.37448087);
      nd = s->del1 * sin(p) + s->del2 * sin(q) + s->del3 * sin(r); ld = s->xni + s->xfact;
      ndd = (s->del1 * cos(p) + 2 * s->del2 * cos(q) + 3 * s->del3 * cos(r)) * ld;
    } else {
      double o = s->argp0 + s->argpdot * s->atime, o2 = 2 * o, x2 = 2 * x;
      double amp[10] = {s->d2201, s->d2211, s->d3210, s->d3222, s->d5220, s->d5232, s->d4410, s->d4422, s->d5421, s->d5433};
      double ph[10] = {o2 + x - 5.7686396, x - 5.7686396, o + x - 0.95240898, -o + x - 0.95240898, o + x - 1.0508330, -o + x - 1.0508330,
                       o2 + x2 - 1.8014998, x2 - 1.8014998, o + x2 - 4.4108898, -o + x2 - 4.4108898};
      nd = ndd = 0; ld = s->xni + s->xfact;
      for (int k = 0; k < 10; k++) { nd += amp[k] * sin(ph[k]); ndd += (k > 5 ? 2 : 1) * amp[k] * cos(ph[k]); }
      ndd *= ld;
    }
    if (fabs(t - s->atime) < 720) break;
    s->xli += ld * h + nd * 259200; s->xni += nd * h + ndd * 259200; s->atime += h;
  }
  double f = t - s->atime, xl = s->xli + ld * f + nd * f * f * 0.5;
  *nm = s->xni + nd * f + ndd * f * f * 0.5;
  *mm = s->irez == 1 ? xl - node - argp + th : xl - 2 * node + 2 * th;
}

static void moon_sun(const Sat *s, double t, double *ep, double *ip, double *np, double *op, double *mp) {
  double zm = s->zmos + ZNS * t, zf = zm + 2 * ZES * sin(zm), sz = sin(zf), f2 = 0.5 * sz * sz - 0.25, f3 = -0.5 * sz * cos(zf);
  double pe = s->se2 * f2 + s->se3 * f3, pi = s->si2 * f2 + s->si3 * f3, pl = s->sl2 * f2 + s->sl3 * f3 + s->sl4 * sz,
         pg = s->sgh2 * f2 + s->sgh3 * f3 + s->sgh4 * sz, ph = s->sh2 * f2 + s->sh3 * f3;
  zm = s->zmol + ZNL * t; zf = zm + 2 * ZEL * sin(zm); sz = sin(zf); f2 = 0.5 * sz * sz - 0.25; f3 = -0.5 * sz * cos(zf);
  pe += s->ee2 * f2 + s->e3 * f3; pi += s->xi2 * f2 + s->xi3 * f3; pl += s->xl2 * f2 + s->xl3 * f3 + s->xl4 * sz;
  pg += s->xgh2 * f2 + s->xgh3 * f3 + s->xgh4 * sz; ph += s->xh2 * f2 + s->xh3 * f3;
  *ip += pi; *ep += pe;
  double si = sin(*ip), ci = cos(*ip);
  if (*ip >= 0.2) { ph /= si; *op += pg - ci * ph; *np += ph; *mp += pl; return; }
  double sn = sin(*np), cn = cos(*np), al = si * sn + ph * cn + pi * ci * sn, be = si * cn - ph * sn + pi * ci * cn;
  double nd = wrap(*np), x = *mp + *op + ci * nd + pl + pg - pi * nd * si;
  *np = atan2(al, be);
  if (fabs(nd - *np) > PI) *np += *np < nd ? TAU : -TAU;
  *mp += pl; *op = x - *mp - ci * *np;
}

int sat_at(Sat *s, double t, double *rv) {
  if (s->err) return s->err;
  double mdf = s->m0 + s->mdot * t, op = s->argp0 + s->argpdot * t, t2 = t * t, node = s->node0 + s->nodedot * t + s->nodecf * t2, mm = mdf;
  double ta = 1 - s->cc1 * t, te = s->bstar * s->cc4 * t, tl = s->t2cof * t2, nm = s->n, em = s->e0, in = s->i0;
  if (!s->simple) {
    double x = s->omgcof * t + s->xmcof * (cube(1 + s->eta * cos(mdf)) - s->delmo), t3 = t2 * t, t4 = t3 * t;
    mm = mdf + x; op -= x; ta -= s->d2 * t2 + s->d3 * t3 + s->d4 * t4;
    te += s->bstar * s->cc5 * (sin(mm) - s->sinmo); tl += s->t3cof * t3 + t4 * (s->t4cof + t * s->t5cof);
  }
  if (s->deep) {
    em += s->dedt * t; in += s->didt * t; op += s->domdt * t; node += s->dnodt * t; mm += s->dmdt * t;
    if (s->irez) resonance(s, t, &nm, &mm, node, op);
  }
  if (nm <= 0) return 2;
  double am = pow(XKE / nm, 2.0 / 3) * ta * ta; nm = XKE / (am * sqrt(am)); em -= te;
  if (em >= 1 || em < -0.001) return 1;
  if (em < 1e-6) em = 1e-6;
  mm += s->n * tl;
  double xl = wrap(mm + op + node); node = wrap(node); op = wrap(op); mm = wrap(xl - op - node);
  double ay = s->aycof, xc = s->xlcof, c41 = s->con41, x1 = s->x1mth2, x7 = s->x7thm1, si, ci;
  if (s->deep) {
    moon_sun(s, t, &em, &in, &node, &op, &mm);
    if (in < 0) { in = -in; node += PI; op -= PI; }
    if (em < 0 || em > 1) return 3;
    si = sin(in); ci = cos(in); ay = -0.5 * J32 * si;
    xc = -0.25 * J32 * si * (3 + 5 * ci) / (fabs(ci + 1) > 1.5e-12 ? 1 + ci : 1.5e-12);
    c41 = 3 * ci * ci - 1; x1 = 1 - ci * ci; x7 = 7 * ci * ci - 1;
  } else { si = sin(in); ci = cos(in); }
  double ax = em * cos(op), q = 1 / (am * (1 - em * em)), ayn = em * sin(op) + q * ay;
  double u = wrap(mm + op + q * xc * ax), E = u, sE, cE;
  for (int k = 0; k < 10; k++) {
    sE = sin(E); cE = cos(E);
    double dE = (u - ayn * cE + ax * sE - E) / (1 - cE * ax - sE * ayn);
    if (fabs(dE) >= 0.95) dE = dE > 0 ? 0.95 : -0.95;
    E += dE;
    if (fabs(dE) < 1e-12) break;
  }
  double ec = ax * cE + ayn * sE, es = ax * sE - ayn * cE, el2 = ax * ax + ayn * ayn, pl = am * (1 - el2);
  if (pl < 0) return 4;
  double r = am * (1 - ec), rd = sqrt(am) * es / r, rvd = sqrt(pl) / r, be = sqrt(1 - el2), k = es / (1 + be);
  double su = am / r * (sE - ayn - ax * k), cu = am / r * (cE - ax + ayn * k), an = atan2(su, cu), s2 = 2 * cu * su, cc = 1 - 2 * su * su;
  double p1 = 0.5 * J2 / pl, p2 = p1 / pl;
  double mr = r * (1 - 1.5 * p2 * be * c41) + 0.5 * p1 * x1 * cc;
  an -= 0.25 * p2 * x7 * s2; double xn = node + 1.5 * p2 * ci * s2, xi = in + 1.5 * p2 * ci * si * cc;
  double mv = rd - nm * p1 * x1 * s2 / XKE, rv2 = rvd + nm * p1 * (x1 * cc + 1.5 * c41) / XKE;
  double sa = sin(an), ca = cos(an), sn = sin(xn), cn = cos(xn), sI = sin(xi), cI = cos(xi), mx = -sn * cI, my = cn * cI;
  double ux = mx * sa + cn * ca, uy = my * sa + sn * ca, uz = sI * sa, vx = mx * ca - cn * sa, vy = my * ca - sn * sa, vz = sI * ca;
  double K = RE * XKE / 60;
  rv[0] = mr * ux * RE; rv[1] = mr * uy * RE; rv[2] = mr * uz * RE;
  rv[3] = (mv * ux + rv2 * vx) * K; rv[4] = (mv * uy + rv2 * vy) * K; rv[5] = (mv * uz + rv2 * vz) * K;
  return mr < 1 ? 6 : 0;
}
