/* Menampilkan daftar link affiliate dari afiliasi-data.js */
(function () {
  var kisi = document.getElementById("afiliasiKisi");
  if (!kisi) return;
  var data = (window.AFILIASI || []).filter(function (x) { return x && x.nama; });

  function esc(t) { return String(t == null ? "" : t).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function amanLink(u) { return /^https?:\/\//i.test(u || "") ? u : ""; }
  function namaToko(x) {
    if (x.toko) return x.toko;
    var u = (x.link || "").toLowerCase();
    if (/shopee|shope\.ee/.test(u)) return "Shopee";
    if (/tokopedia|tk\.tokopedia/.test(u)) return "Tokopedia";
    if (/tiktok/.test(u)) return "TikTok Shop";
    if (/lazada/.test(u)) return "Lazada";
    if (/amzn|amazon/.test(u)) return "Amazon";
    if (/lynk\.id/.test(u)) return "Lynk";
    return "toko online";
  }
  var IKON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 8h12l-1 12H7L6 8z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';

  function kartu(x) {
    var link = amanLink(x.link), toko = namaToko(x);
    var gambar = x.gambar
      ? '<img src="' + esc(x.gambar) + '" alt="' + esc(x.nama) + '" loading="lazy">'
      : '<span class="afiliasi-ikon">' + IKON + "</span>";
    var aksi = link
      ? '<a class="tombol tombol-lebar" href="' + esc(link) + '" target="_blank" rel="sponsored noopener noreferrer">Cek di ' + esc(toko) + " →</a>"
      : '<span class="afiliasi-segera">Segera hadir</span>';
    return '<article class="afiliasi' + (link ? "" : " afiliasi-belum") + '">' +
      '<div class="afiliasi-gambar">' + gambar + (link && toko !== "toko online" ? '<span class="afiliasi-toko">' + esc(toko) + "</span>" : "") + "</div>" +
      '<div class="afiliasi-badan"><h3 class="afiliasi-nama">' + esc(x.nama) + "</h3>" +
      (x.catatan ? '<p class="afiliasi-ket">' + esc(x.catatan) + "</p>" : "") + aksi + "</div></article>";
  }

  if (!data.length) {
    kisi.innerHTML = '<p class="afiliasi-kosong">Linknya lagi kukumpulkan. Cek lagi sebentar lagi ya.</p>';
    return;
  }
  // kelompokkan per kategori sesuai urutan kemunculan
  var urut = [], peta = {};
  data.forEach(function (x) {
    var k = x.kategori || "";
    if (!(k in peta)) { peta[k] = []; urut.push(k); }
    peta[k].push(x);
  });
  var html = "";
  urut.forEach(function (k) {
    if (k && urut.length > 1) html += '<h2 class="afiliasi-judul">' + esc(k) + "</h2>";
    html += '<div class="afiliasi-baris">' + peta[k].map(kartu).join("") + "</div>";
  });
  kisi.innerHTML = html;
})();
