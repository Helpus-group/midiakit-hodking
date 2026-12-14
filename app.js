/* HODKING · midiakit (v2)
   1) Abertura: selo HK se desenha → pulsa no BPM → vira HODKING (branca) → o miolo do "O" abre
   2) Rolagem: a câmera atravessa o "O". O zoom muda o viewBox do SVG (vetor redesenhado a cada
      quadro, nunca pixeliza) e a cena do outro lado é recortada por um círculo no miolo do O.
   3) Hero: foto no centro troca com o mouse (computador) ou sozinha (celular)
   4) Paralaxe: fundo parado, blocos [data-vel] andam em velocidades diferentes
   5) Player, copiar release, topo, menu ativo, revelar e rodapé */
(function () {
  "use strict";
  var reduz = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var semHover = matchMedia("(hover: none)").matches;
  var body = document.body;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return [].slice.call((c || document).querySelectorAll(s)); };


  /* ───────────── 1 + 2) HERO ───────────── */
  var hero = $(".hero"), palco = $(".hero-palco"), porta = $(".porta"), logoG = $(".porta-logo"),
      selo = $(".selo"), cena = $(".cena"), mundo = $(".cena-mundo"), foto = $(".cena-paineis"), topo = $(".topo");
  // miolo do "O" no desenho da logo (viewBox 671.36 × 174.26)
  var VB_W = 671.36, VB_H = 174.26, O_X = 172.23, O_Y = 69.82, O_R = 40.68, IMG_W = 1146, IMG_H = 977, FACE_X = .475, FACE_Y = .47, ROSTO_L = .38;
  var g = { W: 1, H: 1, ox: 0, oy: 0, r: 1, max: 40, fx: 0, fy: 0, pz0: .5 };
  var p = 0, pronto = false;

  function medir() {
    var W = palco.clientWidth, H = palco.clientHeight;
    g.W = W; g.H = H;
    var ww = W * (W <= 560 ? .92 : .94), k = ww / VB_W;   // logo na largura toda
    var left = (W - ww) / 2, top = (H - VB_H * k) / 2;
    logoG.setAttribute("transform", "translate(" + left.toFixed(2) + " " + top.toFixed(2) + ") scale(" + k.toFixed(5) + ")");
    g.ox = left + O_X * k; g.oy = top + O_Y * k; g.r = O_R * k;
    // no fim do zoom o O está no centro da tela: o miolo precisa cobrir até os cantos
    g.max = Math.hypot(W / 2, H / 2) / g.r * 1.04;
    // rosto na figura do ASCII Hero (recorte em "contain", alinhado na base da caixa .cena-ascii)
    var bw = foto.offsetWidth, bh = foto.offsetHeight, e = Math.min(bw / IMG_W, bh / IMG_H), iw = IMG_W * e, ih = IMG_H * e;
    g.fx = foto.offsetLeft + (bw - iw) / 2 + FACE_X * iw;
    g.fy = foto.offsetTop + (bh - ih) + FACE_Y * ih;
    g.pz0 = Math.min(1, (2.1 * g.r) / (iw * ROSTO_L));
    aplicar();
  }

  function aplicar() {
    var z = Math.min(1, p / .72), ez = z * z * (3 - 2 * z);
    var s = Math.exp(Math.log(g.max) * ez);
    // enquanto cresce, o O desliza até o centro da tela (m: 0 → 1 na primeira metade do zoom)
    var mm = Math.min(1, ez / .55), m = mm * mm * (3 - 2 * mm);
    var cx = g.ox + (g.W / 2 - g.ox) * m, cy = g.oy + (g.H / 2 - g.oy) * m;
    // zoom vetorial: o ponto do O (ox, oy) vai parar em (cx, cy) com escala s
    var vw = g.W / s, vh = g.H / s, vx = g.ox - cx / s, vy = g.oy - cy / s;
    porta.setAttribute("viewBox", vx.toFixed(3) + " " + vy.toFixed(3) + " " + vw.toFixed(3) + " " + vh.toFixed(3));
    porta.style.setProperty("--pop", (1 - Math.max(0, Math.min(1, (p - .64) / .08))).toFixed(3));
    // a cena só aparece dentro do miolo
    var ab = reduz ? 1 : Math.max(0, Math.min(1, (p - .015) / .13)); ab = ab * ab * (3 - 2 * ab);
    var R = g.r * s * ab;
    var longe = Math.max(Math.hypot(cx, cy), Math.hypot(g.W - cx, cy), Math.hypot(cx, g.H - cy), Math.hypot(g.W - cx, g.H - cy));
    cena.style.clipPath = R >= longe ? "none" : "circle(" + (R > 0 ? R + .6 : 0).toFixed(2) + "px at " + cx.toFixed(2) + "px " + cy.toFixed(2) + "px)";
    // a hero fica parada: só é revelada pelo miolo do O
    mundo.style.transform = "none";
    palco.style.setProperty("--ptxt", Math.max(0, Math.min(1, (p - .6) / .16)).toFixed(3));
    palco.style.setProperty("--p", p.toFixed(3));
    // depois do zoom, a hero se encaixa como bloco (margem + cantos iguais aos dos outros blocos)
    var k = reduz ? 1 : Math.max(0, Math.min(1, (p - .76) / .2)); k = k * k * (3 - 2 * k);
    palco.style.setProperty("--k", k.toFixed(3));
    topo.classList.toggle("is-visivel", scrollY > hero.offsetHeight - g.H * 1.4);
    body.classList.toggle("is-abertura", p < .7);
  }

  function lerRolagem() {
    // a hero tem 1 tela a mais no fim: é onde o 1º bloco sobe por cima dela
    var tot = hero.offsetHeight - 2 * palco.clientHeight;
    p = Math.max(0, Math.min(1, scrollY / tot));
    aplicar();
  }


  function prepararSelo() {
    $$(".selo-p").forEach(function (pt) {
      var L = pt.getTotalLength();
      pt.style.strokeDasharray = L; pt.style.strokeDashoffset = L; pt.__L = L;
    });
  }
  function desenharSelo() {
    $$(".selo-p").forEach(function (pt, i) {
      pt.animate([{ strokeDashoffset: pt.__L }, { strokeDashoffset: 0 }], { duration: 1100, delay: i * 180, easing: "cubic-bezier(.6,0,.2,1)", fill: "forwards" });
      pt.animate([{ fillOpacity: 0 }, { fillOpacity: 1 }], { duration: 420, delay: 1050 + i * 120, fill: "forwards" });
    });
  }

  var timers = [];
  function depois(ms, fn) { timers.push(setTimeout(fn, ms)); }
  function finalizarIntro() {
    if (pronto) return; pronto = true;
    timers.forEach(clearTimeout);
    selo.classList.add("is-sai");
    body.classList.add("is-marca", "is-fundo", "is-hud");
    body.classList.remove("is-intro");
  }

  function intro() {
    medir();
    if (reduz) { selo.style.display = "none"; finalizarIntro(); return; }
    prepararSelo();
    depois(150, desenharSelo);
    depois(1500, function () { selo.classList.add("is-pulso"); body.classList.add("is-fundo"); });   // 4 batidas a 124 BPM
    depois(3400, function () { selo.classList.add("is-sai"); body.classList.add("is-marca"); });
    depois(4300, function () { body.classList.add("is-hud"); });
    depois(4700, finalizarIntro);
    // quem tentar rolar durante a abertura pula direto para o fim
    ["wheel", "touchstart", "keydown"].forEach(function (ev) { addEventListener(ev, finalizarIntro, { once: true, passive: true }); });
  }

  /* ───────────── 4) EMPILHAMENTO (paralaxe dos blocos inteiros) ─────────────
     Cada bloco gruda (sticky) quando o fim dele chega ao pé da tela; o seguinte sobe por cima.
     Enquanto é coberto, o de baixo encolhe um pouco e escurece. Fotos e textos não têm paralaxe própria. */
  var pilha = [palco].concat($$("main > .secao.bloco"), [$(".rodape")]);
  // no celular a barra do navegador some e volta durante a rolagem e muda o innerHeight:
  // a altura de referência só é lida de novo quando a LARGURA muda (senão os blocos grudados pulam)
  var toque = semHover, larg = innerWidth, altRef = 0;
  function altura() { return toque ? (altRef || (altRef = palco.clientHeight)) : innerHeight; }
  pilha.forEach(function (el, i) {
    if (i === pilha.length - 1) return;
    var v = document.createElement("i"); v.className = "veu-cobre"; v.setAttribute("aria-hidden", "true");
    el.appendChild(v); el.__veu = v;
  });
  var rolo = $(".videos-rolo");
  function medirPilha() {
    for (var i = 1; i < pilha.length - 1; i++) {
      var el = pilha[i];
      var gap = parseFloat(getComputedStyle(el).marginBottom) || 0;   // gruda com o mesmo respiro do topo e da base
      el.style.setProperty("--st", Math.min(gap, altura() - el.offsetHeight - gap) + "px");
    }
  }
  function paralaxe() {
    var H = innerHeight;
    var caixas = pilha.map(function (el) { return el.getBoundingClientRect(); });   // lê tudo antes de escrever
    for (var i = 0; i < pilha.length - 1; i++) {
      var el = pilha[i], prox = caixas[i + 1].top;
      var q = Math.max(0, Math.min(1, 1 - prox / H));
      // bloco 100% coberto pelo seguinte: desliga o fundo animado (libera o WebGL; o celular tem limite de contextos)
      // (só depois que o bloco seguinte também começou a ser coberto: na volta, o fundo já está lá antes de reaparecer)
      var ra = caixas[i], rb = caixas[i + 1], rc = caixas[i + 2];
      var cobre = function (r) { return r.top <= Math.max(ra.top, 0) + 1 && r.bottom >= Math.min(ra.bottom, H) - 1; };
      var coberto = cobre(rb) && !!rc && rc.top < H * .7;
      // bloco seguinte mais curto (ex.: Redes sobre Vídeos): vale também um bloco mais à frente que já o cubra inteiro
      for (var j = i + 2; !coberto && j < pilha.length - 1; j++) coberto = caixas[j].top < H && cobre(caixas[j]);
      if (coberto !== el.__cob) { el.__cob = coberto; el.classList.toggle("is-coberto", coberto); }
      if (q === el.__q) continue;
      el.__q = q;
      if (rolo && el.contains(rolo)) rolo.dispatchEvent(new CustomEvent("cx:ativo", { detail: q < .6 }));   // coberto: pausa o vídeo e o som
      if (reduz) continue;
      el.__veu.style.opacity = (q * .4).toFixed(3);
      if (toque) continue;   // no celular só escurece: redimensionar blocos enormes faz a tela piscar
      if (q <= 0) { el.style.transform = ""; continue; }
      var r = caixas[i];
      el.style.transformOrigin = "50% " + (H / 2 - r.top).toFixed(0) + "px";   // encolhe em direção ao meio da tela
      el.style.transform = "scale(" + (1 - q * .05).toFixed(4) + ")";
    }
  }

  // âncoras: com blocos grudados, a posição "real" de cada um é a de antes de grudar (soma das alturas)
  function posicaoDe(alvo) {
    var y = hero.offsetTop + hero.offsetHeight;
    for (var i = 1; i < pilha.length; i++) {
      var el = pilha[i], cs = getComputedStyle(el);
      y += parseFloat(cs.marginTop) || 0;
      if (el === alvo || el.contains(alvo)) return y;
      y += el.offsetHeight + (parseFloat(cs.marginBottom) || 0);
    }
    return null;
  }
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a) return;
    var id = a.getAttribute("href").slice(1), alvo = id && document.getElementById(id);
    if (!alvo) return;
    var y = id === "inicio" ? 0 : posicaoDe(alvo);
    if (y === null) return;
    e.preventDefault();
    if (id !== "inicio") finalizarIntro();
    scrollTo({ top: y, behavior: reduz ? "auto" : "smooth" });
    history.replaceState(null, "", "#" + id);
  });

  var pedido = 0;
  function aoRolar() {
    if (pedido) return;
    pedido = requestAnimationFrame(function () { pedido = 0; lerRolagem(); paralaxe(); });
  }

  addEventListener("resize", function () {
    if (toque && innerWidth === larg) return;   // só a barra do navegador
    larg = innerWidth; altRef = 0; medir(); medirPilha(); paralaxe(); });
  if ("ResizeObserver" in window) new ResizeObserver(function () { medirPilha(); paralaxe(); }).observe($("main"));
  addEventListener("scroll", aoRolar, { passive: true });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(medir);
  if (scrollY > 10) { selo.style.display = "none"; finalizarIntro(); medir(); lerRolagem(); }
  else intro();
  medirPilha(); paralaxe();

  /* ───────────── 5) SPOTIFY + SOUNDCLOUD ───────────── */
  // os players só carregam quando a seção chega perto da tela
  function carregarEmbeds() { $$("[data-embed]").forEach(function (el) { el.innerHTML = el.dataset.embed; el.removeAttribute("data-embed"); }); }
  var scPlayer = $(".sc-player"), scBotoes = $$(".sc-lista button"), scCarregado = false;
  function scIframe(url, auto) {
    return '<iframe title="Player SoundCloud" src="https://w.soundcloud.com/player/?url=' + encodeURIComponent(url) +
      '&color=%232e6bff&auto_play=' + (auto ? "true" : "false") + '&hide_related=true&show_comments=false&show_user=true&show_reposts=false&visual=false" height="166" allow="autoplay"></iframe>';
  }
  function scMostrar(b, auto) {
    scBotoes.forEach(function (x) { x.classList.toggle("is-ativa", x === b); });
    $(".sc-nome").textContent = b.dataset.nome;
    $(".sc-sub").textContent = b.dataset.sub;
    $(".sc-tipo").textContent = b.querySelector("i").textContent === "Set" ? "( Set em destaque )" : "( Faixa )";
    $(".sc-capa").src = b.dataset.capa;
    scPlayer.innerHTML = scIframe(b.dataset.url, auto);
  }
  scBotoes.forEach(function (b) { b.addEventListener("click", function () { scMostrar(b, true); }); });
  if ("IntersectionObserver" in window) {
    var ioEmb = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        if (e.target.id === "musica") carregarEmbeds();
        if (e.target.id === "soundcloud" && !scCarregado) { scCarregado = true; scMostrar(scBotoes[0], false); }
        ioEmb.unobserve(e.target);
      });
    }, { rootMargin: "400px 0px" });
    ioEmb.observe($("#musica")); ioEmb.observe($("#soundcloud"));
  } else { carregarEmbeds(); scMostrar(scBotoes[0], false); }

  /* ───────────── CLUBES: a foto ao lado troca com o club ───────────── */
  var clubes = $$(".clubes-lista li"), cFoto = $(".clubes-foto img");
  clubes.forEach(function (li) { var im = new Image(); im.src = li.dataset.foto; li.tabIndex = 0; });
  function clubeAtivo(li) {
    if (li.classList.contains("is-ativo")) return;
    clubes.forEach(function (x) { x.classList.toggle("is-ativo", x === li); });
    cFoto.src = li.dataset.foto;
    cFoto.alt = "HODKING tocando · " + li.querySelector("strong").textContent;
  }
  clubes.forEach(function (li) {
    li.addEventListener("mouseenter", function () { clubeAtivo(li); });
    li.addEventListener("focus", function () { clubeAtivo(li); });
    li.addEventListener("click", function () { clubeAtivo(li); });
  });
  if (clubes[0]) clubes[0].classList.add("is-ativo");

  /* ───────────── COPIAR RELEASE ───────────── */
  var aviso = $(".aviso"), tAviso = 0;
  function avisar(msg) {
    aviso.textContent = msg; aviso.classList.add("is-on");
    clearTimeout(tAviso); tAviso = setTimeout(function () { aviso.classList.remove("is-on"); }, 2200);
  }
  var btnRelease = $("[data-copiar-release]");
  if (btnRelease) btnRelease.addEventListener("click", function () {
    var titulo = $(".declaracao").textContent.replace(/\s+/g, " ").trim();
    var txt = [titulo].concat($$(".release p").map(function (el) { return el.textContent.replace(/\s+/g, " ").trim(); })).join("\n\n");
    var ok = function () { avisar("Release copiado"); };
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(txt).then(ok, function () { prompt("Copie o release:", txt); });
    else { prompt("Copie o release:", txt); }
  });

  /* ───────────── MENU ATIVO + RODAPÉ ───────────── */
  if ("IntersectionObserver" in window) {
    var links = $$(".topo-menu a");
    var io2 = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) links.forEach(function (a) { a.classList.toggle("is-ativo", a.getAttribute("href") === "#" + e.target.id); });
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    $$("main > section[id]").forEach(function (s) { io2.observe(s); });

    // rodapé: as letras da logo sobem uma a uma quando ela entra na tela
    var rLogo = $(".rodape-logo");
    var io3 = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("is-in"); io3.unobserve(e.target); } });
    }, { threshold: .35 });
    if (rLogo) io3.observe(rLogo);
  }
})();
