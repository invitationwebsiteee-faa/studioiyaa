/* ETALASE PRODUK 3D di Beranda.
   Berpindah antar produk: kata raksasa bergeser, kartu berputar masuk dari samping,
   kupu-kupu dan kelopak ikut berputar, warna latar berganti. Bisa diseret/digeser,
   diklik lewat thumbnail/panah, atau memakai tombol panah keyboard. */
(function () {
  var el = document.getElementById("etalase");
  if (!el) return;
  var slides = el.querySelectorAll(".et-slide");
  var infos = el.querySelectorAll(".et-info-item");
  var panels = el.querySelectorAll(".et-panel-item");
  var thumbs = el.querySelectorAll("#etThumbs button");
  var N = slides.length, now = 0, sibuk = false, terakhir = Date.now(), tampak = false;
  var kurang = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function tema(k) {
    var s = slides[k];
    el.style.setProperty("--e-bg", s.dataset.bg);
    el.style.setProperty("--e-acc", s.dataset.acc);
    el.style.setProperty("--e-accink", s.dataset.accink);
    var m = document.getElementById("etMob"); if (m) m.href = s.dataset.href;
  }
  function tautan(it, aktif) { var a = it.querySelector("a"); if (a) a.tabIndex = aktif ? 0 : -1; }

  function pergi(n, arah) {
    n = (n + N) % N;
    if (n === now || sibuk) return;
    arah = arah || (n > now ? 1 : -1);
    sibuk = true;
    var lama = slides[now], baru = slides[n];
    // taruh slide baru di sisi awalnya tanpa animasi, lalu jalankan
    baru.classList.add("now"); baru.classList.remove("l", "r"); baru.classList.add(arah > 0 ? "r" : "l");
    void baru.offsetWidth; baru.classList.remove("now");
    lama.classList.remove("on"); lama.classList.add(arah > 0 ? "l" : "r"); lama.setAttribute("aria-hidden", "true");
    baru.classList.remove("l", "r"); baru.classList.add("on"); baru.setAttribute("aria-hidden", "false");
    var tl = infos[now], pl = panels[now]; tl.classList.remove("on"); pl.classList.remove("on");
    tl.setAttribute("aria-hidden", "true"); pl.setAttribute("aria-hidden", "true"); tautan(tl, false);
    now = n; tema(n);
    setTimeout(function () {
      infos[n].classList.add("on"); panels[n].classList.add("on");
      infos[n].setAttribute("aria-hidden", "false"); panels[n].setAttribute("aria-hidden", "false"); tautan(infos[n], true);
    }, kurang ? 0 : 420);
    for (var i = 0; i < thumbs.length; i++) thumbs[i].setAttribute("aria-current", i === n ? "true" : "false");
    document.getElementById("etNo").textContent = pad(n + 1);
    setTimeout(function () { sibuk = false; }, kurang ? 0 : 750);
  }

  document.getElementById("etNext").onclick = function () { terakhir = Date.now(); pergi(now + 1, 1); };
  document.getElementById("etPrev").onclick = function () { terakhir = Date.now(); pergi(now - 1, -1); };
  document.getElementById("etThumbs").onclick = function (e) {
    var b = e.target.closest("button"); if (b) { terakhir = Date.now(); pergi(+b.dataset.k); }
  };
  el.addEventListener("keydown", function (e) {
    if (e.key === "ArrowRight") { terakhir = Date.now(); pergi(now + 1, 1); }
    if (e.key === "ArrowLeft") { terakhir = Date.now(); pergi(now - 1, -1); }
  });

  // seret / geser
  var x0 = null, dx = 0;
  el.addEventListener("pointerdown", function (e) {
    if (e.target.closest("button, a, .et-panel, .et-bar, .et-mob")) return;
    x0 = e.clientX; dx = 0; el.classList.add("seret"); terakhir = Date.now();
  });
  addEventListener("pointermove", function (e) {
    if (x0 == null) return;
    dx = e.clientX - x0;
    var c = slides[now].querySelector(".et-kartu");
    c.style.transition = "none";
    c.style.transform = "translate(-50%,-50%) translateX(" + dx * 0.4 + "px) rotate(" + dx * 0.02 + "deg)";
  });
  function lepas() {
    if (x0 == null) return;
    var c = slides[now].querySelector(".et-kartu");
    c.style.transition = ""; c.style.transform = ""; el.classList.remove("seret");
    if (dx < -60) pergi(now + 1, 1); else if (dx > 60) pergi(now - 1, -1);
    x0 = null;
  }
  addEventListener("pointerup", lepas); addEventListener("pointercancel", lepas);

  // kartu ikut miring ke arah penunjuk (tambahan rasa 3D, hanya untuk mouse)
  var rf = 0, mx = 0, my = 0;
  el.addEventListener("pointermove", function (e) {
    if (e.pointerType !== "mouse" || x0 != null || kurang) return;
    var r = el.getBoundingClientRect();
    mx = ((e.clientX - r.left) / r.width - 0.5) * 2; my = ((e.clientY - r.top) / r.height - 0.5) * 2;
    if (!rf) rf = requestAnimationFrame(function () {
      rf = 0;
      el.style.setProperty("--ry", (mx * 7).toFixed(2) + "deg");
      el.style.setProperty("--rx", (-my * 5).toFixed(2) + "deg");
      el.style.setProperty("--tx", mx.toFixed(2));
    });
  });
  el.addEventListener("pointerleave", function () {
    el.style.setProperty("--ry", "0deg"); el.style.setProperty("--rx", "0deg"); el.style.setProperty("--tx", "0");
  });

  // kata raksasa disesuaikan dengan lebar panggung
  function pasKata() {
    var w = el.clientWidth, h = el.clientHeight, kata = el.querySelectorAll(".et-kata");
    for (var i = 0; i < kata.length; i++) {
      var k = kata[i]; k.style.fontSize = "100px";
      var lebar = k.offsetWidth || 1;
      var ukuran = Math.min(100 * (w * 0.98) / lebar, h * 0.5, 380);
      k.style.fontSize = Math.max(ukuran, 80) + "px";
    }
  }
  pasKata();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(pasKata);
  addEventListener("resize", pasKata);

  // geser otomatis hanya saat terlihat dan tidak sedang disentuh
  if ("IntersectionObserver" in window) new IntersectionObserver(function (en) { tampak = en[0].isIntersecting; }, { threshold: 0.4 }).observe(el);
  else tampak = true;
  if (!kurang) setInterval(function () {
    if (!document.hidden && tampak && x0 == null && Date.now() - terakhir > 7000) pergi(now + 1, 1);
  }, 7000);

  tema(0);
})();
