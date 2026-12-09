/* Fluid Mesh Gradient
   Uso (dentro de uma seção com position relative; conteúdo depois com z-index 1):
   <div data-cx="fluid-mesh-gradient"></div>
   Gradiente mesh líquido de 4 cores, com domínio deformado por ruído, movimento lento, leve reação ao mouse e granulado.
   Opções gerais: data-velocidade (1), data-qualidade (resolução, padrão 1), data-preset (1, 2, 3, 4, 5, site).
   Cores aceitam "#hex" ou "var(--token)". Com prefers-reduced-motion, mostra um quadro parado.
   Vários na mesma página: existe UM contexto WebGL só, compartilhado. Cada bloco tem uma tela 2D comum que recebe a cópia
   do quadro e nunca é apagada: sem limite de contextos no celular e sem "piscar" quando o bloco reaparece
   (ele continua do mesmo ponto do movimento). No toque, desenha em resolução menor e a 30 quadros por segundo. */
(function () {
  var ID = "fluid-mesh-gradient";
  var FRAG = "void main(){vec2 uv=gl_FragCoord.xy/u_res;vec2 p=uv;p.x*=u_res.x/u_res.y;float t=u_time*.08;p+=(u_mouse-.5)*.25*u_hover;\nvec2 q=vec2(fbm(p*1.2+t),fbm(p*1.2-t+3.1));\nvec2 r=vec2(fbm(p*1.5+q*u_deformacao+t*1.3+1.7),fbm(p*1.5+q*u_deformacao-t+8.3));\nfloat f=fbm(p+r*1.4);\nvec3 col=mix(u_c1,u_c2,smoothstep(.25,.75,f));col=mix(col,u_c3,smoothstep(.45,.85,r.x)*.85);col=mix(col,u_c4,smoothstep(.55,.95,q.y)*.7);\ncol+=(hash(gl_FragCoord.xy+fract(u_time*7.))-.5)*u_grao;gl_FragColor=vec4(col,1.);}";
  var OPC = {"c1": ["#1f5e2a", "c"], "c2": ["#6cc24a", "c"], "c3": ["#b6e36a", "c"], "c4": ["#2f8f3a", "c"], "grao": ["0.06", "f"], "deformacao": ["1.4", "f"]};
  var CFG = {"presets": {"1": {}, "2": {"c1": "#1b1f5e", "c2": "#6a5cff", "c3": "#ff7ad9", "c4": "#2b2f8f"}, "3": {"c1": "#3a1208", "c2": "#ff6a2b", "c3": "#ffd26b", "c4": "#b8361a"}, "4": {"c1": "#062a33", "c2": "#1fb8c9", "c3": "#c7f5ff", "c4": "#0f6d7a"}, "5": {"c1": "#2a2a2a", "c2": "#9a9a9a", "c3": "#f0f0f0", "c4": "#555"}, "site": {"c1": "var(--fundo)", "c2": "var(--acento)", "c3": "var(--texto)", "c4": "var(--fundo-2)"}}};
  var poucoMovimento = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var VERT = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
  var LIB = [
    "precision highp float;",
    "uniform vec2 u_res;uniform float u_time;uniform vec2 u_mouse;uniform float u_hover;uniform vec3 u_click;",
    "float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}",
    "float noise(vec2 p){vec2 i=floor(p),f=fract(p);vec2 u=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),u.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),u.x),u.y);}",
    "float fbm(vec2 p){float v=0.,a=.5;mat2 r=mat2(.8,.6,-.6,.8);for(int i=0;i<5;i++){v+=a*noise(p);p=r*p*2.02+3.1;a*=.5;}return v;}"
  ].join("\n");
  var toque = matchMedia("(hover: none)").matches;

  // WebGL compartilhado
  var tela = null, gl = null, U = {}, falhou = false;
  function u(n) { return U[n] || (U[n] = gl.getUniformLocation(gl.__prog, n)); }
  function montarGL() {
    U = {};
    var decl = Object.keys(OPC).map(function (n) { return "uniform " + (OPC[n][1] === "c" ? "vec3" : "float") + " u_" + n + ";"; }).join("\n");
    function sh(t, s) { var x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); return x; }
    var prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, LIB + "\n" + decl + "\n" + FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return false;
    gl.useProgram(prog); gl.__prog = prog;
    var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    var lp = gl.getAttribLocation(prog, "p"); gl.enableVertexAttribArray(lp); gl.vertexAttribPointer(lp, 2, gl.FLOAT, false, 0, 0);
    return true;
  }
  function temGL() {
    if (falhou) return false;
    if (!gl) {
      tela = document.createElement("canvas"); tela.width = tela.height = 2;
      gl = tela.getContext("webgl", { antialias: false, premultipliedAlpha: false, alpha: true, powerPreference: "low-power" });
      if (!gl || !montarGL()) { falhou = true; return false; }   // sem WebGL: fica a cor de fundo do CSS
      // se o navegador derrubar o contexto, os blocos seguem mostrando o último quadro até ele voltar
      tela.addEventListener("webglcontextlost", function (e) { e.preventDefault(); });
      tela.addEventListener("webglcontextrestored", montarGL);
    }
    return !gl.isContextLost();
  }

  function rgb(el, cor) {
    var v = /^var\((--[\w-]+)\)$/.exec(String(cor).trim());
    if (v) cor = getComputedStyle(el).getPropertyValue(v[1]).trim() || "#000";
    var c = document.createElement("canvas").getContext("2d"); c.fillStyle = cor; var f = c.fillStyle;
    if (f[0] === "#") return [parseInt(f.substr(1, 2), 16) / 255, parseInt(f.substr(3, 2), 16) / 255, parseInt(f.substr(5, 2), 16) / 255];
    var m = f.match(/[\d.]+/g) || [0, 0, 0]; return [m[0] / 255, m[1] / 255, m[2] / 255];
  }
  function camel(s) { return s.replace(/-(\w)/g, function (_, c) { return c.toUpperCase(); }); }

  function preparar(el) {
    if (el.__cx) return; el.__cx = 1;
    var area = el.parentElement;
    if (getComputedStyle(area).position === "static") area.style.position = "relative";
    el.classList.add("cx-" + ID);
    el.setAttribute("aria-hidden", "true");
    var o = el.dataset, preset = (CFG.presets && CFG.presets[o.preset]) || {};
    function valor(nome, padrao) { var k = camel(nome); return o[k] !== undefined ? o[k] : (preset[nome] !== undefined ? preset[nome] : padrao); }
    var escala = parseFloat(o.qualidade) || 1, vel = parseFloat(o.velocidade) || 1;
    var mouse = [.5, .5], alvo = [.5, .5], hover = 0, dentro = false;
    var perto = false, rodando = false, tick = 0, t = poucoMovimento ? 8 : 0, ult = 0, cor = {};
    var copia = document.createElement("canvas"), ctx = copia.getContext("2d"); copia.width = copia.height = 1;
    el.appendChild(copia);

    function cores() { Object.keys(OPC).forEach(function (n) { var v = valor(n, OPC[n][0]); cor[n] = OPC[n][1] === "c" ? rgb(el, v) : parseFloat(v); }); }
    function medir() {
      if (!el.clientWidth || !el.clientHeight || !temGL()) return;   // escondido: guarda o quadro que já tem
      var dpr = toque ? Math.min(.35, escala) : Math.min(1.5, devicePixelRatio || 1) * escala;
      var w = Math.max(1, el.clientWidth * dpr | 0), h = Math.max(1, el.clientHeight * dpr | 0);
      if (w !== copia.width || h !== copia.height) { copia.width = w; copia.height = h; }
      desenhar();
    }
    function desenhar() {
      if (!temGL()) return;
      var w = copia.width, h = copia.height;
      if (tela.width < w || tela.height < h) { tela.width = Math.max(tela.width, w); tela.height = Math.max(tela.height, h); }
      if (tick++ % 60 === 0) cores();
      mouse[0] += (alvo[0] - mouse[0]) * .08; mouse[1] += (alvo[1] - mouse[1]) * .08;
      hover += ((dentro ? 1 : 0) - hover) * .06;
      Object.keys(OPC).forEach(function (n) { if (OPC[n][1] === "c") gl.uniform3fv(u("u_" + n), cor[n]); else gl.uniform1f(u("u_" + n), cor[n]); });
      gl.viewport(0, 0, w, h); gl.uniform2f(u("u_res"), w, h);
      gl.uniform1f(u("u_time"), t);
      gl.uniform2f(u("u_mouse"), mouse[0], mouse[1]); gl.uniform1f(u("u_hover"), hover);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      ctx.drawImage(tela, 0, tela.height - h, w, h, 0, 0, w, h);
    }
    function laco(agora) {
      if (!perto || document.hidden) { rodando = false; return; }
      var dt = agora - ult;
      if (!toque || dt >= 30) { ult = agora; t += Math.min(50, Math.max(0, dt)) / 1000 * vel; desenhar(); }
      requestAnimationFrame(laco);
    }
    function ligar() {
      if (perto && !rodando && !poucoMovimento) { rodando = true; ult = performance.now(); requestAnimationFrame(laco); }
    }
    medir();   // primeiro quadro já na carga: nenhum bloco aparece "liso" e muda depois

    area.addEventListener("pointermove", function (e) {
      var r = el.getBoundingClientRect();
      alvo = [(e.clientX - r.left) / r.width, 1 - (e.clientY - r.top) / r.height]; dentro = true;
    });
    area.addEventListener("pointerleave", function () { dentro = false; alvo = [.5, .5]; });

    var tt; new ResizeObserver(function () { clearTimeout(tt); tt = setTimeout(medir, 120); }).observe(el);
    new IntersectionObserver(function (e) { perto = e[e.length - 1].isIntersecting; ligar(); }, { rootMargin: "25% 0px" }).observe(el);
    document.addEventListener("visibilitychange", ligar);
  }

  function iniciar() { document.querySelectorAll('[data-cx="' + ID + '"]').forEach(preparar); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar); else iniciar();
})();
