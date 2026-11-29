/* Prayer times: Egyptian General Authority of Survey method (Fajr 19.5deg, Isha 17.5deg), Asr standard (shadow = 1x).
   Solar position formulas follow the standard astronomical approximations used by praytimes.org. */
const PT = (function () {
  const R = Math.PI / 180, D = 180 / Math.PI;
  const sin = a => Math.sin(a * R), cos = a => Math.cos(a * R), tan = a => Math.tan(a * R);
  const asin = x => Math.asin(x) * D, acos = x => Math.acos(x) * D, atan2 = (y, x) => Math.atan2(y, x) * D, acot = x => Math.atan(1 / x) * D;
  const fix = (a, b) => { a = a - b * Math.floor(a / b); return a < 0 ? a + b : a; };
  function julian(y, m, d) {
    if (m <= 2) { y -= 1; m += 12; }
    const A = Math.floor(y / 100), B = 2 - A + Math.floor(A / 4);
    return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + B - 1524.5;
  }
  function sunPos(jd) {
    const d = jd - 2451545.0;
    const g = fix(357.529 + 0.98560028 * d, 360), q = fix(280.459 + 0.98564736 * d, 360);
    const L = fix(q + 1.915 * sin(g) + 0.020 * sin(2 * g), 360);
    const e = 23.439 - 0.00000036 * d;
    const RA = fix(atan2(cos(e) * sin(L), cos(L)) / 15, 24);
    return { decl: asin(sin(e) * sin(L)), eqt: q / 15 - RA };
  }
  function calc(date, lat, lng) {
    const y = date.getFullYear(), m = date.getMonth() + 1, d = date.getDate();
    const tz = -new Date(y, m - 1, d, 12).getTimezoneOffset() / 60;
    const jd = julian(y, m, d) - lng / (15 * 24);
    const at = t => sunPos(jd + t / 24);
    const mid = t => fix(12 - sunPos(jd + t / 24).eqt, 24);
    const ang = (a, t, ccw) => {
      const dec = at(t).decl;
      const v = (-sin(a) - sin(dec) * sin(lat)) / (cos(dec) * cos(lat));
      if (v < -1 || v > 1) return NaN;
      return mid(t) + (ccw ? -1 : 1) * acos(v) / 15;
    };
    let t = { fajr: 5, sunrise: 6, dhuhr: 12, asr: 13, sunset: 18, isha: 18 };
    for (let i = 0; i < 2; i++) {
      t = {
        fajr: ang(19.5, t.fajr, true),
        sunrise: ang(0.833, t.sunrise, true),
        dhuhr: mid(t.dhuhr),
        asr: (() => { const dec = at(t.asr).decl; const a = -acot(1 + tan(Math.abs(lat - dec))); return ang(a, t.asr, false); })(),
        sunset: ang(0.833, t.sunset, false),
        isha: ang(17.5, t.isha, false)
      };
    }
    const out = {};
    for (const k in t) {
      let h = t[k] + tz - lng / 15;
      if (isNaN(h)) { out[k] = null; continue; }
      h = fix(h, 24);
      const mins = Math.round(h * 60); // round to nearest minute
      out[k] = new Date(y, m - 1, d, 0, mins, 0);
    }
    out.dhuhr = new Date(out.dhuhr.getTime() + 60000 * 0); // no extra offset
    return out;
  }
  function qibla(lat, lng) {
    const kl = 21.4225241, kg = 39.8261818;
    const dl = (kg - lng) * R;
    const y = Math.sin(dl), x = Math.cos(lat * R) * Math.tan(kl * R) - Math.sin(lat * R) * Math.cos(dl);
    return fix(Math.atan2(y, x) * D, 360);
  }
  return { calc, qibla };
})();
if (typeof module !== 'undefined') module.exports = PT;
