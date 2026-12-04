/* 3 Animated Gradients
   Uso (dentro de uma seção com position relative): <div data-cx="three-animated-gradients" data-efeito="lava"></div>
   Opções: data-efeito (ruido | lava | halo; padrão ruido), data-cores ("#c1,#c2,#c3"; padrão azul, roxo, rosa; "site" = tokens). Só CSS. */
(function () {
  var n = 0;
  function preparar(el) {
    var area = el.parentElement; if (getComputedStyle(area).position === "static") area.style.position = "relative";
    el.classList.add("cx-three-animated-gradients"); el.setAttribute("aria-hidden", "true");
    var ef = ["ruido", "lava", "halo"].indexOf(el.dataset.efeito) >= 0 ? el.dataset.efeito : "ruido";
    el.dataset.efeito = ef;
    var cores = el.dataset.cores === "site" ? ["var(--acento)", "var(--fundo-2)", "var(--texto-suave)"] : el.dataset.cores ? el.dataset.cores.split(",") : null;
    if (cores) cores.forEach(function (c, i) { el.style.setProperty("--c" + (i + 1), c.trim()); });
    if (ef === "ruido") {
      var id = "cx-tag-f" + (++n);
      el.innerHTML = '<div class="cx-tag-camada cx-tag-base"></div><div class="cx-tag-luz"></div>' +
        '<svg class="cx-tag-grao" preserveAspectRatio="none"><filter id="' + id + '"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="4" seed="42">' +
        '<animate attributeName="baseFrequency" dur="7s" values=".85;.65;.95;.75;.85" repeatCount="indefinite"/></feTurbulence>' +
        '<feDisplacementMap in="SourceGraphic" scale="28"><animate attributeName="scale" dur="7s" values="28;38;22;32;28" repeatCount="indefinite"/></feDisplacementMap></filter>' +
        '<rect width="100%" height="100%" fill="#fff" filter="url(#' + id + ')"/></svg>';
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) el.querySelectorAll("animate").forEach(function (a) { a.remove(); });
    } else {
      el.innerHTML = '<div class="cx-tag-bolha b1"></div><div class="cx-tag-bolha b2"></div><div class="cx-tag-bolha b3"></div><div class="cx-tag-bolha b4"></div>';
    }
  }
  function iniciar() { document.querySelectorAll('[data-cx="three-animated-gradients"]').forEach(preparar); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar); else iniciar();
})();
