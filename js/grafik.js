/* grafik.js — grafik SVG buatan sendiri (tanpa pustaka): area halus, donat, batang horizontal, hiasan kartu statistik. */
(function (W) {
  'use strict';
  var esc = function (s) { return W.EP.esc(s); }, REG = {}, nid = 0;
  function jalur(t) {                                                       // Catmull-Rom → Bezier (kurva halus)
    if (t.length < 2) return t.length ? 'M' + t[0][0] + ',' + t[0][1] : '';
    var d = 'M' + t[0][0].toFixed(1) + ',' + t[0][1].toFixed(1);
    for (var i = 0; i < t.length - 1; i++) {
      var p0 = t[i - 1] || t[i], p1 = t[i], p2 = t[i + 1], p3 = t[i + 2] || p2;
      var lo = Math.min(p1[1], p2[1]), hi = Math.max(p1[1], p2[1]), jepit = function (v) { return Math.max(lo, Math.min(hi, v)); };   // tanpa lonjakan melewati data
      d += ' C' + (p1[0] + (p2[0] - p0[0]) / 6).toFixed(1) + ',' + jepit(p1[1] + (p2[1] - p0[1]) / 6).toFixed(1) + ' ' + (p2[0] - (p3[0] - p1[0]) / 6).toFixed(1) + ',' + jepit(p2[1] - (p3[1] - p1[1]) / 6).toFixed(1) + ' ' + p2[0].toFixed(1) + ',' + p2[1].toFixed(1);
    }
    return d;
  }
  var G = {
    /* o: { seri:[{nama, warna, nilai:[]}], label:[], maks, sufiks, tinggi } */
    area: function (o) {
      var id = 'g' + (++nid), w = 560, h = o.tinggi || 200, kiri = 36, bawah = 24, atas = 10, maks = o.maks || Math.max(1, Math.max.apply(null, [].concat.apply([], o.seri.map(function (s) { return s.nilai; })))) * 1.15;
      var n = o.label.length, x = function (i) { return kiri + (n <= 1 ? 0 : i * (w - kiri - 8) / (n - 1)); }, y = function (v) { return atas + (h - atas - bawah) * (1 - Math.min(v, maks) / maks); };
      var s = '<svg viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="' + esc(o.judul || 'Grafik') + '"><defs>';
      o.seri.forEach(function (sr, k) { s += '<linearGradient id="' + id + 'f' + k + '" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="' + sr.warna + '" stop-opacity=".32"/><stop offset="1" stop-color="' + sr.warna + '" stop-opacity="0"/></linearGradient>'; });
      s += '</defs>';
      [0, .25, .5, .75, 1].forEach(function (f) { var yy = y(maks * f); s += '<line x1="' + kiri + '" x2="' + w + '" y1="' + yy + '" y2="' + yy + '" stroke="#F1E6EC" stroke-dasharray="' + (f ? '3 4' : '0') + '"/>'; if (f) s += '<text x="' + (kiri - 8) + '" y="' + (yy + 4) + '" text-anchor="end" font-size="10" fill="#8A8FA3">' + Math.round(maks * f) + (o.sufiks || '') + '</text>'; });
      o.label.forEach(function (l, i) { s += '<text x="' + x(i) + '" y="' + (h - 6) + '" text-anchor="middle" font-size="10" fill="#8A8FA3">' + esc(l) + '</text>'; });
      o.seri.forEach(function (sr, k) {
        var t = sr.nilai.map(function (v, i) { return [x(i), y(v)]; }), d = jalur(t);
        s += '<path d="' + d + ' L' + x(n - 1) + ',' + y(0) + ' L' + x(0) + ',' + y(0) + 'Z" fill="url(#' + id + 'f' + k + ')"/><path d="' + d + '" fill="none" stroke="' + sr.warna + '" stroke-width="3" stroke-linecap="round"/>';
      });
      s += '<line class="garis-tip" x1="0" x2="0" y1="' + atas + '" y2="' + (h - bawah) + '" stroke="#2D2F3E" stroke-dasharray="2 3" opacity="0"/>';
      o.seri.forEach(function (sr, k) { s += '<circle class="titik-tip" data-k="' + k + '" r="5" fill="#fff" stroke="' + sr.warna + '" stroke-width="3" opacity="0"/>'; });
      s += '<rect class="area-tip" x="' + kiri + '" y="0" width="' + (w - kiri) + '" height="' + h + '" fill="transparent"/></svg>';
      REG[id] = { o: o, x: x, y: y, w: w, kiri: kiri, n: n };
      return '<div class="grafik" data-g="' + id + '">' + s + '<div class="tip" hidden></div></div>';
    },
    donat: function (items, tengah) {
      var total = items.reduce(function (a, b) { return a + (Number(b.nilai) || 0); }, 0) || 1, r = 70, c = 2 * Math.PI * r, off = 0;
      var s = '<svg viewBox="0 0 200 200" role="img" aria-label="Diagram donat"><circle cx="100" cy="100" r="' + r + '" fill="none" stroke="#F3E6EC" stroke-width="26"/>';
      items.forEach(function (it) { var p = (Number(it.nilai) || 0) / total, pj = p * c; s += '<circle cx="100" cy="100" r="' + r + '" fill="none" stroke="' + it.warna + '" stroke-width="26" stroke-dasharray="' + Math.max(0, pj - 2) + ' ' + (c - pj + 2) + '" stroke-dashoffset="' + (-off) + '" transform="rotate(-90 100 100)"/>'; off += pj; });
      s += '</svg>';
      return '<div class="donat-wadah">' + s + '<div class="tengah"><b>' + esc(tengah.angka) + '</b><small>' + esc(tengah.label) + '</small></div></div>';
    },
    barH: function (items, sufiks, maks) {
      maks = maks || Math.max.apply(null, items.map(function (i) { return Number(i.nilai) || 0; }).concat([1]));
      return '<div class="bar-h">' + items.map(function (it, i) {
        return '<div class="r"><span class="potong tebal">' + esc(it.label) + '</span><div class="progres ' + (['', 'ungu', 'hijau'][i % 3]) + '"><i style="width:' + Math.min(100, (Number(it.nilai) || 0) / maks * 100) + '%"></i></div><span class="tebal" style="text-align:right">' + W.EP.F.angka(it.nilai) + (sufiks || '') + '</span></div>';
      }).join('') + '</div>';
    },
    hiasBatang: function () { return '<svg width="54" height="34" viewBox="0 0 54 34" fill="#fff">' + [10, 18, 14, 26, 20, 32].map(function (v, i) { return '<rect x="' + (i * 9) + '" y="' + (34 - v) + '" width="6" height="' + v + '" rx="2" opacity="' + (.55 + i * .08) + '"/>'; }).join('') + '</svg>'; },
    hiasGaris: function () { return '<svg width="64" height="34" viewBox="0 0 64 34" fill="none"><path d="M2 30 C14 26 18 14 30 18 S48 6 62 4" stroke="#fff" stroke-width="3" stroke-linecap="round"/><path d="M2 30 C14 26 18 14 30 18 S48 6 62 4 V34 H2Z" fill="#fff" opacity=".25"/></svg>'; },
    hiasZigzag: function () { return '<svg width="64" height="34" viewBox="0 0 64 34" fill="none" stroke="#2D2F3E" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M2 26 L18 14 L30 22 L46 8 L62 12"/><circle cx="46" cy="8" r="3" fill="#2D2F3E"/></svg>'; },
    pasang: function (root) {
      Array.prototype.forEach.call((root || document).querySelectorAll('.grafik[data-g]'), function (el) {
        var R = REG[el.getAttribute('data-g')]; if (!R) return;
        var svg = el.querySelector('svg'), tip = el.querySelector('.tip'), garis = svg.querySelector('.garis-tip'), titik = svg.querySelectorAll('.titik-tip');
        var gerak = function (ev) {
          var b = svg.getBoundingClientRect(), px = ((ev.touches ? ev.touches[0].clientX : ev.clientX) - b.left) / b.width * R.w;
          var i = Math.max(0, Math.min(R.n - 1, Math.round((px - R.kiri) / ((R.w - R.kiri - 8) / Math.max(1, R.n - 1)))));
          var xx = R.x(i); garis.setAttribute('x1', xx); garis.setAttribute('x2', xx); garis.setAttribute('opacity', '.35');
          Array.prototype.forEach.call(titik, function (t) { var k = +t.getAttribute('data-k'); t.setAttribute('cx', xx); t.setAttribute('cy', R.y(R.o.seri[k].nilai[i])); t.setAttribute('opacity', '1'); });
          tip.hidden = false; tip.style.left = (xx / R.w * 100) + '%'; tip.style.top = (R.y(Math.max.apply(null, R.o.seri.map(function (s) { return s.nilai[i]; }))) / svg.viewBox.baseVal.height * b.height) + 'px';
          tip.textContent = R.o.label[i] + ' · ' + R.o.seri.map(function (s) { return s.nilai[i] + (R.o.sufiks || ''); }).join(' / ');
        };
        var keluar = function () { tip.hidden = true; garis.setAttribute('opacity', '0'); Array.prototype.forEach.call(titik, function (t) { t.setAttribute('opacity', '0'); }); };
        svg.addEventListener('mousemove', gerak); svg.addEventListener('touchstart', gerak, { passive: true }); svg.addEventListener('touchmove', gerak, { passive: true }); svg.addEventListener('mouseleave', keluar);
        if (R.o.sorot !== undefined) gerak({ clientX: svg.getBoundingClientRect().left + R.x(R.o.sorot) / R.w * svg.getBoundingClientRect().width });
      });
    }
  };
  W.G = G;
})(window);
