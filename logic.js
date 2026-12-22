/* سِجِل — منطق السجل (نقي، بلا DOM) */
(function (factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else window.SIJIL = api;
})(function () {
  'use strict';
  var AR = '٠١٢٣٤٥٦٧٨٩';

  function toAr(n) {
    return String(n).replace(/[0-9]/g, function (d) { return AR[+d]; }).replace(/\./g, '٫');
  }
  function toEn(v) {
    var t = String(v == null ? '' : v).replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); });
    var n = parseInt(t, 10);
    return isNaN(n) ? 0 : n;
  }

  /* جمع عربي على n%100: ١ مفرد · ٢ مثنى · ٣–١٠ جمع · غير كده مفرد منصوب */
  function arPlural(n, forms) {
    var m = n % 100;
    if (m === 1) return forms.one;
    if (m === 2) return forms.two;
    if (m >= 3 && m <= 10) return forms.few;
    return forms.many;
  }

  var LIMITS = { sys: [60, 260], dia: [30, 160], pulse: [30, 220] };

  function validate(r) {
    var e = [];
    if (!(r.sys >= LIMITS.sys[0] && r.sys <= LIMITS.sys[1])) e.push('الضغط الانقباضي لازم يكون بين ٦٠ و٢٦٠.');
    if (!(r.dia >= LIMITS.dia[0] && r.dia <= LIMITS.dia[1])) e.push('الضغط الانبساطي لازم يكون بين ٣٠ و١٦٠.');
    if (r.sys && r.dia && r.dia >= r.sys) e.push('الانبساطي لازم يكون أقل من الانقباضي.');
    if (r.pulse && !(r.pulse >= LIMITS.pulse[0] && r.pulse <= LIMITS.pulse[1])) e.push('النبض لازم يكون بين ٣٠ و٢٢٠.');
    return e;
  }

  function avg(list, key) {
    var s = 0, n = 0;
    for (var i = 0; i < list.length; i++) {
      var v = list[i][key];
      if (typeof v === 'number' && v > 0) { s += v; n++; }
    }
    return n ? Math.round(s / n) : null;
  }

  function inWindow(rows, from, to) {
    return rows.filter(function (r) { return r.at >= from && r.at < to; });
  }

  /* rows: [{sys,dia,pulse,at}] · now: ms */
  function stats(rows, now) {
    var DAY = 86400000;
    var w7 = inWindow(rows, now - 7 * DAY, now + 1);
    var prev7 = inWindow(rows, now - 14 * DAY, now - 7 * DAY);
    var w30 = inWindow(rows, now - 30 * DAY, now + 1);
    var a7 = { sys: avg(w7, 'sys'), dia: avg(w7, 'dia'), pulse: avg(w7, 'pulse'), n: w7.length };
    var p7 = { sys: avg(prev7, 'sys'), dia: avg(prev7, 'dia'), pulse: avg(prev7, 'pulse'), n: prev7.length };
    var a30 = { sys: avg(w30, 'sys'), dia: avg(w30, 'dia'), pulse: avg(w30, 'pulse'), n: w30.length };
    var trend = null;
    if (a7.sys != null && p7.sys != null) {
      var d = a7.sys - p7.sys;
      trend = d >= 3 ? 'up' : (d <= -3 ? 'down' : 'flat');
    }
    var sorted = rows.slice().sort(function (a, b) { return b.at - a.at; });
    return { a7: a7, a30: a30, prev7: p7, trend: trend, last: sorted[0] || null, total: rows.length };
  }

  function csv(rows) {
    var head = 'date,time,systolic,diastolic,pulse,note';
    var lines = rows.slice().sort(function (a, b) { return a.at - b.at; }).map(function (r) {
      var d = new Date(r.at);
      var p = function (n) { return (n < 10 ? '0' : '') + n; };
      var date = d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
      var time = p(d.getHours()) + ':' + p(d.getMinutes());
      var note = String(r.note || '').replace(/"/g, '""');
      return [date, time, r.sys, r.dia, r.pulse || '', '"' + note + '"'].join(',');
    });
    return '\ufeff' + head + '\n' + lines.join('\n') + '\n';
  }

  function makeId() {
    if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
      var b = new Uint32Array(1); crypto.getRandomValues(b); return 'r' + b[0].toString(36) + Date.now().toString(36);
    }
    return 'r' + Math.random().toString(36).slice(2) + Date.now().toString(36);
  }

  return { toAr: toAr, toEn: toEn, arPlural: arPlural, validate: validate, stats: stats, csv: csv, makeId: makeId, LIMITS: LIMITS };
});
