/* Cards em Foco
   Uso: <ul data-cx="cards-foco"><li data-imagem="foto.webp" data-tag="Instagram"><a href="...">@perfil</a></li>...</ul>
   Grade de cards: ao passar o cursor (ou focar pelo teclado) em um, os outros desfocam, perdem cor e escurecem.
   Cada <li> pode ter data-imagem (foto de fundo), data-fundo (qualquer background CSS, ex. um degradê) e data-tag (linha pequena).
   O texto do card é o conteúdo do <li> (de preferência um <a>, que vira o card inteiro clicável).
   Opções no <ul>: data-colunas (3; 2 no celular), data-proporcao ("4/3"), data-desfoque (4 px). */
(function () {
  function preparar(ul) {
    if (ul.__cx) return; ul.__cx = 1;
    ul.classList.add("cx-cards-foco");
    var o = ul.dataset;
    if (o.colunas) ul.style.setProperty("--cx-cf-col", o.colunas);
    if (o.proporcao) ul.style.setProperty("--cx-cf-prop", o.proporcao);
    if (o.desfoque) ul.style.setProperty("--cx-cf-blur", parseFloat(o.desfoque) + "px");
    var itens = Array.prototype.slice.call(ul.children);
    itens.forEach(function (li) {
      li.classList.add("cx-cf-card");
      var arte = document.createElement("div"); arte.className = "cx-cf-arte"; arte.setAttribute("aria-hidden", "true");
      if (li.dataset.imagem) { var im = document.createElement("img"); im.src = li.dataset.imagem; im.alt = ""; im.loading = "lazy"; arte.appendChild(im); }
      else if (li.dataset.fundo) arte.style.background = li.dataset.fundo;
      var txt = document.createElement("div"); txt.className = "cx-cf-txt";
      if (li.dataset.tag) { var t = document.createElement("span"); t.className = "cx-cf-tag"; t.textContent = li.dataset.tag; txt.appendChild(t); }
      while (li.firstChild) txt.appendChild(li.firstChild);
      li.appendChild(arte); li.appendChild(txt);
      function ativar() { itens.forEach(function (x) { x.classList.toggle("is-foco", x === li); }); ul.classList.add("is-focando"); }
      li.addEventListener("mouseenter", ativar);
      li.addEventListener("focusin", ativar);
    });
    function soltar() { ul.classList.remove("is-focando"); itens.forEach(function (x) { x.classList.remove("is-foco"); }); }
    ul.addEventListener("mouseleave", soltar);
    ul.addEventListener("focusout", function (e) { if (!ul.contains(e.relatedTarget)) soltar(); });
  }
  function iniciar() { document.querySelectorAll('[data-cx="cards-foco"]').forEach(preparar); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar); else iniciar();
})();
