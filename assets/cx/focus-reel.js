/* Focus Reel · uso: <section data-cx="focus-reel"><video data-item ...></video></section> */
(function () {
  var poucoMov = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function lerItens(el) {
    return [].slice.call(el.querySelectorAll(":scope > [data-item]")).map(function (it) {
      var d = it.dataset, t = it.tagName;
      return { el: it, d: d, img: d.imagem || (t === "IMG" ? it.getAttribute("src") : "") || "", video: d.video || (t === "VIDEO" ? it.getAttribute("src") || (it.querySelector("source") || {}).src : "") || "",
        poster: d.poster || it.getAttribute("poster") || "", titulo: d.titulo || it.getAttribute("alt") || "", texto: d.texto || "", link: d.link || it.getAttribute("href") || "" };
    });
  }
  function midia(m, cls) {
    cls = cls ? ' class="' + cls + '"' : "";
    var capa = m.poster || m.img;   // capa por cima do vídeo: só some quando ele começa de verdade (sem piscar preto)
    return m.video ? '<video' + cls + ' src="' + m.video + '" muted loop playsinline preload="' + (capa ? "none" : "metadata") + '"></video>' + (capa ? '<img class="cx-frl-capa" src="' + capa + '" alt="" loading="lazy" draggable="false">' : "")
      : '<img' + cls + ' src="' + m.img + '" alt="' + (m.titulo || "").replace(/"/g, "&quot;") + '" draggable="false">';
  }
  function num(v, p) { v = parseFloat(v); return isNaN(v) ? p : v; }
  function motor(el, n, aplicar, op) {
    op = op || {};
    var loop = op.loop !== false, pos = op.inicio || 0, alvo = pos, raf = 0, k = op.suave || .12, visivel = true, sobre = false, tAuto = 0;
    var passo = op.passo || function () { return el.clientWidth / 4; };
    function lim(v) { return loop ? v : Math.max(0, Math.min(n - 1, v)); }
    function rel(i, p) { var d = i - (p === undefined ? pos : p); if (loop) { d = ((d % n) + n) % n; if (d > n / 2) d -= n; } return d; }
    function quadro() { raf = 0; var d = alvo - pos; pos = (Math.abs(d) < .0008 || poucoMov) ? alvo : pos + d * k; aplicar(pos, rel); if (pos !== alvo) raf = requestAnimationFrame(quadro); }
    function mexer() { if (poucoMov) quadro(); else if (!raf) raf = requestAnimationFrame(quadro); }
    function atual() { return ((Math.round(alvo) % n) + n) % n; }
    var ultimo = -1;
    function ir(v) { alvo = lim(v); mexer(); var a = atual(); if (a !== ultimo) { ultimo = a; if (op.mudou) op.mudou(a); el.dispatchEvent(new CustomEvent("cx-slide", { detail: { indice: a } })); } agendar(); }
    var api = { rel: rel, atual: atual, ir: ir, prox: function () { ir(Math.round(alvo) + 1); }, ant: function () { ir(Math.round(alvo) - 1); },
      irPara: function (i) { ir(Math.round(alvo) + rel(i, Math.round(alvo))); }, redesenhar: function () { aplicar(pos, rel); }, get pos() { return pos; } };
    if (op.arrastar !== false) {
      var x0 = 0, a0 = 0, ativo = false, moveu = 0, pid = 0;
      el.style.touchAction = op.vertical ? "pan-x" : "pan-y";
      el.addEventListener("pointerdown", function (e) { if (e.button || e.target.closest("button,a,input,[data-sem-arraste]")) return; ativo = true; moveu = 0; pid = e.pointerId; x0 = op.vertical ? e.clientY : e.clientX; a0 = alvo; });
      el.addEventListener("pointermove", function (e) {
        if (!ativo) return; var dx = (op.vertical ? e.clientY : e.clientX) - x0; moveu = Math.max(moveu, Math.abs(dx));
        if (moveu > 6) { if (!el.classList.contains("is-arrastando")) { el.classList.add("is-arrastando"); try { el.setPointerCapture(pid); } catch (_) {} } alvo = lim(a0 - dx / passo() * (op.forca || 1)); mexer(); }
      });
      var soltar = function () { if (!ativo) return; ativo = false; el.classList.remove("is-arrastando"); if (moveu > 6) ir(Math.round(alvo)); };
      el.addEventListener("pointerup", soltar); el.addEventListener("pointercancel", soltar);
      el.addEventListener("click", function (e) { if (moveu > 6) { e.preventDefault(); e.stopPropagation(); moveu = 0; } }, true);
    }
    if (!el.hasAttribute("tabindex")) el.tabIndex = 0;
    el.addEventListener("keydown", function (e) {
      var a = op.vertical ? ["ArrowUp", "ArrowDown"] : ["ArrowLeft", "ArrowRight"];
      if (e.key === a[0]) { e.preventDefault(); api.ant(); } else if (e.key === a[1]) { e.preventDefault(); api.prox(); }
    });
    if (op.roda) {
      var acum = 0, trava = 0;
      el.addEventListener("wheel", function (e) {
        var d = op.roda === "horizontal" ? e.deltaX : (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY);
        if (!d || (op.roda === "horizontal" && Math.abs(e.deltaX) < Math.abs(e.deltaY))) return;
        var proximo = Math.round(alvo) + (d > 0 ? 1 : -1); if (!loop && (proximo < 0 || proximo > n - 1)) return;
        e.preventDefault(); acum += d; var agora = Date.now();
        if (Math.abs(acum) > 30 && agora - trava > 380) { trava = agora; acum = 0; ir(proximo); }
      }, { passive: false });
    }
    function agendar() {
      clearTimeout(tAuto); if (!op.auto || poucoMov || !visivel || sobre || document.hidden) return;
      tAuto = setTimeout(function () { if (!loop && Math.round(alvo) >= n - 1) ir(0); else api.prox(); }, op.auto);
    }
    if (op.auto) {
      if (op.pausar !== false) { el.addEventListener("pointerenter", function () { sobre = true; agendar(); }); el.addEventListener("pointerleave", function () { sobre = false; agendar(); }); }
      document.addEventListener("visibilitychange", agendar);
    }
    new IntersectionObserver(function (e) { visivel = e[0].isIntersecting; el.classList.toggle("is-visivel", visivel); agendar(); }, { threshold: .2 }).observe(el);
    aplicar(pos, rel); ultimo = atual(); if (op.mudou) op.mudou(ultimo);
    return api;
  }

  function preparar(el) {
    var o = el.dataset, its = lerItens(el), n = its.length, ls = num(o.lados, .52), fixo = o.fixar !== "nao" && !poucoMov && n > 1, pausa = Math.min(.8, num(o.pausa, 25) / 100), pausado = false, atual = 0, vis = false, livre = true, som = false;
    el.classList.add("cx-frl"); el.style.setProperty("--cx-frl-w", num(o.largura, 400) + "px"); el.style.setProperty("--cx-frl-raio", num(o.raio, 4) + "px"); if (fixo) el.classList.add("is-fixo");
    var palco = document.createElement("div"); palco.className = "cx-frl-palco"; var fila = document.createElement("div"); fila.className = "cx-frl-fila"; palco.appendChild(fila);
    its.forEach(function (m) { if (!m.titulo) m.titulo = m.el.getAttribute("title") || ""; var c = document.createElement("div"); c.className = "cx-frl-item"; c.innerHTML = midia(m); fila.appendChild(c); m.el.remove(); });
    var pl = document.createElement("div"); pl.className = "cx-frl-placar"; pl.innerHTML = '<span class="cx-frl-num"></span><span class="cx-frl-tit"></span>'; if (o.placar === "nao") pl.hidden = true;
    var bt = document.createElement("button"); bt.type = "button"; bt.className = "cx-frl-pausa"; if (o.botao === "nao" || !its.some(function (m) { return m.video; })) bt.hidden = true;
    var bs = document.createElement("button"); bs.type = "button"; bs.className = "cx-frl-pausa cx-frl-som"; bs.hidden = o.som !== "sim" || bt.hidden;
    var bar = document.createElement("div"); bar.className = "cx-frl-botoes"; bar.appendChild(bs); bar.appendChild(bt);
    palco.appendChild(pl); palco.appendChild(o.som === "sim" ? bar : bt); el.appendChild(palco);
    var cards = [].slice.call(fila.children), vids = cards.map(function (c) { return c.querySelector("video"); });
    vids.forEach(function (v, i) { if (v) v.addEventListener("playing", function () { if (i === atual) cards[i].classList.add("is-tocando"); }); });
    if (poucoMov) pausado = true;
    function tocar() {
      vids.forEach(function (v, i) {
        if (!v) return; v.muted = !(som && i === atual);
        if (i === atual && vis && livre && !pausado) v.play().catch(function () {});
        else { v.pause(); if (i !== atual) cards[i].classList.remove("is-tocando"); }
      });
      bs.textContent = som ? "Desligar som" : "Ligar som"; bs.setAttribute("aria-pressed", String(som)); bt.textContent = pausado ? "▶ Tocar" : "❚❚ Pausar"; bt.setAttribute("aria-pressed", String(pausado)); }
    bs.onclick = function () { som = !som; if (som) pausado = false; tocar(); };
    el.addEventListener("cx:ativo", function (e) { if (livre !== e.detail) { livre = e.detail; tocar(); } });   // a página pode pausar (ex.: bloco coberto)
    bt.onclick = function () { pausado = !pausado; tocar(); };
    function placar(i) { atual = i; pl.querySelector(".cx-frl-num").textContent = String(i + 1).padStart(2, "0") + " / " + String(n).padStart(2, "0"); pl.querySelector(".cx-frl-tit").textContent = its[i].titulo; tocar(); }
    function desenhar(p, rel) {
      var w = cards[0].offsetWidth;
      cards.forEach(function (c, i) {
        var d = rel ? rel(i, p) : i - p, a = Math.abs(d), s = a < 1 ? 1 - (1 - ls) * a : ls, sg = d < 0 ? -1 : 1, x = sg * (Math.min(1, a) * w * (.5 + ls / 2 + .06) + Math.max(0, a - 1) * w * (ls + .06));
        c.style.transform = "translateX(" + x.toFixed(1) + "px) scale(" + s.toFixed(3) + ")"; c.style.opacity = a > 3 ? 0 : ((1 - Math.min(.5, a * .25)) * (rel && o.loop === "sim" && n > 2 ? Math.max(0, Math.min(1, (n / 2 - a) * 2)) : 1)).toFixed(2); c.classList.toggle("is-ativo", a < .5);
      });
    }
    new IntersectionObserver(function (e) { vis = e[e.length - 1].isIntersecting; tocar(); }, { threshold: .25 }).observe(el);
    if (!fixo) {
      var api = motor(palco, n, desenhar, { loop: o.loop === "sim" && n > 2, roda: o.roda === "nao" ? false : (o.roda || "horizontal"), mudou: placar, passo: function () { return cards[0].offsetWidth * .7; } });
      cards.forEach(function (c, i) { c.addEventListener("click", function () { api.irPara(i); }); }); addEventListener("resize", api.redesenhar); return;
    }
    el.style.height = (100 + (n - 1) * 60) + "vh"; var raf = 0, ult = -1;
    function rolar() {
      raf = 0; var r = el.getBoundingClientRect(), tot = r.height - innerHeight, q = tot > 0 ? Math.max(0, Math.min(1, -r.top / tot)) * (n - 1) : 0, k = Math.min(n - 1, Math.floor(q)), f = q - k;
      f = f < pausa / 2 ? 0 : f > 1 - pausa / 2 ? 1 : (f - pausa / 2) / (1 - pausa); f = f * f * (3 - 2 * f); var p = k + f;
      desenhar(p); var a = Math.round(p); if (a !== ult) { ult = a; placar(a); }
    }
    addEventListener("scroll", function () { if (!raf) raf = requestAnimationFrame(rolar); }, { passive: true }); addEventListener("resize", rolar); rolar();
  }
  function iniciar() { document.querySelectorAll('[data-cx="focus-reel"]').forEach(function (el) { if (!el.__cx) { el.__cx = 1; preparar(el); } }); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar); else iniciar();
})();
