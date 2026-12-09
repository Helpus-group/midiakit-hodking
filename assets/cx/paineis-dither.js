/* Painéis Dither
   Uso: <div data-cx="paineis-dither" style="height:100vh"><img src="a.webp" alt=""><img src="b.webp" alt=""><img src="c.webp" alt=""></div>
   Fotos verticais lado a lado. Os painéis se alternam: enquanto um mostra a foto convertida em pontilhado de 1 bit
   (Bayer 8×8) numa cor, o vizinho mostra a foto limpa; a cada intervalo, invertem (1º e 3º com efeito, 2º sem → e o contrário).
   A troca acontece em degraus (dissolve de pixel).
   Opções: data-cor (padrão --acento: pontos acesos), data-cor-escura (padrão --fundo: pontos apagados), data-ponto (3 px),
   data-intervalo (2.6 s), data-inicio ("impar": 1º, 3º… começam com efeito; "par"), data-grao ("sim": granulado na cor sobre o efeito).
   No <img>: data-posicao (object-position) e data-fila ("b.webp, c.webp, …": fotos que entram depois nesse painel).
   Com fila, o painel troca de foto enquanto está pontilhado (uma cortina sobe com a foto nova, também pontilhada)
   e, quando volta a ficar limpo, já mostra a foto nova. A imagem precisa ser do mesmo site (o canvas lê os pixels). */
