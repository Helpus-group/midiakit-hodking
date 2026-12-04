/* Swatch Accordion
   Uso:
   <div data-cx="swatch-accordion">
     <div data-item data-cor="#A9C670" data-imagem="assets/img/1.webp" data-alt="..." data-tags="Techno, Clubes" data-foco="50">
       <h3>Pista cheia do início ao fim</h3><p>Descrição curta.</p><a data-cta href="#">Saiba mais</a>
     </div>
     ...
   </div>
   data-aba (no item) = nome curto na faixa vertical (padrão: título). Opções: data-inicial (2, como o original),
   data-clique (sim = abre no clique; padrão: hover com 110 ms de espera), data-auto (segundos), data-altura (600), data-largura (92). */
(function () {
  var CORES = ["#A9C670", "#F7A6AD", "#B8B8FE", "#5ACAB9", "#EDB47B"];
  var poucoMovimento = matchMedia("(prefers-reduced-motion: reduce)").matches;
  function titulo(h) {
    // palavras sobem; letras saem do desfoque
    var l = 0;
    return h.textContent.trim().split(/\s+/).map(function (p, w) {
      return '<span class="cx-sw-palavra"><span style="--w:' + w + '">' + Array.from(p).map(function (c) { return '<span class="cx-sw-letra" style="--l:' + (l++) + '">' + c + "</span>"; }).join("") + "</span></span>";
    }).join(" ");
  }
  function preparar(el) {
    var o = el.dataset, auto = parseFloat(o.auto) || 0, clique = o.clique === "sim" || matchMedia("(hover: none)").matches;
    el.classList.add("cx-swatch-accordion");
    if (auto) { el.classList.add("tem-auto"); el.style.setProperty("--cx-sw-tempo", auto + "s"); }
    if (o.altura) el.style.setProperty("--cx-sw-altura", o.altura + "px");
    if (o.largura) el.style.setProperty("--cx-sw-largura", o.largura + "px");
    var faixas = Array.from(el.querySelectorAll(":scope > [data-item]")).map(function (f, i) {
      var h = f.querySelector("h1,h2,h3,h4,h5,h6"), a = f.querySelector("a[data-cta]");
      var desc = Array.from(f.children).filter(function (c) { return c !== h && c !== a; }).map(function (c) { return c.outerHTML; }).join("");
      var tags = (f.dataset.tags || "").split(",").map(function (s) { return s.trim(); }).filter(Boolean);
      var n = String(i + 1).padStart(2, "0");
      var x = document.createElement("div"); x.className = "cx-sw-faixa"; x.tabIndex = 0; x.setAttribute("role", "button");
      x.setAttribute("aria-label", h ? h.textContent : ""); x.style.setProperty("--c", f.dataset.cor || CORES[i % CORES.length]);
      if (f.dataset.foco) x.style.setProperty("--foco", f.dataset.foco + "%");
      x.innerHTML = (f.dataset.imagem ? '<img src="' + f.dataset.imagem + '" alt="' + (f.dataset.alt || "") + '" decoding="async">' : "") + '<span class="cx-sw-veu"></span><span class="cx-sw-escuro"></span>' +
        '<div class="cx-sw-fechada" aria-hidden="true"><small>' + n + "</small><span>" + (f.dataset.aba || (h ? h.textContent : "")) + '</span><i class="cx-sw-mais"></i></div>' +
        '<div class="cx-sw-aberta"><span class="cx-sw-num">' + n + "</span>" + (tags.length ? '<div class="cx-sw-tags">' + tags.map(function (t, k) { return '<span style="--k:' + k + '">' + t + "</span>"; }).join("") + "</div>" : "") +
        '<div class="cx-sw-base"><h3 aria-label="' + (h ? h.textContent.replace(/"/g, "&quot;") : "") + '">' + (h ? titulo(h) : "") + '</h3><div class="cx-sw-desc">' + desc + "</div>" +
        (a ? '<a class="cx-sw-cta" href="' + a.getAttribute("href") + '">' + a.innerHTML + " <i>→</i></a>" : "") + '</div></div><span class="cx-sw-barra"><i></i></span>';
      return x;
    });
    el.replaceChildren.apply(el, faixas);
    var N = faixas.length, atual = -1, timer = null, espera = null, pausado = false;
    function abrir(i) {
      i = (i + N) % N; if (i === atual) return; atual = i;
      faixas.forEach(function (x, k) { x.classList.toggle("is-aberta", k === i); x.classList.remove("is-rodando"); x.setAttribute("aria-expanded", k === i); x.querySelectorAll("a").forEach(function (a) { a.tabIndex = k === i ? 0 : -1; }); });
      clearTimeout(timer);
      if (auto && !poucoMovimento) { var x = faixas[i]; void x.offsetWidth; x.classList.add("is-rodando"); if (!pausado) timer = setTimeout(function () { abrir(atual + 1); }, auto * 1000); }
    }
    if (!clique) {
      el.addEventListener("pointerover", function (e) {
        var x = e.target.closest(".cx-sw-faixa"); if (!x || e.pointerType !== "mouse") return;
        clearTimeout(espera); espera = setTimeout(function () { abrir(faixas.indexOf(x)); }, 110);
      });
      el.addEventListener("pointerleave", function () { clearTimeout(espera); });
    }
    el.addEventListener("click", function (e) { var x = e.target.closest(".cx-sw-faixa"); if (x && !e.target.closest("a")) abrir(faixas.indexOf(x)); });
    el.addEventListener("keydown", function (e) {
      var j = { ArrowRight: atual + 1, ArrowDown: atual + 1, ArrowLeft: atual - 1, ArrowUp: atual - 1, Home: 0, End: N - 1 }[e.key];
      if (j !== undefined) { e.preventDefault(); abrir(j); faixas[atual].focus(); }
      else if ((e.key === "Enter" || e.key === " ") && e.target.classList.contains("cx-sw-faixa")) { e.preventDefault(); abrir(faixas.indexOf(e.target)); }
    });
    el.addEventListener("pointerenter", function () { if (!auto) return; pausado = true; el.classList.add("is-pausado"); clearTimeout(timer); });
    el.addEventListener("pointerleave", function () { if (!auto) return; pausado = false; el.classList.remove("is-pausado"); var a = atual; atual = -1; abrir(a); });
    var ini = parseInt(o.inicial, 10); abrir(isNaN(ini) ? Math.min(2, N - 1) : ini);
  }
  function iniciar() { document.querySelectorAll('[data-cx="swatch-accordion"]').forEach(preparar); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar); else iniciar();
})();
