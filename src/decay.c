/* How an orbit shrinks through thin air over years.
   Air: Jacchia 1971 (temperature from sunlight, each gas settling under its own weight), averaged over the
   day side and night side. Orbit: size and stretch only, averaged over each lap. */
#include <math.h>
#include <stdlib.h>
#define PI 3.14159265358979323846
#define MU 398600.4418
#define RQ 6378.137
#define NZ 500
#define NT 81
#define Z0 90.0
#define DZ 5.0
#define T0C 500.0
#define DT 20.0
static double LR[NT][NZ]; /* ln density, kg/m3, by daily minimum temperature and height */

static double temp(double z, double Tx, double A, double Gx, double T90) {
  double d = z - 125;
  if (d <= 0) { double q = d / 35; return Tx + (Tx - T90) * (1.9 * q - 1.7 * q * q * q - 0.8 * q * q * q * q); }
  return Tx + A * atan(Gx / A * d * (1 + 4.5e-6 * pow(d, 2.5)));
}
/* density column for one exospheric temperature, on a 5 km grid */
void column(double Tinf, double *rho) {
  const double Av = 6.02214e26, R = 8314.32, w[6] = {28.0134, 31.9988, 15.9994, 39.948, 4.0026, 1.00797}, al[6] = {0, 0, 0, 0, -0.38, 0};
  double Tx = 371.6678 + 0.0518806 * Tinf - 294.3505 * exp(-0.00216222 * Tinf), A = 2 / PI * (Tinf - Tx), Gx = 1.9 * (Tx - 183) / 35;
  double cm[7] = {28.15204, -0.085586, 1.2840e-4, -1.0056e-5, -1.0210e-5, 1.5044e-6, 9.9826e-8};
#define G(z) (9.80665 / ((1 + (z) / 6356.766) * (1 + (z) / 6356.766)))
#define MM(z) ({ double _s = 0, _d = (z) - 100; for (int _k = 6; _k >= 0; _k--) _s = _s * _d + cm[_k]; _s; })
#define TT(z) temp(z, Tx, A, Gx, 183)
  /* 90 to 100 km: still well mixed */
  double p = 3.46e-6 * R * 183 / MM(90.0), h = 0.1;
  for (int k = 0; k < 100; k++) { double z = 90 + (k + .5) * h; if (k == 50) rho[1] = p * MM(95.0) / (R * TT(95.0)); p *= exp(-MM(z) * G(z) * h * 1000 / (R * TT(z))); }
  rho[0] = 3.46e-6;
  double M = MM(100.0), T = TT(100.0), N = p / (R * T) * Av, n[6]; /* all particles per m3 */
  double n0 = N * M / 28.96; /* as if no O2 had split */
  n[0] = 0.78110 * n0; n[1] = n0 * (1 + 0.20955) - N; n[2] = 2 * (N - n0); n[3] = 0.0093432 * n0; n[4] = 6.1471e-6 * n0; n[5] = 0;
  int sub = 10; h = DZ / sub;
  for (int j = 2; j < NZ; j++) {
    double z = Z0 + j * DZ, s = 0;
    if (z == 500) { double l = log10(Tinf); n[5] = pow(10, 73.13 - 39.40 * l + 5.5 * l * l) * 1e6; }
    for (int i = 0; i < 6; i++) s += n[i] * w[i];
    rho[j] = s / Av;
    for (int k = 0; k < sub; k++) {
      double za = z + k * h, Ta = TT(za), Tb = TT(za + h), Tm = TT(za + h / 2), q = G(za + h / 2) * h * 1000 / (R * Tm), lt = log(Ta / Tb);
      for (int i = 0; i < 6; i++) n[i] *= exp(-w[i] * q + (1 + al[i]) * lt);
    }
  }
}
/* average over a steep orbit's latitudes, all hours of the day and the seasons */
static double CE[24];
void air_init(void) {
  for (int k = 0; k < 24; k++) CE[k] = cos((k + .5) * 2 * PI / 24);
  double *c = malloc(NT * 2 * NZ * sizeof(double)); /* columns by local temperature */
  for (int t = 0; t < NT * 2; t++) column(T0C + t * DT, c + t * NZ);
  for (int t = 0; t < NT; t++) {
    double Tc = T0C + t * DT;
    for (int j = 0; j < NZ; j++) LR[t][j] = 0;
    int n = 0;
    for (int s = 0; s < 4; s++) for (int u = 0; u < 12; u++) for (int H = 0; H < 12; H++) {
      double dec = 23.44 * PI / 180 * sin((s + .5) * PI / 2), phi = asin(sin(80 * PI / 180) * sin((u + .5) * PI / 6)), hr = (H + .5) * PI / 6 - PI;
      double et = fabs(phi - dec) / 2, th = fabs(phi + dec) / 2, ta = hr - 37 * PI / 180 + 6 * PI / 180 * sin(hr + 43 * PI / 180);
      if (ta > PI) ta -= 2 * PI; if (ta < -PI) ta += 2 * PI;
      double st = pow(sin(th), 2.2), ct = pow(cos(et), 2.2), T = Tc * (1 + 0.3 * (st + (ct - st) * pow(cos(ta / 2), 3)));
      double f = (T - T0C) / DT; int k = f; f -= k; if (k > NT * 2 - 2) { k = NT * 2 - 2; f = 1; }
      for (int j = 0; j < NZ; j++) LR[t][j] += exp((1 - f) * log(c[k * NZ + j]) + f * log(c[(k + 1) * NZ + j]));
      n++;
    }
    for (int j = 0; j < NZ; j++) LR[t][j] = log(LR[t][j] / n);
  }
  free(c);
}
static double lr(double z, double Tc) {
  double f = (Tc - T0C) / DT, g = (z - Z0) / DZ; if (f < 0) f = 0; if (f > NT - 1.001) f = NT - 1.001; if (g < 0) g = 0; if (g > NZ - 1.001) g = NZ - 1.001;
  int k = f, j = g; f -= k; g -= j;
  return (1 - f) * ((1 - g) * LR[k][j] + g * LR[k][j + 1]) + f * ((1 - g) * LR[k + 1][j] + g * LR[k + 1][j + 1]);
}
double air(double z, double Tc) { return exp(lr(z, Tc)); }
#define NA 24
/* km per day and per day, for area/mass times drag coefficient of 1 m2/kg */
static void rate(double a, double e, double ci, double si2, double Tc, double *da, double *de) {
  double A = 0, D = 0;
  for (int k = 0; k < NA; k++) {
    double x = 1 - e * CE[k], r = a * x, v2 = MU * (2 / r - 1 / a), v = sqrt(v2), wr = 7.2921159e-5 * r / v * ci, F = (1 - wr) * (1 - wr);
    double hE = r - RQ, o = 21.385 * si2, q = 0.5 * (exp(lr(hE + o * 0.146447, Tc)) + exp(lr(hE + o * 0.853553, Tc)));
    double at = -0.5e3 * q * v2 * F; /* km/s2 per m2/kg: kg/m3 * km2/s2 * m2/kg = 1e6/1e3 /1 m -> km */
    double cn = (CE[k] - e) / x;
    A += x * 2 * a * a * v / MU * at; D += x * 2 * (e + cn) / v * at;
  }
  *da = A / NA * 86400; *de = D / NA * 86400;
}
/* follow one orbit. Tc by month from month0. out: a at each of nt asked times (days after start); returns days until it falls, or -1 */
double decay(double a, double e, double inc, double B, double t0, const double *Tc, int nm, const double *tq, int nt, double *aq, double tend) {
  double ci = cos(inc), si2 = sin(inc) * sin(inc), t = 0; int q = 0;
  while (q < nt && tq[q] <= 0) aq[q++] = a;
  while (t < tend) {
    double m = (t0 + t) / 30.4375; int k = m; double f = m - k; if (k > nm - 2) { k = nm - 2; f = 1; }
    double T = Tc[k] * (1 - f) + Tc[k + 1] * f, d1, e1, d2, e2, h = 10;
    rate(a, e, ci, si2, T, &d1, &e1); d1 *= B; e1 *= B;
    double lim = a * (1 - e) - RQ < 250 ? 2 : 5;
    if (-d1 * h > lim) h = lim / -d1;
    if (q < nt && tq[q] - t < h) h = tq[q] - t + 1e-9;
    double am = a + d1 * h / 2, em = e + e1 * h / 2; if (em < 0) em = 0;
    rate(am, em, ci, si2, T, &d2, &e2);
    double an = a + d2 * B * h, en = e + e2 * B * h; if (en < 0) en = 0;
    t += h; a = an; e = en;
    while (q < nt && tq[q] <= t) aq[q++] = a;
    if (a * (1 - e) - RQ < 125 || a - RQ < 140) { while (q < nt) aq[q++] = 0; return t; }
  }
  return -1;
}
