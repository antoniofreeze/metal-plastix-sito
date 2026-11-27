/* Metal Plastix — comportamenti del sito (senza librerie esterne). */
(function () {
  "use strict";
  document.documentElement.classList.add("js");
  var corpo = document.body;

  /* ---------- blocco dello scorrimento vero su iOS ---------- */
  var scrollSalvato = 0, blocchi = 0;
  function blocca() {
    if (blocchi++ > 0) return;
    scrollSalvato = window.scrollY || window.pageYOffset;
    corpo.style.position = "fixed"; corpo.style.top = -scrollSalvato + "px";
    corpo.style.left = "0"; corpo.style.right = "0"; corpo.style.width = "100%";
  }
  function sblocca() {
    if (--blocchi > 0) return;
    blocchi = 0;
    corpo.style.position = ""; corpo.style.top = ""; corpo.style.left = ""; corpo.style.right = ""; corpo.style.width = "";
    var prima = document.documentElement.style.scrollBehavior;
    document.documentElement.style.scrollBehavior = "auto";
    window.scrollTo(0, scrollSalvato);
    document.documentElement.style.scrollBehavior = prima;
  }

  /* ---------- menu a foglio (telefono) ---------- */
  var foglio = document.getElementById("foglio");
  var apri = document.querySelector(".apri-menu");
  if (foglio && apri) {
    var chiudi = foglio.querySelector(".chiudi");
    var apriFoglio = function () {
      foglio.classList.add("aperto"); foglio.removeAttribute("inert"); foglio.setAttribute("aria-hidden", "false");
      apri.setAttribute("aria-expanded", "true"); corpo.classList.add("foglio-aperto"); blocca();
      setTimeout(function () { chiudi.focus({ preventScroll: true }); }, 50);
    };
    var chiudiFoglio = function (rifocalizza) {
      if (!foglio.classList.contains("aperto")) return;
      foglio.classList.remove("aperto"); foglio.setAttribute("inert", ""); foglio.setAttribute("aria-hidden", "true");
      apri.setAttribute("aria-expanded", "false"); corpo.classList.remove("foglio-aperto"); sblocca();
      if (rifocalizza !== false) apri.focus({ preventScroll: true });
    };
    apri.addEventListener("click", apriFoglio);
    chiudi.addEventListener("click", function () { chiudiFoglio(); });
    foglio.addEventListener("click", function (e) { if (e.target.closest("a")) chiudiFoglio(false); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") chiudiFoglio(); });
    window.addEventListener("resize", function () { if (window.innerWidth >= 900) chiudiFoglio(false); });
  }

  /* ---------- comparsa leggera ---------- */
  var appare = document.querySelectorAll(".appare");
  if ("IntersectionObserver" in window && appare.length) {
    var io = new IntersectionObserver(function (voci) {
      voci.forEach(function (v) { if (v.isIntersecting) { v.target.classList.add("visto"); io.unobserve(v.target); } });
    }, { rootMargin: "0px 0px -8% 0px" });
    appare.forEach(function (el) { io.observe(el); });
  } else { appare.forEach(function (el) { el.classList.add("visto"); }); }

  /* ---------- scegli il colore ---------- */
  var demo = document.querySelector("[data-scegli-colore]");
  if (demo) {
    var finestra = demo.querySelector(".finestra-demo");
    var nome = demo.querySelector(".tinta-nome");
    var veka = demo.querySelector(".tinta-veka");
    var bottoni = demo.querySelectorAll(".tinte button");
    var applica = function (b) {
      bottoni.forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
      var legno = b.getAttribute("data-legno");
      var col = b.getAttribute("data-colore");
      finestra.style.setProperty("--colore", col);
      finestra.style.setProperty("--legno", legno ? "url(" + legno + ")" : "none");
      nome.textContent = b.getAttribute("data-nome");
      veka.textContent = b.getAttribute("data-veka");
    };
    bottoni.forEach(function (b) { b.addEventListener("click", function () { applica(b); }); });
    var apriChiudi = demo.querySelector(".apri-finestra");
    if (apriChiudi) apriChiudi.addEventListener("click", function () {
      var aperta = finestra.classList.toggle("aperta");
      apriChiudi.setAttribute("aria-pressed", aperta ? "true" : "false");
      apriChiudi.querySelector("span").textContent = aperta ? "Chiudi la finestra" : "Apri la finestra";
    });
  }

  /* ---------- indice prodotti: evidenzia la voce visibile ---------- */
  var indice = document.querySelector(".indice");
  if (indice && "IntersectionObserver" in window) {
    var link = indice.querySelectorAll("a");
    var mappaLink = {};
    link.forEach(function (a) { mappaLink[a.getAttribute("href").slice(1)] = a; });
    var lista = indice.querySelector("ul");
    var io2 = new IntersectionObserver(function (voci) {
      voci.forEach(function (v) {
        if (!v.isIntersecting) return;
        link.forEach(function (a) { a.classList.remove("attivo"); });
        var a = mappaLink[v.target.id];
        if (a) {
          a.classList.add("attivo");
          var x = a.offsetLeft - (lista.clientWidth - a.offsetWidth) / 2;
          lista.scrollTo({ left: Math.max(0, x), behavior: "smooth" });
        }
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    document.querySelectorAll(".prodotto[id]").forEach(function (s) { io2.observe(s); });
  }

  /* ---------- galleria: filtri e foto a tutto schermo ---------- */
  var galleria = document.querySelector(".galleria");
  if (galleria) {
    var voci = Array.prototype.slice.call(galleria.querySelectorAll("button"));
    var filtri = document.querySelectorAll(".filtri button");
    var filtra = function (cat, aggiornaUrl) {
      filtri.forEach(function (f) { f.setAttribute("aria-pressed", f.getAttribute("data-cat") === cat ? "true" : "false"); });
      voci.forEach(function (v) { v.hidden = !(cat === "tutti" || v.getAttribute("data-cat") === cat); });
      if (aggiornaUrl && history.replaceState) history.replaceState(null, "", cat === "tutti" ? location.pathname : "#" + cat);
    };
    filtri.forEach(function (f) { f.addEventListener("click", function () { filtra(f.getAttribute("data-cat"), true); }); });
    var h = (location.hash || "").slice(1);
    if (h === "case" || h === "restauro") filtra(h, false);

    var lb = document.getElementById("lightbox");
    var lbImg = lb.querySelector("img"), lbCap = lb.querySelector("figcaption"), lbConta = lb.querySelector(".lb-conta");
    var visibili = [], pos = 0, ultimoFocus = null;
    var mostra = function (i) {
      pos = (i + visibili.length) % visibili.length;
      var v = visibili[pos];
      lbImg.src = v.getAttribute("data-grande");
      lbImg.alt = v.querySelector("img").alt;
      lbCap.textContent = v.querySelector("img").alt;
      lbConta.textContent = (pos + 1) + " / " + visibili.length;
    };
    var apriLb = function (v) {
      visibili = voci.filter(function (x) { return !x.hidden; });
      ultimoFocus = v; mostra(visibili.indexOf(v));
      lb.classList.add("aperto"); lb.removeAttribute("inert"); blocca();
      lb.querySelector(".lb-chiudi").focus({ preventScroll: true });
    };
    var chiudiLb = function () {
      if (!lb.classList.contains("aperto")) return;
      lb.classList.remove("aperto"); lb.setAttribute("inert", ""); sblocca(); lbImg.removeAttribute("src");
      if (ultimoFocus) ultimoFocus.focus({ preventScroll: true });
    };
    voci.forEach(function (v) { v.addEventListener("click", function () { apriLb(v); }); });
    lb.querySelector(".lb-chiudi").addEventListener("click", chiudiLb);
    lb.querySelector(".lb-prec").addEventListener("click", function () { mostra(pos - 1); });
    lb.querySelector(".lb-succ").addEventListener("click", function () { mostra(pos + 1); });
    lb.addEventListener("click", function (e) { if (e.target === lb) chiudiLb(); });
    document.addEventListener("keydown", function (e) {
      if (!lb.classList.contains("aperto")) return;
      if (e.key === "Escape") chiudiLb();
      if (e.key === "ArrowLeft") mostra(pos - 1);
      if (e.key === "ArrowRight") mostra(pos + 1);
    });
    var x0 = null;
    lb.addEventListener("touchstart", function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    lb.addEventListener("touchend", function (e) {
      if (x0 === null) return;
      var dx = e.changedTouches[0].clientX - x0; x0 = null;
      if (Math.abs(dx) > 45) mostra(pos + (dx < 0 ? 1 : -1));
    });
  }

  /* ---------- mappa: si carica solo al tocco (niente dati a Google prima) ---------- */
  var bMappa = document.querySelector("[data-mappa]");
  if (bMappa) bMappa.addEventListener("click", function () {
    var box = bMappa.closest(".mappa");
    var f = document.createElement("iframe");
    f.src = bMappa.getAttribute("data-mappa"); f.title = "Mappa: dove siamo"; f.loading = "lazy";
    f.referrerPolicy = "no-referrer-when-downgrade";
    box.innerHTML = ""; box.appendChild(f);
  });

  /* ---------- modulo di contatto ---------- */
  var modulo = document.querySelector("form.modulo-form");
  if (modulo) {
    var par = new URLSearchParams(location.search);
    var sel = modulo.querySelector("select[name=richiesta]");
    var voluto = par.get("prodotto") || par.get("motivo");
    if (voluto && sel) {
      for (var i = 0; i < sel.options.length; i++) if (sel.options[i].getAttribute("data-id") === voluto) sel.selectedIndex = i;
    }
    var esito = modulo.querySelector(".esito");
    var anteprima = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) || /\.localhost$/.test(location.hostname);
    modulo.addEventListener("submit", function (e) {
      e.preventDefault();
      esito.className = "esito";
      if (!modulo.checkValidity()) { modulo.reportValidity(); return; }
      if (anteprima) {
        esito.textContent = "Anteprima: il modulo funziona, ma qui non invia nulla. Online arriverà a " + modulo.getAttribute("data-email") + ".";
        esito.className = "esito ok"; return;
      }
      var b = modulo.querySelector("button[type=submit]");
      b.disabled = true; b.textContent = "Invio in corso…";
      fetch(modulo.getAttribute("data-ajax"), { method: "POST", headers: { "Accept": "application/json" }, body: new FormData(modulo) })
        .then(function (r) { return r.ok ? r.json() : Promise.reject(r.status); })
        .then(function (j) {
          if (!j || j.success === false || j.success === "false") throw new Error("non inviato");
          modulo.reset();
          esito.textContent = "Grazie! Abbiamo ricevuto la richiesta: ti richiamiamo entro 48 ore.";
          esito.className = "esito ok";
        })
        .catch(function () {
          esito.innerHTML = "Non è partito. Chiamaci allo <a href=\"tel:+390921644876\">0921 644876</a> o scrivici su WhatsApp.";
          esito.className = "esito errore";
        })
        .then(function () { b.disabled = false; b.textContent = "Invia la richiesta"; });
    });
  }
})();
