(function () {
  /* ===== حقل تاريخ عربي (عرض عربي + تخزين ISO) ===== */
  var AR_D = '٠١٢٣٤٥٦٧٨٩';
  var AR_MONTHS = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
  function toEnDigits(s) { return String(s).replace(/[٠-٩]/g, function (c) { return String(AR_D.indexOf(c)); }).replace(/[۰-۹]/g, function (c) { return String('۰۱۲۳۴۵۶۷۸۹'.indexOf(c)); }); }
  function toArDigits(s) { return String(s).replace(/[0-9]/g, function (d) { return AR_D[+d]; }); }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function fmtAt(iso) {
    var m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/);
    if (!m) return '';
    var d = +m[3], mo = +m[2] - 1, h = +m[4], mi = +m[5];
    var h12 = h % 12; if (h12 === 0) h12 = 12;
    return toArDigits(d) + ' ' + AR_MONTHS[mo] + ' ' + toArDigits(m[1]) + ' · ' + toArDigits(h12) + ':' + toArDigits(pad2(mi)) + ' ' + (h < 12 ? 'ص' : 'م');
  }
  function parseAt(text) {
    var s = toEnDigits(String(text || '')).replace(/[\u066B\u066C\u060C]/g, ' ').replace(/\s+/g, ' ').trim();
    if (!s) return null;
    var pm = /(^|\s)م\s*$/i.test(s) || /\bpm\b/i.test(s), am = /(^|\s)ص\s*$/i.test(s) || /\bam\b/i.test(s);
    s = s.replace(/\s*[صم]\s*$/, '').replace(/\b(am|pm)\b/gi, ' ').replace(/\s+/g, ' ').trim();
    var d, mo, y, hh = 0, mi = 0, mm;
    mm = s.match(/^(\d{1,2})\s*[\/\-.]\s*(\d{1,2})\s*[\/\-.]\s*(\d{4})(?:[ T·,]+(\d{1,2}):(\d{2}))?/);
    if (mm) { d = +mm[1]; mo = +mm[2] - 1; y = +mm[3]; if (mm[4]) { hh = +mm[4]; mi = +mm[5]; } }
    else if ((mm = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[ T·,]+(\d{1,2}):(\d{2}))?/))) { y = +mm[1]; mo = +mm[2] - 1; d = +mm[3]; if (mm[4]) { hh = +mm[4]; mi = +mm[5]; } }
    else {
      var name = null, idx = -1;
      for (var i = 0; i < AR_MONTHS.length; i++) { if (s.indexOf(AR_MONTHS[i]) >= 0) { name = AR_MONTHS[i]; idx = i; break; } }
      if (name) {
        mm = s.replace(name, ' ').match(/(\d{1,2})/g);
        var y4 = s.match(/(\d{4})/);
        if (mm && y4) { d = +mm[0]; mo = idx; y = +y4[1]; }
        var t = s.match(/(\d{1,2}):(\d{2})/); if (t) { hh = +t[1]; mi = +t[2]; }
      }
    }
    if (y === undefined || mo === undefined || d === undefined || isNaN(y) || isNaN(d) || d < 1 || d > 31 || mo < 0 || mo > 11) return null;
    if (pm && hh < 12) hh += 12; if (am && hh === 12) hh = 0;
    if (hh > 23 || mi > 59) return null;
    var dt = new Date(y, mo, d, hh, mi);
    if (dt.getFullYear() !== y || dt.getMonth() !== mo || dt.getDate() !== d) return null;
    return y + '-' + pad2(mo + 1) + '-' + pad2(d) + 'T' + pad2(hh) + ':' + pad2(mi);
  }
  var syncAtText = function () {
    var t = document.getElementById('atText'), h = document.getElementById('at');
    if (!t || !h) return;
    if (document.activeElement !== t) t.value = fmtAt(h.value);
  };
  (function initAtText() {
    var t = document.getElementById('atText'), h = document.getElementById('at');
    if (!t || !h) return;
    syncAtText();
    // من غير select() على focus — سلوكها على iOS مش مضمون، والسيبة الافتراضي أأمن
    t.addEventListener('change', function () {
      var iso = parseAt(t.value), hint = document.getElementById('athint');
      if (iso) { h.value = iso; t.value = fmtAt(iso); if (hint) { hint.textContent = 'هتتسجل بتاريخ ' + fmtAt(iso).replace(' · ', ' الساعة '); hint.classList.remove('bad'); } }
      else if (t.value.trim()) { if (hint) { hint.textContent = 'مش قادر أقرا التاريخ ده — اكتبه زي: ٢٤ ديسمبر ٢٠٢٦ · ١٢:٤٠ م'; hint.classList.add('bad'); } }
    });
  })();
  'use strict';
  var S = window.SIJIL;
  var KEY = 'sijil.readings.v1';
  var $ = function (s) { return document.querySelector(s); };

  function load() {
    try { var raw = localStorage.getItem(KEY); var a = raw ? JSON.parse(raw) : []; return Array.isArray(a) ? a : []; }
    catch (e) { return []; }
  }
  function save(rows) {
    try { localStorage.setItem(KEY, JSON.stringify(rows)); } catch (e) {}
  }

  var rows = load();

  function fmtDate(at) {
    try {
      var d = new Date(at);
      var day = new Intl.DateTimeFormat('ar-EG', { day: 'numeric', month: 'long' }).format(d);
      var time = new Intl.DateTimeFormat('ar-EG', { hour: 'numeric', minute: '2-digit' }).format(d);
      return day + ' — ' + time;
    } catch (e) { return S.toAr(new Date(at).getDate()); }
  }

  function trendText(st) {
    if (!st.trend) return 'محتاج قياسات أسبوعين عشان يبان الاتجاه.';
    var diff = Math.abs(st.a7.sys - st.prev7.sys);
    var word = st.trend === 'up' ? 'أعلى' : (st.trend === 'down' ? 'أقل' : 'قريب');
    if (st.trend === 'flat') return 'متوسط الأسبوع ده قريب من الأسبوع اللي قبله.';
    return 'متوسط الأسبوع ده ' + word + ' بـ' + S.toAr(diff) + ' عن الأسبوع اللي قبله (الانقباضي).';
  }

  function renderStats() {
    var st = S.stats(rows, Date.now());
    var box = $('#stats');
    if (!rows.length) { box.innerHTML = '<p class="empty">لسه مفيش قياسات. أول قياس بيتسجل من الفورم فوق.</p>'; return; }
    var n7 = st.a7.n, n30 = st.a30.n;
    var countTxt = S.toAr(st.total) + ' ' + S.arPlural(st.total, { one: 'قياس', two: 'قياسين', few: 'قياسات', many: 'قياس' });
    var html = '';
    html += '<div class="stat"><span class="k">آخر قياس</span><span class="v">' +
      S.toAr(st.last.sys) + '/' + S.toAr(st.last.dia) + (st.last.pulse ? ' · نبض ' + S.toAr(st.last.pulse) : '') +
      '</span><span class="d">' + fmtDate(st.last.at) + '</span></div>';
    html += '<div class="stat"><span class="k">متوسط ٧ أيام</span><span class="v">' +
      (st.a7.sys != null ? S.toAr(st.a7.sys) + '/' + S.toAr(st.a7.dia) + (st.a7.pulse != null ? ' · نبض ' + S.toAr(st.a7.pulse) : '') : '—') +
      '</span><span class="d">من ' + S.toAr(n7) + ' ' + S.arPlural(n7, { one: 'قياس', two: 'قياسين', few: 'قياسات', many: 'قياس' }) + '</span></div>';
    html += '<div class="stat"><span class="k">متوسط ٣٠ يوم</span><span class="v">' +
      (st.a30.sys != null ? S.toAr(st.a30.sys) + '/' + S.toAr(st.a30.dia) + (st.a30.pulse != null ? ' · نبض ' + S.toAr(st.a30.pulse) : '') : '—') +
      '</span><span class="d">من ' + S.toAr(n30) + ' ' + S.arPlural(n30, { one: 'قياس', two: 'قياسين', few: 'قياسات', many: 'قياس' }) + '</span></div>';
    html += '<p class="trend">' + trendText(st) + '</p>';
    html += '<p class="total">إجمالي المسجّل: ' + countTxt + '</p>';
    box.innerHTML = html;
  }

  function renderList() {
    var list = $('#list');
    if (!rows.length) { list.innerHTML = ''; return; }
    var sorted = rows.slice().sort(function (a, b) { return b.at - a.at; });
    list.innerHTML = sorted.map(function (r) {
      return '<li data-id="' + r.id + '">' +
        '<div class="row-main"><b>' + S.toAr(r.sys) + '/' + S.toAr(r.dia) + '</b>' +
        (r.pulse ? '<span class="pulse">نبض ' + S.toAr(r.pulse) + '</span>' : '') +
        '<span class="when">' + fmtDate(r.at) + '</span></div>' +
        (r.note ? '<div class="note">' + escapeHtml(r.note) + '</div>' : '') +
        '<button class="del" type="button" data-del="' + r.id + '">امسح</button>' +
        '</li>';
    }).join('');
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function render() { renderStats(); renderList(); }

  function localNowValue() {
    var d = new Date();
    var p = function (n) { return (n < 10 ? '0' : '') + n; };
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + 'T' + p(d.getHours()) + ':' + p(d.getMinutes());
  }

  function showErr(msg) { $('#err').textContent = msg || ''; }

  function updateAtHint() {
    var v = $('#at').value;
    var el = $('#athint');
    if (!v) { el.textContent = ''; return; }
    var d = new Date(v);
    if (isNaN(d)) { el.textContent = ''; return; }
    try {
      var day = new Intl.DateTimeFormat('ar-EG', { day: 'numeric', month: 'long', year: 'numeric' }).format(d);
      var time = new Intl.DateTimeFormat('ar-EG', { hour: 'numeric', minute: '2-digit' }).format(d);
      el.textContent = 'هيتسجل بتاريخ ' + day + ' — ' + time;
    } catch (e) { el.textContent = ''; }
  }

  $('#form').addEventListener('submit', function (ev) {
    var atT = document.getElementById('atText');
    if (atT) {
      var parsedAt = parseAt(atT.value);
      if (!parsedAt) {
        ev.preventDefault();
        showErr('التاريخ مش مفهوم — اكتبه زي: ٢٤ ديسمبر ٢٠٢٦ · ١٢:٤٠ م، ومش هيتسجل حاجة غير لما يبقى صح.');
        atT.focus();
        var hh = document.getElementById('athint');
        if (hh) { hh.classList.add('bad'); hh.textContent = 'التاريخ مش مفهوم — مش هيتسجل حاجة.'; }
        return;
      }
      document.getElementById('at').value = parsedAt;
    }
    ev.preventDefault();
    showErr('');
    var sys = S.toEn($('#sys').value);
    var dia = S.toEn($('#dia').value);
    var pulse = S.toEn($('#pulse').value);
    var atStr = $('#at').value;
    var note = $('#note').value.trim().slice(0, 120);
    var errs = S.validate({ sys: sys, dia: dia, pulse: pulse });
    if (!atStr) errs.push('حدّد التاريخ والوقت.');
    var at = atStr ? new Date(atStr).getTime() : 0;
    if (atStr && isNaN(at)) errs.push('التاريخ مش مفهوم.');
    if (errs.length) { showErr(errs[0]); return; }
    rows.push({ id: S.makeId(), sys: sys, dia: dia, pulse: pulse || 0, at: at, note: note });
    save(rows);
    $('#sys').value = ''; $('#dia').value = ''; $('#pulse').value = ''; $('#note').value = '';
    $('#at').value = localNowValue(); syncAtText();
    updateAtHint();
    render();
    $('#sys').focus();
  });

  document.addEventListener('click', function (ev) {
    var btn = ev.target.closest('[data-del]');
    if (!btn) return;
    var id = btn.getAttribute('data-del');
    rows = rows.filter(function (r) { return r.id !== id; });
    save(rows); render();
  });

  $('#export').addEventListener('click', function () {
    if (!rows.length) { showErr('مفيش قياسات تتصدّر.'); return; }
    var blob = new Blob([S.csv(rows)], { type: 'text/csv;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'sijil.csv';
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  });

  $('#print').addEventListener('click', function () { window.print(); });

  window.addEventListener('beforeprint', function () {
    var d = new Date();
    var day = new Intl.DateTimeFormat('ar-EG', { day: 'numeric', month: 'long', year: 'numeric' }).format(d);
    var meta = document.getElementById('printmeta');
    if (meta) meta.textContent = 'تقرير قياسات الضغط والنبض — اتصدّر يوم ' + day;
  });

  $('#at').value = localNowValue(); syncAtText();
  $('#at').addEventListener('input', updateAtHint);
  updateAtHint();
  render();
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () {}); });
  }



})();
