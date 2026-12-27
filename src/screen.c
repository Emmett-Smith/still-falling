/* Every close pass between two sets of orbits.
   1. Work out every position each minute with the orbit model.
   2. Fill in every 10 s with a cubic through position and speed (good to about a metre).
   3. Drop everything in 90 km boxes; only neighbours in the same or next box can be about to pass.
   4. For each neighbour pair, find the moment of closest approach with the orbit model itself. */
#include "orbit.h"
#include <stdlib.h>
#include <string.h>
#define H 10.0
#define CELL 90.0
#define NB (1 << 17)
typedef struct { int a, b; double t, km, kms; } Pass;
static unsigned hash(int x, int y, int z) { return ((unsigned)x * 73856093u ^ (unsigned)y * 19349663u ^ (unsigned)z * 83492791u) & (NB - 1); }
static double rel(Sat *p, Sat *q, double jd, double jf, double s, double *d) {
  double u[6], v[6]; double f = jf + s / 86400;
  if (sat_at(p, ((jd - p->jd) + (f - p->jf)) * 1440, u) || sat_at(q, ((jd - q->jd) + (f - q->jf)) * 1440, v)) return 1e9;
  for (int k = 0; k < 6; k++) d[k] = u[k] - v[k];
  return sqrt(d[0] * d[0] + d[1] * d[1] + d[2] * d[2]);
}
/* closest approach near s0 (seconds after jd+jf) by Newton steps on the range rate */
static double nearest(Sat *p, Sat *q, double jd, double jf, double *s) {
  double d[6], r = 1e9;
  for (int k = 0; k < 12; k++) {
    r = rel(p, q, jd, jf, *s, d); if (r > 1e8) return r;
    double vv = d[3] * d[3] + d[4] * d[4] + d[5] * d[5], step = -(d[0] * d[3] + d[1] * d[4] + d[2] * d[5]) / (vv + 1e-12);
    if (step > 20) step = 20; if (step < -20) step = -20;
    *s += step; if (fabs(step) < 1e-5) break;
  }
  return rel(p, q, jd, jf, *s, d);
}
/* prim[k] = 1 for objects whose passes we want. Times are seconds after jd+jf, from s0 to s1. Returns how many found. */
int screen(Sat *s, int n, const unsigned char *prim, double jd, double jf, double s0, double s1, double lim, Pass *out, int max) {
  int found = 0, *head = malloc(NB * sizeof(int)), *next = malloc(n * sizeof(int)); short *cx = malloc(3 * n * sizeof(short));
  double *A = malloc(6 * n * sizeof(double)), *B = malloc(6 * n * sizeof(double)); float *p = malloc(6 * n * sizeof(float));
  unsigned char *ok = malloc(n), *ok2 = malloc(n);
#define FILL(X, O, at) for (int k = 0; k < n; k++) O[k] = !sat_at(s + k, ((jd - s[k].jd) + (jf - s[k].jf)) * 1440 + (at) / 60, X + 6 * k)
  FILL(A, ok, s0);
  for (double m = s0; m < s1 - 1e-6; m += 60) {
    FILL(B, ok2, m + 60);
    for (int j = 0; j < 6; j++) {
      double t = m + (j + .5) * H, x = (j + .5) / 6, x2 = x * x, x3 = x2 * x, h0 = 2 * x3 - 3 * x2 + 1, h1 = x3 - 2 * x2 + x, h2 = -2 * x3 + 3 * x2, h3 = x3 - x2;
      double g0 = (6 * x2 - 6 * x) / 60, g1 = 3 * x2 - 4 * x + 1, g3 = 3 * x2 - 2 * x;
      if (t > s1) break;
      for (int k = 0; k < NB; k++) head[k] = -1;
      for (int k = 0; k < n; k++) {
        if (!ok[k] || !ok2[k]) continue;
        double *a = A + 6 * k, *b = B + 6 * k; float *q = p + 6 * k;
        for (int c = 0; c < 3; c++) { q[c] = h0 * a[c] + h1 * 60 * a[c + 3] + h2 * b[c] + h3 * 60 * b[c + 3]; q[c + 3] = g0 * (a[c] - b[c]) + g1 * a[c + 3] + g3 * b[c + 3]; cx[3 * k + c] = floor(q[c] / CELL); }
        unsigned h = hash(cx[3 * k], cx[3 * k + 1], cx[3 * k + 2]); next[k] = head[h]; head[h] = k;
      }
      for (int k = 0; k < n; k++) {
        if (!prim[k] || !ok[k] || !ok2[k]) continue;
        short *c = cx + 3 * k;
        for (int dx = -1; dx <= 1; dx++) for (int dy = -1; dy <= 1; dy++) for (int dz = -1; dz <= 1; dz++)
          for (int i = head[hash(c[0] + dx, c[1] + dy, c[2] + dz)]; i >= 0; i = next[i]) {
            if (i == k || (prim[i] && i < k)) continue;
            if (cx[3 * i] != c[0] + dx || cx[3 * i + 1] != c[1] + dy || cx[3 * i + 2] != c[2] + dz) continue;
            float d[6]; for (int w = 0; w < 6; w++) d[w] = p[6 * i + w] - p[6 * k + w];
            float vv = d[3] * d[3] + d[4] * d[4] + d[5] * d[5], u = -(d[0] * d[3] + d[1] * d[4] + d[2] * d[5]) / (vv + 1e-9f);
            if (fabsf(u) > H / 2 + 1 + 0.002f / (vv + 1e-6f)) continue;
            float uu = u > 6 ? 6 : u < -6 ? -6 : u; /* slow pairs can drift for a long time: refine from here */
            float r2 = 0; for (int w = 0; w < 3; w++) { float e = d[w] + uu * d[w + 3]; r2 += e * e; }
            float mg = lim + 1; if (r2 > mg * mg) continue;
            double at = t + uu, r = nearest(s + i, s + k, jd, jf, &at);
            if (r > lim || at < t - H / 2 || at >= t + H / 2) continue; /* belongs to a neighbouring step */
            double z[6]; rel(s + i, s + k, jd, jf, at, z);
            if (found < max) out[found] = (Pass){k, i, at, r, sqrt(z[3] * z[3] + z[4] * z[4] + z[5] * z[5])};
            found++;
          }
      }
    }
    double *S = A; A = B; B = S; unsigned char *O = ok; ok = ok2; ok2 = O;
  }
  free(head); free(next); free(cx); free(A); free(B); free(p); free(ok); free(ok2);
  return found;
}
