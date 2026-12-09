/* Bento Gallery · uso:
   <div data-cx="bento-gallery" data-colunas="4" data-blocos="0:2x2, 3:1x2">
     <img src="..." alt="..."> ...
   </div>
   Opções: data-colunas (2), data-colunas-celular (2), data-linhas (auto),
           data-altura-linha (220 px), data-espaco (8), data-raio (24),
           data-borda (0), data-cor-borda, data-fundo, data-opacidade (1),
           data-cinza-hover (sim|nao), data-overlay ("#000 0.2"),
           data-lightbox (sim|nao), data-lightbox-opacidade (.9),
           data-duracao (.3 s), data-blocos ("índice:colunasxlinhas, ..."),
           data-ordem (sim = encaixa na ordem do HTML), data-moldura (sim|nao), data-entrada (sim|nao).
   Recriado a partir das opções e do comportamento do "Bento Gallery" do Framer; nenhum código copiado. */
(function () {
  var celular = matchMedia("(max-width: 700px)");

  function lerBlocos(txt) {
    return String(txt || "").split(",").map(function (s) {
      var m = s.trim().match(/^(\d+)\s*:\s*(\d+)\s*x\s*(\d+)$/i);
      return m ? { i: +m[1], c: +m[2], l: +m[3] } : null;
    }).filter(Boolean);
  }

  // encaixa os blocos grandes primeiro (no primeiro espaço livre), depois as fotos restantes 1x1
  // com data-ordem="sim", tudo entra na ordem do HTML (dá para intercalar grandes e pequenas)
  function encaixar(n, cols, linhasFixas, blocos, ordem) {
    var ocup = [], pos = new Array(n), usados = {};
    function livre(r, c, w, h) {
      if (c + w > cols) return false;
      if (linhasFixas && r + h > linhasFixas) return false;
      for (var y = r; y < r + h; y++) for (var x = c; x < c + w; x++) if (ocup[y] && ocup[y][x]) return false;
      return true;
    }
    function marcar(r, c, w, h) { for (var y = r; y < r + h; y++) { ocup[y] = ocup[y] || []; for (var x = c; x < c + w; x++) ocup[y][x] = 1; } }
    function achar(w, h) {
      for (var r = 0; r < 200; r++) for (var c = 0; c < cols; c++) if (livre(r, c, w, h)) return [r, c];
      return null;
    }
    if (ordem) {
      var por = {}; blocos.forEach(function (b) { por[b.i] = b; });
      blocos = []; for (var q = 0; q < n; q++) blocos.push(por[q] || { i: q, c: 1, l: 1 });
    }
    blocos.forEach(function (b) {
      if (b.i >= n || usados[b.i]) return;
      var w = Math.min(b.c, cols), h = Math.max(1, b.l), p = achar(w, h);
      if (!p) return;
      marcar(p[0], p[1], w, h); pos[b.i] = { r: p[0], c: p[1], w: w, h: h }; usados[b.i] = 1;
    });
    for (var i = 0; i < n; i++) {
      if (usados[i]) continue;
      var p = achar(1, 1); if (!p) break;
      marcar(p[0], p[1], 1, 1); pos[i] = { r: p[0], c: p[1], w: 1, h: 1 };
    }
    return pos;
  }

  function lightbox(el, fotos, idx) {
    var lb = document.createElement("div");
    lb.className = "cx-bg-lb"; lb.setAttribute("role", "dialog"); lb.setAttribute("aria-modal", "true"); lb.setAttribute("aria-label", "Foto ampliada");
    lb.style.setProperty("--cx-bg-lb-op", el.dataset.lightboxOpacidade || ".9");
    lb.style.setProperty("--cx-bg-raio", getComputedStyle(el).getPropertyValue("--cx-bg-raio"));
    lb.style.setProperty("--cx-bg-espaco", getComputedStyle(el).getPropertyValue("--cx-bg-espaco"));
    lb.innerHTML = '<img alt=""><button class="cx-bg-fechar" aria-label="Fechar">×</button>' +
      '<button class="cx-bg-ant" aria-label="Foto anterior">‹</button><button class="cx-bg-prox" aria-label="Próxima foto">›</button><span class="cx-bg-cont"></span>';
    var img = lb.querySelector("img"), cont = lb.querySelector(".cx-bg-cont"), volta = document.activeElement;
    function mostrar(i) {
      idx = (i + fotos.length) % fotos.length;
      img.src = fotos[idx].src; img.alt = fotos[idx].alt || "";
      img.style.animation = "none"; void img.offsetWidth; img.style.animation = "";
      cont.textContent = (idx + 1) + " / " + fotos.length;
    }
    function fechar() { document.removeEventListener("keydown", tecla); lb.remove(); document.documentElement.style.overflow = ""; if (volta) volta.focus(); }
    function tecla(e) {
      if (e.key === "Escape") fechar();
      else if (e.key === "ArrowRight" || e.key === "ArrowDown") mostrar(idx + 1);
      else if (e.key === "ArrowLeft" || e.key === "ArrowUp") mostrar(idx - 1);
    }
    lb.addEventListener("click", function (e) { if (e.target === lb) fechar(); });
    lb.querySelector(".cx-bg-fechar").onclick = fechar;
    lb.querySelector(".cx-bg-ant").onclick = function () { mostrar(idx - 1); };
    lb.querySelector(".cx-bg-prox").onclick = function () { mostrar(idx + 1); };
    var x0 = null;
    lb.addEventListener("touchstart", function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    lb.addEventListener("touchend", function (e) {
      if (x0 === null) return; var dx = e.changedTouches[0].clientX - x0; x0 = null;
      if (Math.abs(dx) > 40) mostrar(idx + (dx < 0 ? 1 : -1));
    });
    document.addEventListener("keydown", tecla);
    document.body.appendChild(lb); document.documentElement.style.overflow = "hidden";
    mostrar(idx); lb.querySelector(".cx-bg-fechar").focus();
  }

  function preparar(el) {
    var o = el.dataset;
    var fotos = Array.prototype.slice.call(el.querySelectorAll(":scope > img")).map(function (im) { return { src: im.currentSrc || im.src, alt: im.alt, posicao: im.dataset.posicao || "" }; });
    if (!fotos.length) return;
    el.classList.add("cx-bento-gallery");
    var px = function (v, p) { var n = parseFloat(v); return (isNaN(n) ? p : n) + "px"; };
    el.style.setProperty("--cx-bg-espaco", px(o.espaco, 8));
    el.style.setProperty("--cx-bg-raio", px(o.raio, 24));
    el.style.setProperty("--cx-bg-borda", px(o.borda, 0));
    if (o.corBorda) el.style.setProperty("--cx-bg-cor-borda", o.corBorda);
    if (o.fundo) el.style.setProperty("--cx-bg-fundo", o.fundo);
    el.style.setProperty("--cx-bg-dur", (parseFloat(o.duracao) || .3) + "s");
    if (o.overlay) { var ov = o.overlay.trim().split(/\s+/); el.style.setProperty("--cx-bg-overlay", "color-mix(in srgb, " + ov[0] + " " + Math.round((parseFloat(ov[1]) || .2) * 100) + "%, transparent)"); }
    if (o.cinzaHover === "sim") el.classList.add("cx-bg-cinza");
    if (o.moldura === "nao") el.classList.add("cx-bg-sem-moldura");
    var comLb = o.lightbox !== "nao"; if (comLb) el.classList.add("cx-bg-com-lightbox");
    var blocos = lerBlocos(o.blocos);

    el.innerHTML = "";
    var els = fotos.map(function (f, i) {
      var b = document.createElement(comLb ? "button" : "div");
      b.className = "cx-bg-bloco";
      if (comLb) { b.type = "button"; b.setAttribute("aria-label", "Ampliar: " + (f.alt || "foto " + (i + 1))); b.onclick = function () { lightbox(el, fotos, i); }; }
      b.innerHTML = '<div><img loading="lazy" alt=""></div>';
      var im = b.querySelector("img"); im.src = f.src; im.alt = comLb ? "" : (f.alt || "");
      if (o.opacidade) im.style.opacity = o.opacidade;
      if (f.posicao) im.style.objectPosition = f.posicao;
      el.appendChild(b); return b;
    });
    function montar() {
      var cols = parseInt(celular.matches ? (o.colunasCelular || Math.min(2, o.colunas || 2)) : (o.colunas || 2), 10);
      var linhas = celular.matches ? 0 : parseInt(o.linhas || 0, 10);
      el.style.gridTemplateColumns = "repeat(" + cols + ", minmax(0, 1fr))";
      var alt = o.alturaLinha || "220";
      el.style.setProperty("--cx-bg-linha", /^[\d.]+$/.test(alt) ? alt + "px" : alt);
      var pos = encaixar(els.length, cols, linhas, blocos, o.ordem === "sim");
      els.forEach(function (b, i) {
        var p = pos[i];
        if (!p) { b.style.display = "none"; return; }
        b.style.display = "";
        b.style.gridColumn = (p.c + 1) + " / span " + p.w;
        b.style.gridRow = (p.r + 1) + " / span " + p.h;
      });
    }
    montar();
    celular.addEventListener ? celular.addEventListener("change", montar) : celular.addListener(montar);

    if (o.entrada !== "nao" && "IntersectionObserver" in window) {
      el.classList.add("cx-bg-entrada");
      els.forEach(function (b, i) { b.style.transitionDelay = (i * 60) + "ms"; });
      var io = new IntersectionObserver(function (es) {
        if (es[0].isIntersecting) { el.classList.add("cx-bg-visivel"); io.disconnect(); setTimeout(function () { els.forEach(function (b) { b.style.transitionDelay = ""; }); }, 1200); }
      }, { threshold: .15 });
      io.observe(el);
    }
  }

  function iniciar() { document.querySelectorAll('[data-cx="bento-gallery"]').forEach(preparar); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar);
  else iniciar();
})();
