/* =========================================================
   IYAA STUDIO — taman.js
   Taman kupu-kupu saat senja.
   - #taman (Beranda): pemandangan berlapis + kupu-kupu interaktif
   - Halaman lain: lapisan tipis kupu-kupu & kunang-kunang
   Semua digambar dengan canvas, tanpa library & tanpa gambar luar.
   ========================================================= */
(function () {
  "use strict";

  var TAU = Math.PI * 2;
  var kurangGerak = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function acak(a, b) { return a + Math.random() * (b - a); }
  function batas(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function selisih(a, b) { var d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; }
  function benih(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function buatKanvas(w, h) { var c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }

  /* ================= SPRITE KUPU-KUPU ================= */
  var PALET = {
    emas:  { a: "#FFF3CC", b: "#FFC25E", c: "#E8862A", rim: "rgba(120,64,16,0.85)", glow: "255,190,95" },
    krem:  { a: "#FFFFFF", b: "#FFE6B8", c: "#F0BC78", rim: "rgba(140,90,50,0.75)", glow: "255,222,160" },
    biru:  { a: "#F4FEFF", b: "#A4E6F2", c: "#45ABCE", rim: "rgba(26,96,138,0.8)", glow: "140,226,246" },
    pink:  { a: "#FFF0F6", b: "#F8B6D0", c: "#D8719F", rim: "rgba(130,50,90,0.7)", glow: "255,176,214" }
  };
  var sayap = {}, cahaya = {}, titikCahaya, polaAlir, polaJatuh;
  /* kupu-kupu dari gambar: titik pangkal sayap (pecahan lebar, tinggi) */
  var FOTO = {
    fbiru: { src: "asset/kupu-biru.png", ax: 0.92, ay: 0.64, glow: "165,205,255", img: null, ok: false },
    fungu: { src: "asset/kupu-ungu.png", ax: 0.76, ay: 0.55, glow: "218,170,255", img: null, ok: false }
  };
  Object.keys(FOTO).forEach(function (k) {
    var f = FOTO[k], im = new Image();
    im.onload = function () { f.ok = true; };
    im.onerror = function () { f.gagal = true; };
    im.src = f.src; f.img = im;
  });

  function jalurDepan(c) {
    c.beginPath();
    c.moveTo(0.04, 0.03);
    c.bezierCurveTo(0.16, 0.22, 0.34, 0.6, 0.52, 0.9);
    c.bezierCurveTo(0.44, 1.03, 0.16, 1.02, -0.08, 0.84);
    c.bezierCurveTo(-0.24, 0.66, -0.22, 0.28, -0.03, 0.06);
    c.closePath();
  }
  function jalurBelakang(c) {
    c.beginPath();
    c.moveTo(0.02, 0.04);
    c.bezierCurveTo(-0.1, 0.1, -0.3, 0.26, -0.5, 0.4);
    c.bezierCurveTo(-0.78, 0.58, -0.9, 0.3, -0.76, 0.14);
    c.bezierCurveTo(-0.64, 0.02, -0.34, 0.0, -0.08, 0.0);
    c.closePath();
  }
  function buatSayap(nama, belakang) {
    var p = PALET[nama], S = 256, cv = buatKanvas(S, S), c = cv.getContext("2d");
    c.translate(S / 2, S / 2); c.scale(S / 2, S / 2);
    for (var sisi = -1; sisi <= 1; sisi += 2) {
      c.save(); c.scale(1, sisi);
      var jalur = belakang ? jalurBelakang : jalurDepan;
      var g = c.createRadialGradient(0.02, 0.05, 0.02, belakang ? -0.3 : 0.15, belakang ? 0.25 : 0.5, belakang ? 0.75 : 0.95);
      g.addColorStop(0, p.a); g.addColorStop(0.5, p.b); g.addColorStop(1, p.c);
      c.globalAlpha = 0.97; c.fillStyle = g; jalur(c); c.fill();
      // kilau di tengah sayap
      c.save(); jalur(c); c.clip();
      var g2 = c.createRadialGradient(belakang ? -0.25 : 0.12, belakang ? 0.2 : 0.42, 0, belakang ? -0.25 : 0.12, belakang ? 0.2 : 0.42, 0.5);
      g2.addColorStop(0, "rgba(255,255,255,0.55)"); g2.addColorStop(1, "rgba(255,255,255,0)");
      c.globalAlpha = 1; c.fillStyle = g2; c.fillRect(-1, -1, 2, 2);
      // bayangan gelap di pangkal sayap + serbuk sisik halus
      var g3 = c.createRadialGradient(0, 0.02, 0, 0, 0.02, belakang ? 0.45 : 0.5);
      g3.addColorStop(0, "rgba(70,36,12,0.5)"); g3.addColorStop(1, "rgba(70,36,12,0)");
      c.fillStyle = g3; c.fillRect(-1, -1, 2, 2);
      var rs = benih(belakang ? 11 : 7);
      for (var q = 0; q < 380; q++) {
        var qx = (rs() - 0.55) * 1.7, qy = rs() * 1.0, tt = rs();
        c.fillStyle = tt > 0.5 ? "rgba(255,255,255,0.10)" : "rgba(110,60,20,0.08)";
        c.beginPath(); c.ellipse(qx, qy, 0.012 + rs() * 0.012, 0.005 + rs() * 0.006, Math.atan2(qy, qx), 0, TAU); c.fill();
      }
      // tulang sayap
      c.strokeStyle = "rgba(120,70,24,0.34)"; c.lineWidth = 0.011; c.globalAlpha = 1;
      var ujung = belakang
        ? [[-0.5, 0.42], [-0.66, 0.3], [-0.74, 0.17], [-0.58, 0.05], [-0.3, 0.02]]
        : [[0.5, 0.88], [0.34, 0.97], [0.16, 0.93], [0.02, 0.8], [-0.1, 0.55]];
      for (var i = 0; i < ujung.length; i++) {
        c.beginPath(); c.moveTo(0.02, 0.03);
        c.quadraticCurveTo(ujung[i][0] * 0.45, ujung[i][1] * 0.5 + 0.02, ujung[i][0], ujung[i][1]); c.stroke();
      }
      // bintik pinggir sayap
      c.fillStyle = "rgba(255,255,255,0.55)";
      for (i = 0; i < ujung.length; i++) {
        c.beginPath(); c.arc(ujung[i][0] * 0.93, ujung[i][1] * 0.93, 0.02, 0, TAU); c.fill();
      }
      c.restore();
      // tepi sayap yang lebih gelap
      c.strokeStyle = p.rim; c.lineWidth = 0.022; c.globalAlpha = 0.65; jalur(c); c.stroke();
      c.restore();
    }
    return cv;
  }
  function siapkanSprite() {
    if (titikCahaya) return;
    Object.keys(PALET).forEach(function (n) {
      sayap[n] = { depan: buatSayap(n, false), belakang: buatSayap(n, true) };
      var g = buatKanvas(128, 128), c = g.getContext("2d");
      var r = c.createRadialGradient(64, 64, 0, 64, 64, 64);
      r.addColorStop(0, "rgba(" + PALET[n].glow + ",0.8)");
      r.addColorStop(0.35, "rgba(" + PALET[n].glow + ",0.28)");
      r.addColorStop(1, "rgba(" + PALET[n].glow + ",0)");
      c.fillStyle = r; c.fillRect(0, 0, 128, 128);
      cahaya[n] = g;
    });
    Object.keys(FOTO).forEach(function (n) {
      var g = buatKanvas(128, 128), c = g.getContext("2d");
      var r = c.createRadialGradient(64, 64, 0, 64, 64, 64);
      r.addColorStop(0, "rgba(" + FOTO[n].glow + ",0.75)"); r.addColorStop(0.4, "rgba(" + FOTO[n].glow + ",0.25)"); r.addColorStop(1, "rgba(" + FOTO[n].glow + ",0)");
      c.fillStyle = r; c.fillRect(0, 0, 128, 128); cahaya[n] = g;
    });
    titikCahaya = buatKanvas(64, 64);
    var c2 = titikCahaya.getContext("2d");
    var r2 = c2.createRadialGradient(32, 32, 0, 32, 32, 32);
    r2.addColorStop(0, "rgba(255,246,210,1)"); r2.addColorStop(0.25, "rgba(255,226,150,0.6)"); r2.addColorStop(1, "rgba(255,210,120,0)");
    c2.fillStyle = r2; c2.fillRect(0, 0, 64, 64);
    // pola riak sungai (garis panjang searah aliran) & pola air jatuh (guratan vertikal); keduanya bisa diulang mulus
    function polaTile(lebar, tinggi, fn) {
      var k = buatKanvas(lebar, tinggi), kc = k.getContext("2d"), im = kc.createImageData(lebar, tinggi), d = im.data;
      for (var y = 0; y < tinggi; y++) for (var x = 0; x < lebar; x++) {
        var u = x / lebar * TAU, v = y / tinggi * TAU, r = fn(u, v), i = (y * lebar + x) * 4;
        d[i] = 255; d[i + 1] = 255; d[i + 2] = 255; d[i + 3] = Math.max(0, Math.min(255, r * 255));
      }
      kc.putImageData(im, 0, 0); return k;
    }
    polaAlir = polaTile(160, 256, function (u, v) {
      var a = Math.sin(u * 4 + Math.sin(v * 2) * 1.4) + Math.sin(u * 7 - v * 1 + Math.sin(v * 3)) + Math.sin(u * 2 + v * 2);
      return Math.pow(1 - Math.abs(Math.sin(a * 1.15)), 14) * 0.9;
    });
    polaJatuh = polaTile(128, 256, function (u, v) {
      var kol = Math.sin(u * 9) + Math.sin(u * 17 + 1.7) * 0.7 + Math.sin(u * 31 + 0.4) * 0.5;
      var sepanjang = Math.sin(v * 3 + kol * 1.8) + 0.55 * Math.sin(v * 7 - kol);
      var val = Math.max(0, Math.min(1, kol * 0.32 + sepanjang * 0.5 + 0.18));
      return val * val * 0.95;
    });
  }

  /* elemen foto untuk pemandangan Beranda */
  var ASET = { siap: false };
  var DAFTAR = { willow: "asset/willow.webp", pohon: "asset/pohon.webp", sungai: "asset/sungai.webp", batu: "asset/batu.webp", jamur: "asset/jamur.webp", bunga: "asset/bunga-depan.jpg", langit: "asset/langit.jpg", oak: "asset/pohon-oak.webp", beringin: "asset/beringin.webp", tinta: "asset/pohon-tinta.webp", air: "asset/air-terjun.webp", airMasker: "asset/air-terjun-masker.png" };
  var sisaMuat = Object.keys(DAFTAR).length, gagalMuat = false, heroDunia = null;
  Object.keys(DAFTAR).forEach(function (k) {
    var im = new Image();
    im.onload = function () { ASET[k] = im; selesaiMuat(); };
    im.onerror = function () { gagalMuat = true; selesaiMuat(); };
    im.src = DAFTAR[k];
  });
  function selesaiMuat() {
    if (--sisaMuat > 0) return;
    ASET.siap = !gagalMuat;
    if (ASET.siap && heroDunia && heroDunia.W) heroDunia.bangunUlang();
  }

  /* ================= LATAR TAMAN (statis, digambar sekali) ================= */
  function noiseNilai(x, y) {
    var xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    function h(a, b) { var n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return n - Math.floor(n); }
    var u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    return (h(xi, yi) * (1 - u) + h(xi + 1, yi) * u) * (1 - v) + (h(xi, yi + 1) * (1 - u) + h(xi + 1, yi + 1) * u) * v;
  }
  function fbm(x, y) { var t = 0, a = 0.5, f = 1; for (var i = 0; i < 5; i++) { t += a * noiseNilai(x * f, y * f); f *= 2.03; a *= 0.5; } return t; }

  function kelopak(c, x, y, pj, lb, sdt, c1, c2) {
    c.save(); c.translate(x, y); c.rotate(sdt);
    var g = c.createLinearGradient(0, 0, 0, -pj);
    g.addColorStop(0, c2); g.addColorStop(1, c1);
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(0, 0);
    c.bezierCurveTo(lb * 0.9, -pj * 0.2, lb * 0.75, -pj * 0.95, 0, -pj);
    c.bezierCurveTo(-lb * 0.75, -pj * 0.95, -lb * 0.9, -pj * 0.2, 0, 0);
    c.fill();
    c.strokeStyle = "rgba(120,30,80,0.12)"; c.lineWidth = 0.8; c.stroke();
    c.restore();
  }
  function peony(c, x, y, r, rnd, tone) {
    var warna = tone === 1
      ? [["#FFE3EE", "#F2A8C6"], ["#F9C4D8", "#DE7EA8"], ["#F0A2C2", "#C95A8C"], ["#E48AB0", "#B23E78"]]
      : [["#FFD9E8", "#F08FB5"], ["#FBB3CF", "#DB6A99"], ["#F29AC0", "#C24E85"], ["#E57FAC", "#A8336F"]];
    c.save();
    c.shadowColor = "rgba(50,10,60,0.35)"; c.shadowBlur = r * 0.35; c.shadowOffsetY = r * 0.12;
    var ring = [[10, 1, 0.5], [9, 0.8, 0.5], [8, 0.6, 0.55], [7, 0.42, 0.6]];
    for (var k = 0; k < ring.length; k++) {
      var n = ring[k][0], off = rnd() * TAU;
      for (var i = 0; i < n; i++) {
        var a = off + (i / n) * TAU + (rnd() - 0.5) * 0.25;
        kelopak(c, x, y, r * ring[k][1] * (0.9 + rnd() * 0.2), r * ring[k][2], a, warna[k][0], warna[k][1]);
      }
      c.shadowColor = "transparent";
    }
    var g = c.createRadialGradient(x, y, 0, x, y, r * 0.22);
    g.addColorStop(0, "#F8D77A"); g.addColorStop(1, "rgba(220,120,140,0)");
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r * 0.22, 0, TAU); c.fill();
    c.restore();
  }
  function bungaKecil(c, x, y, r, n, warna, tengah, rnd) {
    var off = rnd() * TAU;
    c.save(); c.shadowColor = "rgba(40,10,60,0.3)"; c.shadowBlur = r * 0.3;
    for (var i = 0; i < n; i++) kelopak(c, x, y, r, r * 0.3, off + (i / n) * TAU, warna[0], warna[1]);
    c.restore();
    var g = c.createRadialGradient(x, y, 0, x, y, r * 0.24);
    g.addColorStop(0, tengah); g.addColorStop(1, "rgba(255,200,60,0.2)");
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r * 0.24, 0, TAU); c.fill();
  }
  function daunHijau(c, x, y, pj, sdt, terang) {
    c.save(); c.translate(x, y); c.rotate(sdt);
    var g = c.createLinearGradient(0, 0, 0, -pj);
    g.addColorStop(0, terang ? "#3E6A3A" : "#233A2A"); g.addColorStop(1, terang ? "#7FA860" : "#3F6240");
    c.fillStyle = g;
    c.beginPath(); c.moveTo(0, 0);
    c.bezierCurveTo(pj * 0.38, -pj * 0.25, pj * 0.3, -pj * 0.8, 0, -pj);
    c.bezierCurveTo(-pj * 0.3, -pj * 0.8, -pj * 0.38, -pj * 0.25, 0, 0); c.fill();
    c.strokeStyle = "rgba(220,240,200,0.25)"; c.lineWidth = 1; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -pj * 0.9); c.stroke();
    c.restore();
  }
  function lavender(c, x, y, tinggi, rnd) {
    c.strokeStyle = "#4F6B3F"; c.lineWidth = Math.max(1, tinggi * 0.012);
    c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + (rnd() - 0.5) * tinggi * 0.15, y - tinggi * 0.5, x + (rnd() - 0.5) * tinggi * 0.1, y - tinggi); c.stroke();
    for (var i = 0; i < 20; i++) {
      var t = 0.45 + (i / 20) * 0.55;
      var yy = y - tinggi * t, lebar = tinggi * 0.05 * (1.1 - t * 0.6);
      for (var s = -1; s <= 1; s += 2) {
        c.fillStyle = (i % 3 === 0) ? "#B59AE6" : "#8F76D2";
        c.beginPath(); c.ellipse(x + s * lebar * 0.6, yy, lebar * 0.8, lebar * 0.55, s * 0.5, 0, TAU); c.fill();
      }
    }
  }

  function buatLatar(W, H, dpr) {
    var rnd = benih(20261212);
    var cv = buatKanvas(W * dpr, H * dpr), c = cv.getContext("2d");
    c.scale(dpr, dpr);
    var u = Math.max(W * 0.7, H) / 900;
    var sx = 0.54 * W, sy = 0.4 * H;      // pusat cahaya senja

    var foto = ASET.siap;
    /* langit */
    if (foto) {
      c.fillStyle = "#B79BB3"; c.fillRect(0, 0, W, H);
      var lk = ASET.langit, sw = lk.naturalWidth, sh = Math.min(lk.naturalHeight, sw / (W / (H * 0.76)));
      var sy0 = Math.max(0, Math.min(lk.naturalHeight - sh, lk.naturalHeight * 0.58 - sh / 2));
      c.imageSmoothingQuality = "high";
      c.drawImage(lk, 0, sy0, sw, sh, 0, 0, W, H * 0.76);
      var lm = c.createLinearGradient(0, H * 0.7, 0, H * 0.8);
      lm.addColorStop(0, "rgba(183,155,179,0)"); lm.addColorStop(1, "rgba(183,155,179,1)");
      c.fillStyle = lm; c.fillRect(0, H * 0.7, W, H * 0.1);
    }
    var g = c.createLinearGradient(0, 0, 0, H * 0.66);
    g.addColorStop(0, "#65589A"); g.addColorStop(0.26, "#9479B2"); g.addColorStop(0.46, "#D49DC0");
    g.addColorStop(0.62, "#F2BDAA"); g.addColorStop(0.8, "#F8D6B0"); g.addColorStop(1, "#B79BB3");
    if (!foto) { c.fillStyle = g; c.fillRect(0, 0, W, H); }
    var sg = c.createRadialGradient(sx, sy, 0, sx, sy, W * 0.55);
    sg.addColorStop(0, "rgba(255,226,170,0.95)"); sg.addColorStop(0.3, "rgba(255,200,160,0.5)"); sg.addColorStop(1, "rgba(255,190,170,0)");
    if (!foto) { c.fillStyle = sg; c.fillRect(0, 0, W, H); }

    /* awan (noise berskala kecil lalu diperbesar = lembut) */
    var cw = Math.ceil(W / 4), ch = Math.ceil(H * 0.62 / 4), awan = buatKanvas(cw, ch), ac = awan.getContext("2d");
    var im = ac.createImageData(cw, ch), d = im.data;
    for (var y = 0; y < ch; y++) {
      for (var x = 0; x < cw; x++) {
        var n = fbm(x / cw * 3.2 + 3.1, y / ch * 6.5 + 1.7);
        var a = Math.pow(Math.max(0, (n - 0.46) / 0.4), 1.3);
        var dx = (x * 4 - sx) / W, dy = (y * 4 - sy) / H, dekat = Math.max(0, 1 - Math.hypot(dx * 1.1, dy * 1.8) * 1.4);
        var i = (y * cw + x) * 4;
        d[i] = 190 + 62 * dekat; d[i + 1] = 140 + 70 * dekat; d[i + 2] = 190 + 18 * dekat;
        d[i + 3] = Math.min(255, a * 210 * (0.55 + 0.45 * Math.min(1, y / (ch * 0.35))));
      }
    }
    ac.putImageData(im, 0, 0);
    c.imageSmoothingEnabled = true; c.imageSmoothingQuality = "high";
    if (!foto) c.drawImage(awan, 0, 0, W, H * 0.62);

    /* pohon jauh & kabut (lapisan resolusi rendah → otomatis buram) */
    function lapisKecil(skala, fn) {
      var lk = buatKanvas(W / skala, H / skala), lc = lk.getContext("2d");
      lc.scale(1 / skala, 1 / skala); fn(lc);
      c.drawImage(lk, 0, 0, W, H);
    }
    lapisKecil(7, function (lc) {
      var tajuk = [[0.02, 0.38, 0.2, 0.2], [0.16, 0.3, 0.16, 0.2], [0.3, 0.45, 0.14, 0.1], [0.42, 0.42, 0.16, 0.09],
                   [0.62, 0.43, 0.15, 0.1], [0.76, 0.34, 0.18, 0.18], [0.92, 0.4, 0.18, 0.22], [0.5, 0.47, 0.3, 0.06]];
      tajuk.forEach(function (t, k) {
        for (var i = 0; i < 40; i++) {
          var px = (t[0] + (rnd() - 0.5) * t[2]) * W, py = (t[1] + (rnd() - 0.5) * t[3]) * H, rr = (0.025 + rnd() * 0.04) * W;
          lc.fillStyle = k % 2 ? "rgba(122,92,150,0.42)" : "rgba(104,78,138,0.5)";
          lc.beginPath(); lc.arc(px, py, rr, 0, TAU); lc.fill();
        }
      });
    });
    var kb = c.createLinearGradient(0, H * 0.42, 0, H * 0.72);
    kb.addColorStop(0, "rgba(246,214,228,0)"); kb.addColorStop(0.45, "rgba(244,212,226,0.55)"); kb.addColorStop(1, "rgba(220,190,214,0.2)");
    c.fillStyle = kb; c.fillRect(0, H * 0.42, W, H * 0.3);

    /* dahan & daun di pojok atas (agak tajam) */
    function dahan(x0, y0, x1, y1, x2, y2, tebal, daunN, jangkau) {
      c.strokeStyle = "#2F3B2E"; c.lineWidth = tebal; c.lineCap = "round";
      c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(x1, y1, x2, y2); c.stroke();
      for (var i = 0; i < daunN; i++) {
        var t = rnd(), px = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * x1 + t * t * x2, py = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * y1 + t * t * y2;
        var ox = px + (rnd() - 0.5) * jangkau, oy = py + (rnd() - 0.3) * jangkau;
        c.fillStyle = rnd() > 0.5 ? "#3A5236" : "#4D6C42";
        c.globalAlpha = 0.85;
        c.beginPath(); c.ellipse(ox, oy, 15 * u, 7 * u, rnd() * TAU, 0, TAU); c.fill();
      }
      c.globalAlpha = 1;
    }
    if (!foto) dahan(-20, H * 0.12, W * 0.12, H * 0.02, W * 0.28, H * 0.1, 7 * u, 90, 120 * u);
    if (!foto) dahan(-10, H * 0.3, W * 0.06, H * 0.22, W * 0.18, H * 0.27, 4 * u, 40, 90 * u);
    if (!foto) dahan(W * 1.02, H * 0.2, W * 0.9, H * 0.12, W * 0.78, H * 0.2, 6 * u, 90, 110 * u);
    // lampu gantung hangat
    for (var l = 0; l < 14; l++) {
      var lx = W * (0.78 + rnd() * 0.2), ly = H * (0.14 + rnd() * 0.36), lr = (3 + rnd() * 5) * u;
      var lg = c.createRadialGradient(lx, ly, 0, lx, ly, lr * 4);
      lg.addColorStop(0, "rgba(255,230,160,0.95)"); lg.addColorStop(0.3, "rgba(255,200,110,0.4)"); lg.addColorStop(1, "rgba(255,190,100,0)");
      c.fillStyle = lg; c.beginPath(); c.arc(lx, ly, lr * 4, 0, TAU); c.fill();
    }

    /* semak gelap & bunga buram (bokeh) */
    var dasar = c.createLinearGradient(0, H * 0.58, 0, H);
    dasar.addColorStop(0, "rgba(40,44,52,0)"); dasar.addColorStop(0.35, "rgba(40,50,44,0.72)"); dasar.addColorStop(1, "rgba(22,28,24,0.97)");
    c.fillStyle = dasar; c.fillRect(0, H * 0.58, W, H * 0.42);
    lapisKecil(5, function (lc) {
      var w = ["#3B5A34", "#4F7040", "#2F4A30", "#62804A"];
      for (var i = 0; i < 120; i++) {
        lc.fillStyle = w[i % 4]; lc.globalAlpha = 0.8;
        lc.beginPath(); lc.ellipse(rnd() * W, (0.62 + rnd() * 0.3) * H, (20 + rnd() * 40) * u, (12 + rnd() * 25) * u, rnd(), 0, TAU); lc.fill();
      }
      var b = ["#E88DBA", "#C77BD0", "#7C8DE6", "#F6B2CF", "#A58CE8"];
      for (i = 0; i < 70; i++) {
        lc.fillStyle = b[i % 5]; lc.globalAlpha = 0.75;
        lc.beginPath(); lc.arc(rnd() * W, (0.6 + rnd() * 0.26) * H, (7 + rnd() * 14) * u, 0, TAU); lc.fill();
      }
    });
    if (!foto) {
    // jalan setapak yang bercahaya
    var jl = c.createLinearGradient(0, H * 0.66, 0, H);
    jl.addColorStop(0, "rgba(255,214,176,0.22)"); jl.addColorStop(1, "rgba(150,120,110,0.1)");
    c.fillStyle = jl;
    c.beginPath(); c.moveTo(W * 0.47, H * 0.66); c.bezierCurveTo(W * 0.5, H * 0.78, W * 0.4, H * 0.88, W * 0.44, H); c.lineTo(W * 0.64, H);
    c.bezierCurveTo(W * 0.6, H * 0.86, W * 0.56, H * 0.76, W * 0.54, H * 0.66); c.closePath(); c.fill();

    /* batu berlumut */
    function batu(x, y, rx, ry) {
      var bg = c.createRadialGradient(x - rx * 0.2, y - ry * 0.5, 1, x, y, rx);
      bg.addColorStop(0, "#7A7468"); bg.addColorStop(1, "#38342F");
      c.fillStyle = bg; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fill();
      c.fillStyle = "rgba(96,140,64,0.85)";
      c.beginPath(); c.ellipse(x, y - ry * 0.45, rx * 0.92, ry * 0.5, 0, Math.PI, TAU); c.fill();
    }
    batu(W * 0.84, H * 0.84, 90 * u, 48 * u); batu(W * 0.67, H * 0.93, 70 * u, 34 * u); batu(W * 0.08, H * 0.82, 60 * u, 34 * u);

    /* bunga latar tengah (sedikit buram dengan bayangan lembut) */
    function tumpuk(daftar) {
      daftar.sort(function (a, b) { return a.y - b.y; });
      daftar.forEach(function (f) { f.gambar(); });
    }
    var F = [];
    function tambah(y, fn) { F.push({ y: y, gambar: fn }); }
    var ras = function () { return rnd(); };
    // lavender
    [[0.03, 0.96, 0.34], [0.12, 0.8, 0.3], [0.9, 0.72, 0.28], [0.97, 0.86, 0.36], [0.74, 0.78, 0.25], [0.26, 0.76, 0.22], [0.58, 0.72, 0.18]].forEach(function (p) {
      tambah(p[1], function () { lavender(c, p[0] * W, p[1] * H + 10 * u, p[2] * H, ras); });
    });
    // daun
    for (var i = 0; i < 24; i++) {
      (function () {
        var px = rnd() * W, py = (0.8 + rnd() * 0.22) * H, pj = (34 + rnd() * 50) * u, sd = (rnd() - 0.5) * 2.4, tr = rnd() > 0.5;
        tambah(py - 5, function () { daunHijau(c, px, py, pj, sd, tr); });
      })();
    }
    // bunga biru
    [[0.05, 0.74], [0.16, 0.9], [0.72, 0.82], [0.9, 0.78], [0.34, 0.96], [0.82, 0.96], [0.58, 0.98], [0.04, 0.6], [0.95, 0.62]].forEach(function (p) {
      tambah(p[1], function () { bungaKecil(c, p[0] * W, p[1] * H, (26 + rnd() * 14) * u, 8, ["#B8C8FF", "#5A74DC"], "#F7E58A", ras); });
    });
    // aster / daisy putih
    [[0.2, 0.97], [0.46, 0.99], [0.64, 0.96], [0.92, 0.92], [0.28, 0.88], [0.55, 0.86]].forEach(function (p) {
      tambah(p[1], function () { bungaKecil(c, p[0] * W, p[1] * H, (22 + rnd() * 14) * u, 14, ["#FFFFFF", "#F0D8E8"], "#F6C846", ras); });
    });
    // peony besar
    [[0.07, 0.93, 100, 0], [0.2, 0.86, 70, 1], [0.12, 0.74, 52, 0], [0.9, 0.9, 94, 1], [0.78, 0.97, 74, 0], [0.94, 0.72, 56, 1], [0.33, 1.0, 66, 1], [0.7, 0.86, 44, 0]].forEach(function (p) {
      tambah(p[1] + 0.02, function () { peony(c, p[0] * W, p[1] * H, p[2] * u, ras, p[3]); });
    });
    tumpuk(F);
    } else {
    /* ---- mode foto: elemen dari gambar yang dikirim, diberi tone senja ---- */
    var hp = W < 640;
    function taruh(img, cx, dasar, tinggi, o) {
      o = o || {};
      var keep = o.potong || 1;
      var w = tinggi * img.naturalWidth / img.naturalHeight, h = tinggi * keep;
      var tw = Math.max(2, Math.round(w * dpr)), th = Math.max(2, Math.round(h * dpr));
      var t = buatKanvas(tw, th), tc = t.getContext("2d");
      tc.drawImage(img, 0, 0, img.naturalWidth, img.naturalHeight * keep, 0, 0, tw, th);
      if (o.pudarAtas || o.pudarBawah) {
        tc.globalCompositeOperation = "destination-in";
        var pm = tc.createLinearGradient(0, 0, 0, th);
        pm.addColorStop(0, o.pudarAtas ? "rgba(0,0,0,0)" : "rgba(0,0,0,1)");
        if (o.pudarAtas) pm.addColorStop(o.pudarAtas, "rgba(0,0,0,1)");
        if (o.pudarBawah) pm.addColorStop(1 - o.pudarBawah, "rgba(0,0,0,1)");
        pm.addColorStop(1, o.pudarBawah ? "rgba(0,0,0,0)" : "rgba(0,0,0,1)");
        tc.fillStyle = pm; tc.fillRect(0, 0, tw, th); tc.globalCompositeOperation = "source-over";
      }
      if (o.pudarSisi) {
        tc.globalCompositeOperation = "destination-in";
        var ps = tc.createLinearGradient(0, 0, tw, 0);
        ps.addColorStop(0, "rgba(0,0,0,0)"); ps.addColorStop(o.pudarSisi, "rgba(0,0,0,1)");
        ps.addColorStop(1 - o.pudarSisi, "rgba(0,0,0,1)"); ps.addColorStop(1, "rgba(0,0,0,0)");
        tc.fillStyle = ps; tc.fillRect(0, 0, tw, th); tc.globalCompositeOperation = "source-over";
      }
      if (o.kabut) {
        tc.globalCompositeOperation = "source-atop";
        var gg = tc.createLinearGradient(0, 0, 0, th);
        gg.addColorStop(0, "rgba(255,205,228," + (o.kabut * 0.45) + ")"); gg.addColorStop(1, "rgba(214,176,222," + o.kabut + ")");
        tc.fillStyle = gg; tc.fillRect(0, 0, tw, th); tc.globalCompositeOperation = "source-over";
      }
      var src = t;
      if (o.buram) { var sm = buatKanvas(tw / o.buram, th / o.buram); sm.getContext("2d").drawImage(t, 0, 0, sm.width, sm.height); src = sm; }
      if (o.kembali) return { k: src, x: cx - w / 2, y: o.atas ? dasar : dasar - h, w: w, h: h, tw: tw, th: th };
      c.save(); c.translate(cx, dasar); if (o.balik) c.scale(-1, 1);
      c.drawImage(src, -w / 2, o.atas ? 0 : -h, w, h); c.restore();
    }
    function kabutBawah(y0, y1, a) {
      var kg = c.createLinearGradient(0, y0, 0, y1);
      kg.addColorStop(0, "rgba(236,200,228,0)"); kg.addColorStop(0.5, "rgba(236,200,228," + a + ")"); kg.addColorStop(1, "rgba(236,200,228,0)");
      c.fillStyle = kg; c.fillRect(0, y0, W, y1 - y0);
    }
    // hutan di kiri-kanan air terjun, dari yang jauh (berkabut) sampai yang dekat
    taruh(ASET.tinta, W * (hp ? 0.4 : 0.41), H * 0.74, H * (hp ? 0.3 : 0.42), { kabut: 0.5, buram: 1.6 });
    taruh(ASET.beringin, W * (hp ? 0.6 : 0.6), H * 0.76, H * (hp ? 0.32 : 0.46), { kabut: 0.45, buram: 1.6, pudarSisi: 0.08 });
    taruh(ASET.oak, W * (hp ? 0.27 : 0.27), H * 0.84, H * (hp ? 0.38 : 0.6), { kabut: 0.22, buram: 1.3 });
    taruh(ASET.oak, W * (hp ? 0.73 : 0.74), H * 0.82, H * (hp ? 0.36 : 0.56), { kabut: 0.24, buram: 1.3, balik: true });
    // pohon willow (kiri) & pohon bonsai (kanan), agak berkabut supaya terasa jauh
    taruh(ASET.willow, hp ? W * 0.12 : W * 0.13, H * 0.86, H * (hp ? 0.5 : 0.74), { kabut: 0.22, buram: 1.5 });
    taruh(ASET.pohon, hp ? W * 0.93 : W * 0.9, H * 0.84, H * (hp ? 0.56 : 0.84), { kabut: 0.2, buram: 1.4 });
    kabutBawah(H * 0.58, H * 0.86, hp ? 0.22 : 0.38);
    // lapisan A (langit sampai pohon) disimpan; air terjun & sungai digambar bergerak di atasnya
    var latarA = buatKanvas(cv.width, cv.height); latarA.getContext("2d").drawImage(cv, 0, 0);
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); c.restore();
    var hR = H * (hp ? 0.3 : 0.4), wR = hR * ASET.sungai.naturalWidth / ASET.sungai.naturalHeight;
    var leherX = W * 0.5 - wR / 2 + 0.55 * wR, leherY = H + 10 - hR + 0.1 * hR;
    var tF = H * (hp ? 0.38 : 0.6), wF = tF * ASET.air.naturalWidth / ASET.air.naturalHeight, keep = 0.76;
    var spAir = taruh(ASET.air, leherX + (0.5 - 0.47) * wF, leherY - 0.62 * tF + tF * keep, tF, { kabut: 0.03, potong: keep, pudarBawah: 0.3, kembali: true });
    var spSungai = taruh(ASET.sungai, W * 0.5, H + 10, hR, { kabut: 0.2, pudarAtas: 0.3, kembali: true });
    var mk = buatKanvas(spAir.tw, spAir.th);
    mk.getContext("2d").drawImage(ASET.airMasker, 0, 0, ASET.airMasker.naturalWidth, ASET.airMasker.naturalHeight * keep, 0, 0, spAir.tw, spAir.th);
    var aliran = { air: spAir, sungai: spSungai, masker: mk, leherX: leherX, leherY: leherY, hR: hR, wF: wF,
      tmpAir: buatKanvas(spAir.tw, spAir.th), tmpSungai: buatKanvas(spSungai.tw, spSungai.th) };
    aliran.polaJatuh = aliran.tmpAir.getContext("2d").createPattern(polaJatuh, "repeat");
    aliran.polaAlir = aliran.tmpSungai.getContext("2d").createPattern(polaAlir, "repeat");
    // hamparan bunga di depan (foto), pudar ke atas
    var bf = ASET.bunga, band = H * 0.3, sk = W / bf.naturalWidth, srcH = Math.min(bf.naturalHeight, band / sk);
    var bt = buatKanvas(W * dpr, band * dpr), btc = bt.getContext("2d");
    btc.drawImage(bf, 0, bf.naturalHeight - srcH, bf.naturalWidth, srcH, 0, 0, bt.width, bt.height);
    btc.globalCompositeOperation = "destination-in";
    var bm = btc.createLinearGradient(0, 0, 0, bt.height);
    bm.addColorStop(0, "rgba(0,0,0,0)"); bm.addColorStop(0.55, "rgba(0,0,0,1)"); bm.addColorStop(1, "rgba(0,0,0,1)");
    btc.fillStyle = bm; btc.fillRect(0, 0, bt.width, bt.height);
    c.drawImage(bt, 0, H - band, W, band);
    // batu berbunga di kiri & kanan, jamur di dekat sungai
    var wb = Math.max(W * 0.28, 230), tb = wb * ASET.batu.naturalHeight / ASET.batu.naturalWidth;
    taruh(ASET.batu, W * 0.16, H + 12, tb, {});
    taruh(ASET.batu, W * 0.87, H + 10, tb * 0.8, { balik: true });
    taruh(ASET.jamur, hp ? W * 0.62 : W * 0.7, H * 0.985, H * (hp ? 0.2 : 0.27), {});
    }

    /* vinyet */
    var v = c.createRadialGradient(W / 2, H * 0.45, Math.min(W, H) * 0.35, W / 2, H * 0.45, Math.max(W, H) * 0.85);
    v.addColorStop(0, "rgba(40,20,70,0)"); v.addColorStop(1, "rgba(40,20,70,0.42)");
    c.fillStyle = v; c.fillRect(0, 0, W, H);
    if (foto) { cv.dasar = latarA; cv.aliran = aliran; }
    return cv;
  }

  /* ================= DUNIA (satu kanvas) ================= */
  function Dunia(cv, opsi) {
    var self = this;
    this.cv = cv; this.ctx = cv.getContext("2d");
    this.hero = !!opsi.hero; this.el = opsi.el;
    this.W = 0; this.H = 0; this.dpr = 1; this.skala = 1;
    this.kupu = []; this.kunang = []; this.percik = []; this.cahaya = []; this.kabut = [];
    this.ptr = { x: -999, y: -999, aktif: false, tLepas: 0, jx: -999, jy: -999 };
    this.malam = 0; this.malamTarget = 0; this.waktu = 0; this.latar = null;
    this.jumlahKupu = opsi.jumlahKupu; this.jumlahKunang = opsi.jumlahKunang; this.skalaKupu = opsi.skalaKupu || 1;
    this.chips = opsi.chips || []; this.ukChip = [];
  }

  function Kupu(dunia, i, pemimpin) {
    this.d = dunia; this.pemimpin = pemimpin;
    var r = Math.random();
    this.pal = pemimpin ? (i % 2 ? "fungu" : "fbiru") : (r < 0.5 ? "fbiru" : "fungu"); this.hadap = Math.random() < 0.5 ? 1 : -1; this.sh = 40;
    this.s = (pemimpin ? acak(1.05, 1.25) : acak(0.55, 1.0)) * dunia.skalaKupu;
    this.x = acak(0.1, 0.9) * dunia.W; this.y = acak(0.12, 0.78) * dunia.H;
    this.th = acak(0, TAU); this.turn = 0; this.kec = 30; this.phase = acak(0, TAU);
    this.meluncur = false; this.tg = acak(0.3, 1.5); this.panik = 0; this.t = acak(0, 10); this.tenang = false;
  }
  Kupu.prototype.gerak = function (dt) {
    var d = this.d, sk = d.skala;
    this.t += dt; this.tg -= dt;
    if (this.tg < 0) { this.meluncur = !this.meluncur; this.tg = this.meluncur ? acak(0.5, 1.3) : acak(0.9, 2.4); }
    this.turn += acak(-1, 1) * dt * 7; this.turn = batas(this.turn, -2, 2); this.turn *= 1 - dt * 1.4;
    var dasar = (this.pemimpin ? 26 : 46) * sk * (0.6 + this.s * 0.4);
    var target = dasar * (this.meluncur ? 1.25 : 0.85);

    var m = 60 * sk, px = 0, py = 0;
    if (this.x < m) px += 1; if (this.x > d.W - m) px -= 1; if (this.y < m) py += 1; if (this.y > d.H - m * 1.6) py -= 1;
    if (px || py) this.th += selisih(this.th, Math.atan2(py, px)) * Math.min(1, dt * 2.4);

    if (d.hero && d.ptr.aktif) {
      var dx = d.ptr.x - this.x, dy = d.ptr.y - this.y, jr = Math.hypot(dx, dy), ang = Math.atan2(dy, dx);
      if (jr < 260 * sk && jr > 90 * sk) this.th += selisih(this.th, ang) * Math.min(1, dt * 1.6);
      else if (jr <= 90 * sk) this.th += selisih(this.th, ang + Math.PI * 0.5) * Math.min(1, dt * 3);
    }
    for (var a = 0; a < d.cahaya.length; a++) {
      var c = d.cahaya[a], ax = c.x - this.x, ay = c.y - this.y, ar = Math.hypot(ax, ay);
      if (ar < 380 * sk) {
        var sdt = Math.atan2(ay, ax) + (ar < 70 * sk ? Math.PI * 0.5 : 0);
        this.th += selisih(this.th, sdt) * Math.min(1, dt * 2.2);
        target *= 0.9;
      }
    }
    var kt = d.kotak;
    if (this.pemimpin && kt && this.x > kt.x0 && this.x < kt.x1 && this.y > kt.y0 && this.y < kt.y1) {
      // keluar lewat sisi terdekat
      var jl = this.x - kt.x0, jr2 = kt.x1 - this.x, jat = this.y - kt.y0, jb = kt.y1 - this.y, mn = Math.min(jl, jr2, jat, jb);
      var tj = mn === jl ? Math.PI : mn === jr2 ? 0 : mn === jat ? -Math.PI / 2 : Math.PI / 2;
      this.th += selisih(this.th, tj) * Math.min(1, dt * 5);
      target *= 1.3;
    } else if (this.pemimpin && kt && this.y > kt.y0 - 60 && this.y < kt.y1 + 60 && this.x > kt.x0 - 60 && this.x < kt.x1 + 60) {
      var cx = (kt.x0 + kt.x1) / 2, cy = (kt.y0 + kt.y1) / 2;
      this.th += selisih(this.th, Math.atan2(this.y - cy, this.x - cx)) * Math.min(1, dt * 1.2);
    }
    if (this.panik > 0) { this.panik -= dt; target *= 1 + this.panik * 1.8; }
    if (this.tenang) target *= 0.3;
    this.th += this.turn * dt * (this.pemimpin ? 0.45 : 1);
    this.kec += (target - this.kec) * Math.min(1, dt * 2.4);
    this.x += Math.cos(this.th) * this.kec * dt;
    this.y += Math.sin(this.th) * this.kec * dt + Math.sin(this.t * 2.3 + this.s * 9) * 14 * sk * dt;
    this.phase += dt * (this.meluncur ? 3.2 : 12 + this.kec / 14);
    var arah = Math.cos(this.th) >= 0 ? 1 : -1; this.hadap += (arah - this.hadap) * Math.min(1, dt * 5);
    if (d.hero && this.pemimpin && Math.random() < dt * 5) {
      d.percik.push({ x: this.x - Math.cos(this.th) * 6, y: this.y, vx: acak(-8, 8), vy: acak(4, 16), umur: 0, maks: acak(0.9, 1.8), r: acak(1.2, 2.6) * sk });
    }
  };
  Kupu.prototype.gambarFoto = function (c, f) {
    var d = this.d, lebar = (this.pal === "fbiru" ? 70 : 90) * this.s * d.skala, tinggi = lebar * f.img.naturalHeight / f.img.naturalWidth;
    var buka = 0.5 + 0.5 * Math.cos(this.phase);
    var sx = this.meluncur ? 0.82 + 0.18 * buka : 0.34 + 0.66 * buka;
    var kuat = 1 + d.malam * 0.9;
    this.sh = tinggi * 0.5;
    // cahaya lembut di belakang
    var gx = this.x - this.hadap * lebar * 0.1, gr = Math.max(lebar, tinggi) * 0.95;
    c.globalCompositeOperation = "lighter";
    c.globalAlpha = Math.min(1, 0.7 * (0.6 + 0.4 * sx) * kuat);
    c.drawImage(cahaya[this.pal], gx - gr, this.y - gr, gr * 2, gr * 2);
    c.globalCompositeOperation = "source-over"; c.globalAlpha = 1;
    var tanda = this.hadap >= 0 ? 1 : -1;
    c.save();
    c.translate(this.x, this.y);
    c.rotate(0.3 * Math.sin(this.th) * tanda + Math.sin(this.phase) * 0.05);
    c.scale(this.hadap * sx, 1);
    c.drawImage(f.img, -f.ax * lebar, -f.ay * tinggi, lebar, tinggi);
    c.restore();
  };
  Kupu.prototype.gambar = function (c) {
    var fo = FOTO[this.pal];
    if (fo) {
      if (fo.ok) { this.gambarFoto(c, fo); return; }
      if (!fo.gagal) return;            // masih memuat: tunggu
      this.pal = this.pal === "fbiru" ? "biru" : "pink";   // gambar gagal dimuat: pakai gambar cadangan
    }
    var d = this.d, R = 54 * this.s * d.skala, spr = sayap[this.pal];
    var a1 = this.meluncur ? 0.88 + 0.12 * Math.cos(this.phase) : 0.5 + 0.5 * Math.cos(this.phase);
    var a2 = this.meluncur ? 0.88 + 0.12 * Math.cos(this.phase - 0.5) : 0.5 + 0.5 * Math.cos(this.phase - 0.55);
    var sy1 = 0.3 + 0.7 * a1, sy2 = 0.3 + 0.7 * a2;
    var kuat = 1 + d.malam * 0.9;

    // cahaya lembut di sekeliling
    c.globalCompositeOperation = "lighter";
    c.globalAlpha = Math.min(1, (0.95 * (0.55 + 0.45 * sy1) * kuat));
    c.drawImage(cahaya[this.pal], this.x - R * 2.1, this.y - R * 2.1, R * 4.2, R * 4.2);
    c.globalCompositeOperation = "source-over";
    c.globalAlpha = 1;

    c.save(); c.translate(this.x, this.y); c.rotate(this.th);
    // bayangan tipis di bawah sayap
    c.save(); c.scale(1, sy2); c.drawImage(spr.belakang, -R, -R, R * 2, R * 2); c.restore();
    c.save(); c.scale(1, sy1); c.drawImage(spr.depan, -R, -R, R * 2, R * 2); c.restore();
    // badan
    c.fillStyle = "#3A2A1E";
    c.beginPath(); c.ellipse(-R * 0.1, 0, R * 0.4, R * 0.038, 0, 0, TAU); c.fill();
    c.beginPath(); c.arc(R * 0.32, 0, R * 0.05, 0, TAU); c.fill();
    c.strokeStyle = "#3A2A1E"; c.lineWidth = Math.max(0.6, R * 0.018); c.lineCap = "round";
    c.beginPath(); c.moveTo(R * 0.36, -R * 0.02); c.quadraticCurveTo(R * 0.55, -R * 0.12, R * 0.66, -R * 0.2);
    c.moveTo(R * 0.36, R * 0.02); c.quadraticCurveTo(R * 0.55, R * 0.12, R * 0.66, R * 0.2); c.stroke();
    c.restore();
  };

  Dunia.prototype.ukur = function (lebar, tinggi) {
    var W = Math.max(280, Math.round(lebar)), H = Math.max(200, Math.round(tinggi));
    var lama = this.W; this.W = W; this.H = H;
    this.dpr = Math.min(window.devicePixelRatio || 1, this.hero ? 2 : 1.5);
    this.cv.width = Math.round(W * this.dpr); this.cv.height = Math.round(H * this.dpr);
    this.skala = batas(Math.sqrt(W * H) / 650, 0.75, 1.4);
    if (this.hero) this.latar = buatLatar(W, H, this.dpr);
    if (!this.kupu.length) {
      var n = W < 640 ? Math.round(this.jumlahKupu * 0.65) : this.jumlahKupu, nPem = this.chips.length;
      for (var i = 0; i < n; i++) this.kupu.push(new Kupu(this, i, i < nPem));
      var nk = W < 640 ? Math.round(this.jumlahKunang * 0.6) : this.jumlahKunang;
      for (i = 0; i < nk; i++) this.kunang.push({ x: Math.random(), y: acak(0.25, 1), vx: acak(-6, 6), vy: acak(-5, 3), r: acak(1.6, 4.6), ph: acak(0, TAU), kec: acak(0.6, 1.8) });
      for (i = 0; i < 3; i++) this.kabut.push({ x: Math.random(), y: acak(0.45, 0.8), r: acak(0.35, 0.6), v: acak(4, 9) });
    } else if (lama) {
      var k = this; this.kupu.forEach(function (b) { b.x = batas(b.x, 20, k.W - 20); b.y = batas(b.y, 20, k.H - 20); });
    }
    this.ukurChip();
  };
  Dunia.prototype.bangunUlang = function () { if (!this.hero) return; this.latar = buatLatar(this.W, this.H, this.dpr); if (!jalan) this.lukis(); };
  Dunia.prototype.ukurChip = function () {
    this.ukChip = this.chips.map(function (c) { return { w: c.offsetWidth, h: c.offsetHeight }; });
    // kotak teks utama: kupu-kupu pembawa menu menghindar dari sini
    this.kotak = null;
    if (this.hero) {
      var h = this.el.getBoundingClientRect(), a = this.el.querySelector(".taman-kecil"), b = this.el.querySelector(".taman-aksi");
      if (a && b) {
        var ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect(), m = 36;
        var l = Math.min(ra.left, rb.left, this.el.querySelector(".taman-judul").getBoundingClientRect().left);
        var r = Math.max(ra.right, rb.right, this.el.querySelector(".taman-judul").getBoundingClientRect().right);
        this.kotak = { x0: l - h.left - m, x1: r - h.left + m, y0: ra.top - h.top - m, y1: rb.bottom - h.top + m };
      }
    }
  };

  Dunia.prototype.perbarui = function (dt) {
    var i, d = this;
    this.waktu += dt;
    this.malam += (this.malamTarget - this.malam) * Math.min(1, dt * 3);
    if (Math.abs(this.malamTarget - this.malam) < 0.003) this.malam = this.malamTarget;
    if (this.ptr.aktif && this.ptr.tLepas && this.waktu - this.ptr.tLepas > 1.5) { this.ptr.aktif = false; this.ptr.tLepas = 0; }
    for (i = 0; i < this.kupu.length; i++) this.kupu[i].gerak(dt);
    for (i = 0; i < this.kunang.length; i++) {
      var f = this.kunang[i];
      f.ph += dt * f.kec; f.vx += acak(-1, 1) * dt * 8; f.vy += acak(-1, 1) * dt * 8;
      f.vx = batas(f.vx, -9, 9); f.vy = batas(f.vy, -8, 6);
      f.x += f.vx * dt / this.W; f.y += f.vy * dt / this.H;
      if (f.x < -0.02) f.x = 1.02; if (f.x > 1.02) f.x = -0.02; if (f.y < 0.2) f.y = 1; if (f.y > 1.02) f.y = 0.25;
    }
    for (i = this.percik.length - 1; i >= 0; i--) {
      var p = this.percik[i]; p.umur += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 1 - dt * 0.8;
      if (p.umur > p.maks) this.percik.splice(i, 1);
    }
    for (i = this.cahaya.length - 1; i >= 0; i--) { this.cahaya[i].umur += dt; if (this.cahaya[i].umur > 6) this.cahaya.splice(i, 1); }
    for (i = 0; i < this.kabut.length; i++) { var kb = this.kabut[i]; kb.x += kb.v * dt / this.W; if (kb.x > 1.5) kb.x = -0.5; }
    if (this.hero) this.geserChip(dt);
  };

  Dunia.prototype.geserChip = function (dt) {
    if (!this.el.classList.contains("hidup")) return;
    for (var i = 0; i < this.chips.length; i++) {
      var k = this.kupu[i], u = this.ukChip[i] || { w: 80, h: 30 }, c = this.chips[i];
      var tx = batas(k.x - u.w / 2, 8, this.W - u.w - 8), ty = batas(k.y + (k.sh || 40) * 0.7 + 14, 8, this.H - u.h - 8);
      c._x = c._x === undefined ? tx : c._x + (tx - c._x) * Math.min(1, dt * 3.5);
      c._y = c._y === undefined ? ty : c._y + (ty - c._y) * Math.min(1, dt * 3.5);
      c.style.transform = "translate(" + c._x.toFixed(1) + "px," + c._y.toFixed(1) + "px)";
    }
  };

  /* latar + air yang mengalir */
  Dunia.prototype.lukisLatar = function (c) {
    var W = this.W, H = this.H, L = this.latar, al = L.aliran, t = this.waktu, dpr = this.dpr;
    if (!L.dasar || !al) { c.drawImage(L, 0, 0, W, H); return; }
    c.drawImage(L.dasar, 0, 0, W, H);

    /* air terjun: guratan putih jatuh ke bawah, hanya di bagian airnya */
    var A = al.air, tc = al.tmpAir.getContext("2d"), tw = A.tw, th = A.th;
    // bayangan lembut di belakang air terjun supaya airnya putih menonjol
    var bx = A.x + A.w * 0.5, by = A.y + A.h * 0.5, br = A.h * 0.5, bg = c.createRadialGradient(bx, by, 0, bx, by, br);
    bg.addColorStop(0, "rgba(56,40,90,0.34)"); bg.addColorStop(0.6, "rgba(56,40,90,0.16)"); bg.addColorStop(1, "rgba(56,40,90,0)");
    c.fillStyle = bg; c.fillRect(bx - br, by - br, br * 2, br * 2);
    c.drawImage(A.k, A.x, A.y, A.w, A.h);
    tc.globalCompositeOperation = "source-over"; tc.clearRect(0, 0, tw, th);
    tc.fillStyle = al.polaJatuh;
    tc.save(); tc.globalAlpha = 0.85; tc.translate(0, (t * 150 * dpr) % 256); tc.fillRect(0, -256, tw, th + 256); tc.restore();
    tc.save(); tc.globalAlpha = 0.55; tc.translate(37 * dpr, (t * 90 * dpr) % (256 * 0.7)); tc.scale(0.7, 0.7); tc.fillRect(-40, -256, tw / 0.7 + 80, th / 0.7 + 256); tc.restore();
    tc.globalCompositeOperation = "destination-in"; tc.drawImage(al.masker, 0, 0);
    tc.globalCompositeOperation = "source-over";
    c.globalCompositeOperation = "lighter"; c.globalAlpha = 0.55;
    c.drawImage(al.tmpAir, A.x, A.y, A.w, A.h);
    c.globalCompositeOperation = "source-over"; c.globalAlpha = 1;

    /* lapisan depan (bunga, batu, jamur, tanaman rambat) */
    c.drawImage(L, 0, 0, W, H);

    /* sungai: permukaan bergelombang + riak yang mengalir ke arah penonton */
    var S = al.sungai, sc = al.tmpSungai.getContext("2d"), sw = S.tw, sh = S.th, tebal = Math.max(2, Math.round(3 * dpr));
    sc.globalCompositeOperation = "source-over"; sc.clearRect(0, 0, sw, sh);
    for (var yy = 0; yy < sh; yy += tebal) {
      var dx = Math.sin(t * 1.7 + yy / dpr * 0.09) * 1.3 * dpr + Math.sin(t * 0.8 + yy / dpr * 0.03) * 1.2 * dpr;
      sc.drawImage(S.k, 0, yy, sw, tebal, dx, yy, sw, tebal);
    }
    sc.globalCompositeOperation = "source-atop"; sc.fillStyle = al.polaAlir;
    sc.save(); sc.globalAlpha = 0.4; sc.translate(Math.sin(t * 0.4) * 6 * dpr, (t * 46 * dpr) % 256); sc.fillRect(-20, -256, sw + 40, sh + 256); sc.restore();
    sc.save(); sc.globalAlpha = 0.26; sc.translate(30 * dpr, (t * 26 * dpr) % (256 * 1.6)); sc.scale(1.6, 1.6); sc.fillRect(-40, -256, sw / 1.6 + 80, sh / 1.6 + 256); sc.restore();
    sc.globalCompositeOperation = "source-over";
    c.drawImage(al.tmpSungai, S.x, S.y, S.w, S.h);

    /* kabut & percikan di tempat air terjun jatuh ke sungai */
    var r = al.hR * 0.55 * (1 + 0.05 * Math.sin(t * 2.3)), pg = c.createRadialGradient(al.leherX, al.leherY, 0, al.leherX, al.leherY, r);
    pg.addColorStop(0, "rgba(255,244,252," + (0.55 + 0.12 * Math.sin(t * 1.8)) + ")"); pg.addColorStop(0.45, "rgba(244,222,246,0.26)"); pg.addColorStop(1, "rgba(240,215,245,0)");
    c.fillStyle = pg; c.fillRect(al.leherX - r, al.leherY - r * 0.8, r * 2, r * 1.6);
    c.globalCompositeOperation = "lighter";
    for (var k = 0; k < 18; k++) {
      var ph = (t * 0.55 + k / 18) % 1, hs = Math.sin(k * 12.9898) * 43758.5453; hs -= Math.floor(hs);
      var px = al.leherX + (hs - 0.5) * al.wF * 0.34, py = al.leherY + 4 - Math.sin(ph * Math.PI * 0.9) * al.hR * 0.1, rp = (2 + hs * 3) * this.skala;
      c.globalAlpha = Math.sin(ph * Math.PI) * 0.75;
      c.drawImage(titikCahaya, px - rp, py - rp, rp * 2, rp * 2);
    }
    c.globalAlpha = 1; c.globalCompositeOperation = "source-over";
  };

  Dunia.prototype.lukis = function () {
    var c = this.ctx, W = this.W, H = this.H, i;
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    if (this.hero) {
      this.lukisLatar(c);
      // kabut yang melayang
      c.globalCompositeOperation = "lighter";
      for (i = 0; i < this.kabut.length; i++) {
        var kb = this.kabut[i], r = kb.r * W, g = c.createRadialGradient(kb.x * W, kb.y * H, 0, kb.x * W, kb.y * H, r);
        g.addColorStop(0, "rgba(255,214,236,0.1)"); g.addColorStop(1, "rgba(255,214,236,0)");
        c.fillStyle = g; c.fillRect(kb.x * W - r, kb.y * H - r, r * 2, r * 2);
      }
      c.globalCompositeOperation = "source-over";
      if (this.malam > 0.01) {
        var gm = c.createLinearGradient(0, 0, 0, H);
        gm.addColorStop(0, "rgba(14,10,46," + (0.72 * this.malam) + ")"); gm.addColorStop(1, "rgba(18,10,40," + (0.58 * this.malam) + ")");
        c.fillStyle = gm; c.fillRect(0, 0, W, H);
      }
    } else {
      c.clearRect(0, 0, W, H);
    }
    // kunang-kunang
    c.globalCompositeOperation = "lighter";
    var kuatM = this.hero ? 1 + this.malam * 0.9 : 1;
    for (i = 0; i < this.kunang.length; i++) {
      var f = this.kunang[i], al = (0.25 + 0.75 * Math.pow(0.5 + 0.5 * Math.sin(f.ph * 2.2), 2)) * (this.hero ? 0.95 : 0.6) * kuatM, rr = f.r * this.skala * 3.2;
      c.globalAlpha = Math.min(1, al);
      c.drawImage(titikCahaya, f.x * W - rr, f.y * H - rr, rr * 2, rr * 2);
    }
    // percikan serbuk sari
    for (i = 0; i < this.percik.length; i++) {
      var p = this.percik[i], t = 1 - p.umur / p.maks, rp = p.r * 3.4;
      c.globalAlpha = Math.max(0, t) * 0.9;
      c.drawImage(titikCahaya, p.x - rp, p.y - rp, rp * 2, rp * 2);
    }
    // cahaya yang kamu ketuk
    for (i = 0; i < this.cahaya.length; i++) {
      var h = this.cahaya[i], ft = h.umur < 0.4 ? h.umur / 0.4 : Math.max(0, 1 - (h.umur - 4.5) / 1.5), rg = (38 + Math.sin(h.umur * 4) * 4) * this.skala;
      c.globalAlpha = Math.min(1, ft) * 0.95;
      c.drawImage(titikCahaya, h.x - rg * 2.4, h.y - rg * 2.4, rg * 4.8, rg * 4.8);
    }
    c.globalAlpha = 1; c.globalCompositeOperation = "source-over";
    var urut = this.kupu.slice().sort(function (a, b) { return a.s - b.s; });
    var pudar = this.hero ? 1 : 0.72;
    c.globalAlpha = pudar;
    for (i = 0; i < urut.length; i++) urut[i].gambar(c);
    c.globalAlpha = 1;
  };

  /* ================= PENGATUR ================= */
  var dunia = [];
  var jalan = false, rafId = 0, terakhir = 0;

  function aktif(d) { return d.tampak && !document.hidden; }
  function langkah(ts) {
    var dt = terakhir ? Math.min((ts - terakhir) / 1000, 0.05) : 0.016;
    terakhir = ts;
    var ada = false;
    dunia.forEach(function (d) { if (aktif(d)) { d.perbarui(dt); d.lukis(); ada = true; } });
    if (ada) rafId = requestAnimationFrame(langkah); else jalan = false;
  }
  function mulai() {
    if (jalan || kurangGerak) return;
    if (!dunia.some(aktif)) return;
    jalan = true; terakhir = 0; rafId = requestAnimationFrame(langkah);
  }

  siapkanSprite();

  /* ---------- hero Beranda ---------- */
  var hero = document.getElementById("taman");
  if (hero) {
    var cv = hero.querySelector(".taman-kanvas");
    var chips = Array.prototype.slice.call(hero.querySelectorAll(".taman-chip"));
    heroDunia = new Dunia(cv, { hero: true, el: hero, jumlahKupu: 8, jumlahKunang: 46, chips: chips });
    heroDunia.tampak = true; dunia.push(heroDunia);
    var d = heroDunia, ptr = d.ptr;
    var rect = function () { return hero.getBoundingClientRect(); };
    var ukurHero = function () { var r = rect(); d.ukur(r.width, r.height); if (!jalan) { d.lukis(); } };
    var tim;
    if ("ResizeObserver" in window) {
      var pertama = true;
      new ResizeObserver(function () {
        if (pertama) { pertama = false; return; }
        clearTimeout(tim); tim = setTimeout(function () {
          var r = rect(); if (Math.abs(r.width - d.W) < 4 && Math.abs(r.height - d.H) < 60) return; ukurHero();
        }, 160);
      }).observe(hero);
    } else window.addEventListener("resize", function () { clearTimeout(tim); tim = setTimeout(ukurHero, 200); });

    hero.addEventListener("pointermove", function (e) {
      var r = rect(), x = e.clientX - r.left, y = e.clientY - r.top;
      ptr.x = x; ptr.y = y; ptr.aktif = true; ptr.tLepas = e.pointerType === "mouse" ? 0 : d.waktu;
      if (Math.hypot(x - ptr.jx, y - ptr.jy) > 34) {
        d.percik.push({ x: x, y: y, vx: acak(-10, 10), vy: acak(-14, -2), umur: 0, maks: acak(0.8, 1.4), r: acak(1.2, 2.4) * d.skala });
        ptr.jx = x; ptr.jy = y;
      }
    });
    hero.addEventListener("pointerleave", function () { ptr.aktif = false; });
    hero.addEventListener("pointerdown", function (e) {
      if (e.target.closest("a, button")) return;
      var r = rect(), x = e.clientX - r.left, y = e.clientY - r.top;
      ptr.x = x; ptr.y = y; ptr.aktif = e.pointerType === "mouse"; ptr.tLepas = e.pointerType === "mouse" ? 0 : d.waktu;
      if (d.cahaya.length < 4) d.cahaya.push({ x: x, y: y, umur: 0 });
      for (var i = 0; i < 26; i++) {
        var a = Math.random() * TAU, v = acak(20, 90);
        d.percik.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, umur: 0, maks: acak(0.8, 1.8), r: acak(1.2, 3) * d.skala });
      }
      d.kupu.forEach(function (k) {
        var dx = k.x - x, dy = k.y - y, jr = Math.hypot(dx, dy);
        if (jr < 220 * d.skala) { k.th = Math.atan2(dy, dx) + acak(-0.5, 0.5); k.panik = 0.9; k.meluncur = false; }
      });
      mulai();
    });
    chips.forEach(function (c, i) {
      var tenang = function (v) { if (d.kupu[i]) d.kupu[i].tenang = v; };
      c.addEventListener("pointerenter", function () { tenang(true); });
      c.addEventListener("pointerleave", function () { tenang(false); });
      c.addEventListener("focus", function () { tenang(true); });
      c.addEventListener("blur", function () { tenang(false); });
      c.addEventListener("touchstart", function () { tenang(true); setTimeout(function () { tenang(false); }, 1800); }, { passive: true });
    });
    // tombol senja/malam di hero mengganti tema seluruh situs (lihat script.js)
    var tombol = hero.querySelector(".taman-mode");
    if (tombol) tombol.addEventListener("click", function () { if (window.IyaaTema) window.IyaaTema.balik(); });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (en) { d.tampak = en[0].isIntersecting; hero.dataset.terlihat = d.tampak ? "1" : "0"; if (d.tampak) mulai(); }, { threshold: 0.01 }).observe(hero);
    }
    ukurHero();
    if (!kurangGerak) hero.classList.add("hidup");
    d.ukurChip();
  }

  /* ---------- lapisan tipis di semua halaman ---------- */
  if (!kurangGerak) {
    var lc = document.createElement("canvas");
    lc.className = "taman-latar"; lc.setAttribute("aria-hidden", "true");
    document.body.appendChild(lc);
    var amb = new Dunia(lc, { hero: false, el: lc, jumlahKupu: 3, jumlahKunang: 14, skalaKupu: 0.5 });
    amb.tampak = true; dunia.push(amb);
    var ukurAmb = function () { amb.ukur(window.innerWidth, window.innerHeight); };
    ukurAmb();
    var timA;
    window.addEventListener("resize", function () { clearTimeout(timA); timA = setTimeout(ukurAmb, 200); });
    // di Beranda: sembunyikan selagi hero kolam masih terlihat penuh
    if (hero && "IntersectionObserver" in window) {
      new IntersectionObserver(function (en) {
        var penuh = en[0].intersectionRatio > 0.55;
        lc.style.opacity = penuh ? "0" : "1"; amb.tampak = !penuh; if (!penuh) mulai();
      }, { threshold: [0, 0.25, 0.55, 0.8, 1] }).observe(hero);
    }
  }

  // tema terang (senja) / gelap (malam): ikut pengaturan perangkat atau pilihan di tombol
  if (window.IyaaTema) window.IyaaTema.pantau(function (t, mulus) {
    var m = t === "gelap" ? 1 : 0;
    dunia.forEach(function (d) {
      d.malamTarget = m;
      if (!mulus || kurangGerak) d.malam = m;
      if (kurangGerak) d.lukis();
    });
    if (hero) hero.setAttribute("data-mode", m ? "malam" : "senja");
    if (mulus) mulai();
  });

  document.addEventListener("visibilitychange", function () { if (!document.hidden) mulai(); });
  mulai();
  window.__taman = {
    langkah: function (dt) { dunia.forEach(function (d) { d.perbarui(dt); d.lukis(); }); },
    hero: heroDunia
  };
})();
