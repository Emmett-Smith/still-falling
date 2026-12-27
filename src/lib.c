/* helpers for calling the model from Python and the browser */
#include "orbit.h"
#include <stdlib.h>
#include <string.h>
int sat_size(void) { return sizeof(Sat); }
/* el: 9 doubles each: jd, jf, revs/day, e, i, node, argp, m (degrees), bstar */
void sats_load(Sat *s, const double *el, int n) {
  double d = 3.14159265358979323846 / 180;
  for (int k = 0; k < n; k++, el += 9) {
    Sat *q = s + k; memset(q, 0, sizeof *q); q->id = k; q->jd = el[0]; q->jf = el[1]; q->n0 = el[2] * 360 * d / 1440;
    q->e0 = el[3]; q->i0 = el[4] * d; q->node0 = el[5] * d; q->argp0 = el[6] * d; q->m0 = el[7] * d; q->bstar = el[8]; sat_init(q);
  }
}
/* all objects at one moment */
void sats_at(Sat *s, int n, double jd, double jf, double *rv, int *err) {
  for (int k = 0; k < n; k++) {
    err[k] = sat_at(s + k, ((jd - s[k].jd) + (jf - s[k].jf)) * 1440, rv + 6 * k);
  }
}