(function () {
  var poucoMov = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var BAYER = [0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22,
    3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29, 53, 21];
  function rgb(c, el) {
    if (c && c.indexOf("var(") === 0) c = getComputedStyle(el).getPropertyValue(c.slice(4, -1).trim()).trim();
    var t = document.createElement("canvas").getContext("2d"); t.fillStyle = c || "#000"; t.fillRect(0, 0, 1, 1);
    var d = t.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2]];
  }
  function preparar(el) {
    if (el.__cx) return; el.__cx = 1;
    el.classList.add("cx-paineis-dither");
    var o = el.dataset, ds = Math.max(1, Math.round(parseFloat(o.ponto) || 3));
    var claro = rgb(o.cor || "var(--acento)", el), escuro = rgb(o.corEscura || "var(--fundo)", el);
    var fotos = Array.prototype.slice.call(el.querySelectorAll(":scope > img"));
    el.style.setProperty("--cx-pd-n", fotos.length);

    // uma camada = foto + pontilhado (+ grão). Trocar de foto = subir uma camada nova por cima e tirar a velha.
    function camada(p, im) {
      var c = document.createElement("div"); c.className = "cx-pd-camada";
      c.appendChild(im);
      var tela = document.createElement("canvas"); tela.className = "cx-pd-efeito"; tela.setAttribute("aria-hidden", "true"); c.appendChild(tela);
      if (o.grao === "sim") { var g = document.createElement("div"); g.className = "cx-pd-grao"; g.setAttribute("aria-hidden", "true"); c.appendChild(g); }
      c.montar = function () {
        var w = p.clientWidth, h = p.clientHeight;
        if (!w || !h || !im.naturalWidth) return false;
        var gw = Math.ceil(w / ds), gh = Math.ceil(h / ds);
        tela.width = gw; tela.height = gh;                          // 1 pixel do canvas = 1 bloco; o CSS amplia sem suavizar
        var ctx = tela.getContext("2d", { willReadFrequently: true });
        var nw = im.naturalWidth, nh = im.naturalHeight, sc = Math.max(gw / nw, gh / nh);
        var pos = (im.style.objectPosition || getComputedStyle(im).objectPosition || "50% 50%").split(" ");
        var px = parseFloat(pos[0]) / 100, py = parseFloat(pos[1] || pos[0]) / 100;
        if (isNaN(px)) px = .5; if (isNaN(py)) py = .5;
        ctx.drawImage(im, (gw - nw * sc) * px, (gh - nh * sc) * py, nw * sc, nh * sc);
        var dado; try { dado = ctx.getImageData(0, 0, gw, gh); } catch (e) { console.warn("Painéis Dither: a imagem precisa ser do mesmo site."); return false; }
        var d = dado.data;
        for (var y = 0; y < gh; y++) for (var x = 0; x < gw; x++) {
          var k = (y * gw + x) * 4, L = (.299 * d[k] + .587 * d[k + 1] + .114 * d[k + 2]) / 255;
          L = Math.min(1, Math.max(0, (L - .04) * 1.5));               // fotos escuras: abre um pouco as sombras
          var cor = L > BAYER[(y % 8) * 8 + (x % 8)] / 64 ? claro : escuro;
          d[k] = cor[0]; d[k + 1] = cor[1]; d[k + 2] = cor[2]; d[k + 3] = 255;
        }
        ctx.putImageData(dado, 0, 0);
        return true;
      };
      return c;
    }

    var paineis = fotos.map(function (im) {
      var p = document.createElement("div"); p.className = "cx-pd-painel";
      el.insertBefore(p, im);
      var pos = im.dataset.posicao || "";
      if (pos) im.style.objectPosition = pos;
      p.fila = [im.getAttribute("src")].concat((im.dataset.fila || "").split(",").map(function (s) { return s.trim(); }).filter(Boolean));
      p.idx = 0; p.alt = im.alt; p.pos = pos;
      var c = camada(p, im); p.appendChild(c); p.atual = c;
      var tt; new ResizeObserver(function () { clearTimeout(tt); tt = setTimeout(function () { p.atual.montar(); }, 120); }).observe(p);
      if (im.complete && im.naturalWidth) c.montar(); else im.addEventListener("load", c.montar);
      // pré-carrega a próxima foto da fila
      if (p.fila.length > 1) { var pre = new Image(); pre.src = p.fila[1]; }
      return p;
    });

    function trocar(p) {
      if (p.fila.length < 2 || p.trocando) return;
      p.trocando = true;
      p.idx = (p.idx + 1) % p.fila.length;
      var im = new Image(); im.alt = p.alt; im.decoding = "async";
      if (p.pos) im.style.objectPosition = p.pos;
      var nova = camada(p, im); nova.classList.add("is-entrando");
      function entrar() {
        // internet lenta: se a cortina não acabar antes de o painel ficar limpo, deixa para a próxima vez
        if (performance.now() - p.desde > 1400) { p.idx = (p.idx - 1 + p.fila.length) % p.fila.length; p.trocando = false; return; }
        p.appendChild(nova); nova.montar();
        requestAnimationFrame(function () { requestAnimationFrame(function () { nova.classList.remove("is-entrando"); }); });
        setTimeout(function () { if (p.atual !== nova) { p.atual.remove(); p.atual = nova; } p.trocando = false; }, 1300);
        var pre = new Image(); pre.src = p.fila[(p.idx + 1) % p.fila.length];
      }
      im.onload = function () { if (im.decode) im.decode().then(entrar, entrar); else entrar(); };
      im.onerror = function () { p.trocando = false; };
      im.src = p.fila[p.idx];
    }

    var fase = o.inicio === "par" ? 1 : 0;
    function aplicar(troca) {
      paineis.forEach(function (p, i) {
        var efeito = (i + fase) % 2 === 0;
        p.classList.toggle("is-efeito", efeito); if (efeito) p.desde = performance.now();
        // a foto muda enquanto o painel está pontilhado (sem salto na foto limpa)
        if (troca && efeito) setTimeout(function () { trocar(p); }, 950 + i * 100);
      });
    }
    aplicar(false);
    if (poucoMov) return;
    var ms = (parseFloat(o.intervalo) || 2.6) * 1000, timer = null;
    function ligar() { if (!timer) timer = setInterval(function () { if (!document.hidden) { fase = 1 - fase; aplicar(true); } }, ms); }
    function desligar() { clearInterval(timer); timer = null; }
    if ("IntersectionObserver" in window) new IntersectionObserver(function (es) { es[0].isIntersecting ? ligar() : desligar(); }).observe(el);
    else ligar();
  }
  function iniciar() { document.querySelectorAll('[data-cx="paineis-dither"]').forEach(preparar); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar); else iniciar();
})();
