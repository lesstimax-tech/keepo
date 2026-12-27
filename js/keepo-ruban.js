/* ════════════════════════════════════════════════════════════════
   KEEPO — le ruban

   Le logo est un nœud de ruban : ce fichier le déroule. Un vrai volume,
   calculé par la carte graphique (WebGL, sans aucune bibliothèque), aux
   couleurs du logo : violet, bleu, turquoise.

   Usage :
     <canvas data-ruban="cadeau" data-plan="arriere"></canvas>
     <canvas data-ruban="cadeau" data-plan="avant"></canvas>

   data-ruban : le tracé (voir TRACES)
     cadeau   s'enroule autour d'un objet posé au centre. Deux canvas :
              l'un derrière l'objet, l'autre devant
     fiche    passe sous une fiche plus large que haute, fait le tour de
              son bord droit et ressort au-dessus. Deux canvas aussi
     vague    traverse toute la largeur en ondulant
     noeud    une boucle autour d'un point, avec deux longs pans
     anse     la même boucle, pans presque horizontaux
     boucle   une grande boucle sur toute la largeur
   data-plan    : arriere, avant, ou absent (tout le ruban)
   data-echelle : taille (1 = la hauteur du canvas vaut 2 unités)
   data-x, -y   : décalage du centre, en demi-hauteurs de canvas
   data-ancre   : sélecteur d'un élément. Le ruban se centre dessus et
                  prend son échelle sur sa hauteur, quel que soit l'écran

   Purement décoratif : aucun texte, aucun clic. Si WebGL manque, le canvas
   disparaît et la page est complète sans lui. Le ruban s'arrête dès qu'il
   sort de l'écran, et reste immobile pour qui a demandé moins de mouvement.
   ════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var toiles = document.querySelectorAll('canvas[data-ruban]');
  if (!toiles.length) return;
  var calme = matchMedia('(prefers-reduced-motion: reduce)').matches;

  var LONG = 240, LARG = 8;   // maillage : le long du ruban, et en travers

  /* Points de passage : x, y, z, puis la direction vers laquelle le tissu
     regarde (nx, ny, nz), puis sa largeur. Le centre de l'objet est en 0. */
  var TRACES = {
    cadeau: [
      [-5.20, -1.52, -.30,   .1, .8, .6,  1.0],
      [-3.70, -1.36, -.10,  -.1, .9, .5,  1.1],
      [-2.45, -1.46,  .10,   .3, .5, .8,  1.0],
      [-1.60, -1.20,  .24,  -.2, .7, .7,  1.0],
      [ -.92, -1.18,  .34,  -.5, .3, .8,  1.0],
      [ -.46, -1.02,  .46,  -.5, .1, .9,  1.0],
      [  .08,  -.79,  .54,   .0, .1, 1.,  1.0],
      [  .54,  -.50,  .34,   .8, .1, .6,  1.0],
      [  .69,  -.20, -.02,  1.0, .0, .0,  1.0],
      [  .42,   .06, -.40,   .5, .0,-.9,  1.0],
      [ -.08,   .28, -.50,  -.1, .0,-1.,  1.0],
      [ -.52,   .52, -.26,  -.9, .0,-.4,  1.0],
      [ -.68,   .80,  .06, -1.0, .2, .2,  1.0],
      [ -.40,  1.04,  .20,  -.3, .8, .5,  1.0],
      [  .14,  1.10,  .02,   .2, .9, .4,  1.0],
      [  .70,  1.02, -.20,   .1, .6, .8,  1.1],
      [ 1.30,  1.22, -.30,  -.3, .5, .8,  1.1],
      [ 2.10,  1.70, -.30,   .0, .6, .8,  1.0]
    ],
    fiche: [
      [-4.60, -1.02, -.10,   .1, .8, .6,  1.0],
      [-3.40, -1.34,  .02,  -.1, .7, .7,  1.0],
      [-2.20, -1.18,  .16,   .2, .5, .8,  1.0],
      [-1.20, -1.24,  .30,  -.1, .5, .9,  1.0],
      [ -.20, -1.16,  .42,   .1, .3, 1.,  1.0],
      [  .74, -1.00,  .40,   .3, .2, .9,  1.0],
      [ 1.36,  -.64,  .10,  1.0, .1, .3,  1.0],
      [ 1.24,  -.16, -.36,   .6, .1,-.8,  1.0],
      [  .50,   .32, -.50,  -.1, .1,-1.,  1.0],
      [ -.50,   .80, -.42,  -.7, .2,-.6,  1.0],
      [-1.02,  1.22, -.24,  -.9, .4, .3,  1.0],
      [ -.52,  1.50, -.14,  -.2, .9, .4,  1.0],
      [  .34,  1.36, -.16,   .2, .8, .5,  1.0],
      [ 1.30,  1.30, -.20,   .0, .6, .8,  1.0],
      [ 2.30,  1.66, -.20,  -.2, .6, .8,  1.0],
      [ 3.40,  1.50, -.20,   .0, .6, .8,  1.0]
    ],
    vague: [
      [-3.4,  .10, -.2,   .2, .9, .4,  1.0],
      [-2.4, -.20,  .1,  -.1, .5, .9,  1.1],
      [-1.4,  .22,  .3,   .5, .1, .9,  1.0],
      [ -.5,  .02,  .0,   .1, .9, .4,   .9],
      [  .4, -.30, -.2,  -.4, .4, .8,  1.1],
      [ 1.3,  .06,  .1,   .2, .1, 1.,  1.1],
      [ 2.3,  .34,  .3,  -.2, .9, .4,  1.0],
      [ 3.4,  .02,  .0,   .3, .4, .9,  1.0]
    ],
    noeud: [
      [-4.80, -1.62, -.2,   .1, .8, .6,  1.0],
      [-3.60, -1.56,  .0,  -.1, .7, .7,  1.0],
      [-2.40, -1.50,  .2,   .2, .5, .8,  1.0],
      [-1.25, -1.10,  .4,   .1, .3, .9,  1.0],
      [ -.22,  -.44,  .4,   .3, .1, .9,  1.0],
      [  .58,   .22,  .1,   .9, .2, .3,  1.0],
      [  .44,   .74, -.2,   .4, .9, .2,  1.0],
      [ -.20,   .80, -.4,  -.5, .8, .4,  1.0],
      [ -.56,   .34, -.4,  -.9, .1, .4,  1.0],
      [ -.10,  -.22, -.3,  -.3, .3, .9,  1.0],
      [  .80,  -.62, -.1,   .2, .6, .8,  1.0],
      [ 1.80,  -.46,  .1,  -.1, .8, .6,  1.0],
      [ 2.90,  -.72,  .0,   .2, .5, .8,  1.0]
    ],
    anse: [
      [-4.90,  -.58, -.2,   .1, .8, .6,  1.0],
      [-3.70,  -.72,  .0,  -.1, .7, .7,  1.0],
      [-2.45,  -.86,  .2,   .2, .5, .8,  1.0],
      [-1.25,  -.76,  .4,   .1, .3, .9,  1.0],
      [ -.22,  -.38,  .4,   .3, .1, .9,  1.0],
      [  .58,   .22,  .1,   .9, .2, .3,  1.0],
      [  .44,   .74, -.2,   .4, .9, .2,  1.0],
      [ -.20,   .80, -.4,  -.5, .8, .4,  1.0],
      [ -.56,   .34, -.4,  -.9, .1, .4,  1.0],
      [ -.10,  -.22, -.3,  -.3, .3, .9,  1.0],
      [  .80,  -.62, -.1,   .2, .6, .8,  1.0],
      [ 1.80,  -.46,  .1,  -.1, .8, .6,  1.0],
      [ 3.10,  -.70,  .0,   .2, .5, .8,  1.0],
      [ 4.40,  -.40,  .0,   .2, .5, .8,  1.0]
    ],
    boucle: [
      [-3.6, -.50, -.2,   .1, .8, .6,  1.0],
      [-2.3, -.62,  .0,  -.2, .6, .8,  1.0],
      [-1.1, -.42,  .3,   .2, .3, .9,  1.0],
      [ -.1, -.06,  .4,   .4, .1, .9,  1.0],
      [  .62, .40,  .1,   .9, .2, .3,  1.0],
      [  .36, .84, -.2,   .3, .9, .2,  1.0],
      [ -.30, .78, -.4,  -.6, .6, .5,  1.0],
      [ -.52, .28, -.4,  -.9, .1, .4,  1.0],
      [  .10,-.20, -.3,  -.2, .4, .9,  1.0],
      [ 1.1, -.52, -.1,   .2, .6, .8,  1.0],
      [ 2.3, -.30,  .1,  -.1, .8, .6,  1.0],
      [ 3.6, -.62,  .0,   .2, .5, .8,  1.0]
    ]
  };

  var SOMMETS = [
    'attribute vec3 p, d, n; attribute vec2 a;',
    'uniform float ratio, ech, large; uniform mediump float ombre; uniform vec2 dec;',
    'varying vec3 vN; varying float vZ; varying vec2 vU;',
    'void main(){',
    '  float v = a.y * (1. + ombre * .30);',
    '  vec3 q = p + d * v * large + n * (v * v - .4) * large * .20 * (1. - ombre);',   // léger creux : un tissu n'est pas une planche
    '  vN = normalize(n - d * v * .42); vZ = p.z; vU = a;',
    '  vec2 e = (q.xy + vec2(.02, -.075) * ombre) * ech / (1. - q.z * .14) + dec;',
    '  gl_Position = vec4(e.x / ratio, e.y, -q.z * .25 + ombre * .02, 1.);',
    '}'
  ].join('\n');

  var PIXELS = [
    'precision mediump float;',
    'varying vec3 vN; varying float vZ; varying vec2 vU;',
    'uniform float plan, ombre, nuit;',
    'void main(){',
    '  if (plan > .5 && vZ < 0.) discard;',
    '  if (plan < -.5 && vZ >= 0.) discard;',
    '  float u = vU.x, bouts = smoothstep(0., .05, u) * smoothstep(1., .95, u);',
    '  if (ombre > .5) { float o = .34 * pow(1. - min(abs(vU.y), 1.), 1.4) * smoothstep(.16, .42, vZ); gl_FragColor = vec4(vec3(.09, .05, .22) * o, o); return; }',
    '  vec3 n = normalize(vN); n *= n.z < 0. ? -1. : 1.;',
    '  vec3 violet = vec3(.385, .220, .680), bleu = vec3(.270, .410, .720), turq = vec3(.125, .650, .665);',
    '  vec3 base = mix(violet, bleu, smoothstep(.20, .50, u)); base = mix(base, turq, smoothstep(.46, .84, u));',
    '  vec3 l1 = normalize(vec3(-.35, .80, .55)), l2 = normalize(vec3(.75, -.10, .65));',
    '  float d1 = max(dot(n, l1), 0.), d2 = max(dot(n, l2), 0.);',
    '  float sp = pow(max(dot(n, normalize(l1 + vec3(0., 0., 1.))), 0.), 26.);',
    '  float sp2 = pow(max(dot(n, normalize(l2 + vec3(0., 0., 1.))), 0.), 60.);',
    '  float bord = pow(1. - abs(n.z), 2.2);',
    '  float fil = 1. + .012 * sin(vU.y * 70.);',                                       // le grain du satin
    '  vec3 c = base * (.62 + .48 * d1 + .16 * d2) * fil;',
    '  vec3 clair = mix(base, vec3(1.), .72);',
    '  c = mix(c, clair, sp * .62 + sp2 * .28 + bord * .20);',
    '  c *= mix(.86, 1.04, smoothstep(-.5, .5, vZ));',                                   // ce qui est loin est à peine plus sombre
    '  c += nuit * base * .10;',
    '  float al = smoothstep(1., .94, abs(vU.y)) * bouts;',
    '  gl_FragColor = vec4(c * al, al);',
    '}'
  ].join('\n');

  function norme(x, y, z) { return Math.sqrt(x * x + y * y + z * z) || 1; }

  /* Le tracé à l'instant t : centre, travers et face, pour chaque pas. */
  function filer(pts, t, etire, out) {
    var n = pts.length - 3, k = 0, i, j, c, m = new Float32Array(7);
    var P = filer.P || (filer.P = new Float32Array((LONG + 1) * 7));
    for (i = 0; i <= LONG; i++) {
      var g = i / LONG * n, s = Math.min(Math.floor(g), n - 1), f = g - s, f2 = f * f, f3 = f2 * f;
      var a = pts[s], b = pts[s + 1], d = pts[s + 2], e = pts[s + 3];
      for (c = 0; c < 7; c++)
        m[c] = .5 * (2 * b[c] + (d[c] - a[c]) * f + (2 * a[c] - 5 * b[c] + 4 * d[c] - e[c]) * f2 + (3 * b[c] - a[c] - 3 * d[c] + e[c]) * f3);
      // Le souffle : une onde lente court le long du tissu.
      var u = i / LONG;
      m[0] *= etire;
      m[0] += Math.sin(t * .42 + u * 11) * .016;
      m[1] += Math.sin(t * .55 + u * 8.5) * .030;
      m[3] += Math.sin(t * .38 + u * 13) * .20;
      m[4] += Math.cos(t * .46 + u * 10) * .20;
      for (c = 0; c < 7; c++) P[i * 7 + c] = m[c];
    }
    for (i = 0; i <= LONG; i++) {
      var o = i * 7, av = Math.max(i - 1, 0) * 7, ap = Math.min(i + 1, LONG) * 7;
      var tx = P[ap] - P[av], ty = P[ap + 1] - P[av + 1], tz = P[ap + 2] - P[av + 2], l = norme(tx, ty, tz);
      tx /= l; ty /= l; tz /= l;
      var nx = P[o + 3], ny = P[o + 4], nz = P[o + 5], q = nx * tx + ny * ty + nz * tz;
      nx -= q * tx; ny -= q * ty; nz -= q * tz; l = norme(nx, ny, nz); nx /= l; ny /= l; nz /= l;
      var dx = (ty * nz - tz * ny) * P[o + 6], dy = (tz * nx - tx * nz) * P[o + 6], dz = (tx * ny - ty * nx) * P[o + 6];
      for (j = 0; j <= LARG; j++) {
        out[k++] = P[o]; out[k++] = P[o + 1]; out[k++] = P[o + 2];
        out[k++] = dx; out[k++] = dy; out[k++] = dz;
        out[k++] = nx; out[k++] = ny; out[k++] = nz;
      }
    }
  }

  function atelier(cv) {
    var gl = cv.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'low-power' });
    if (!gl) return null;
    function piece(type, src) {
      var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
    }
    var vs = piece(gl.VERTEX_SHADER, SOMMETS), fs = piece(gl.FRAGMENT_SHADER, PIXELS);
    if (!vs || !fs) return null;
    var pr = gl.createProgram(); gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
    gl.useProgram(pr);

    var uv = [], idx = [], i, j;
    for (i = 0; i <= LONG; i++) for (j = 0; j <= LARG; j++) uv.push(i / LONG, j / LARG * 2 - 1);
    for (i = 0; i < LONG; i++) for (j = 0; j < LARG; j++) {
      var k = i * (LARG + 1) + j;
      idx.push(k, k + 1, k + LARG + 1, k + 1, k + LARG + 2, k + LARG + 1);
    }
    function attr(nom, taille, pas, dep) {
      var a = gl.getAttribLocation(pr, nom); if (a < 0) return;
      gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, taille, gl.FLOAT, false, pas, dep);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(uv), gl.STATIC_DRAW); attr('a', 2, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
    var corps = new Float32Array((LONG + 1) * (LARG + 1) * 9);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, corps.byteLength, gl.DYNAMIC_DRAW);
    attr('p', 3, 36, 0); attr('d', 3, 36, 12); attr('n', 3, 36, 24);
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    var U = {}; ['ratio', 'ech', 'dec', 'plan', 'nuit', 'large', 'ombre'].forEach(function (n) { U[n] = gl.getUniformLocation(pr, n); });
    var nom = TRACES[cv.dataset.ruban] ? cv.dataset.ruban : 'vague', pts = TRACES[nom];
    var plan = { arriere: -1, avant: 1 }[cv.dataset.plan] || 0;
    var ech = parseFloat(cv.dataset.echelle || '1'), dx = parseFloat(cv.dataset.x || '0'), dy = parseFloat(cv.dataset.y || '0');
    var large = parseFloat(cv.dataset.largeur || '.115');
    var ancre = cv.dataset.ancre ? document.querySelector(cv.dataset.ancre) : null;
    var sombre = cv.hasAttribute('data-nuit') ? 1 : 0, avecOmbre = cv.hasAttribute('data-ombre');
    var W = 0, H = 0;

    function mesurer() {
      W = cv.clientWidth; H = cv.clientHeight;
      var r = Math.min(window.devicePixelRatio || 1, 2);
      var w = Math.round(W * r), h = Math.round(H * r);
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
      if (ancre && H) {
        // offset* et non getBoundingClientRect : l'objet peut flotter ou pivoter, le ruban, non.
        var x = ancre.offsetWidth / 2, y = ancre.offsetHeight / 2, e = ancre;
        while (e && e !== cv.offsetParent) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; }
        x -= cv.offsetLeft; y -= cv.offsetTop;
        ech = ancre.offsetHeight / H * parseFloat(cv.dataset.echelle || '1');
        dx = (x - W / 2) / (H / 2); dy = (H / 2 - y) / (H / 2);
      }
    }
    mesurer();
    if ('ResizeObserver' in window) { var ro = new ResizeObserver(mesurer); ro.observe(cv); if (ancre) ro.observe(ancre); }
    else window.addEventListener('resize', mesurer);

    return function (t) {
      if (W < 2 || H < 2) { mesurer(); if (W < 2 || H < 2) return; }
      var ratio = W / H;
      filer(pts, t, nom === 'vague' || nom === 'boucle' ? Math.max(ratio * .5 / ech, .62) : 1, corps);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, corps);
      gl.viewport(0, 0, cv.width, cv.height);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform1f(U.ratio, ratio); gl.uniform1f(U.ech, ech); gl.uniform2f(U.dec, dx, dy);
      gl.uniform1f(U.plan, plan); gl.uniform1f(U.nuit, sombre); gl.uniform1f(U.large, large);
      if (avecOmbre) {
        gl.depthMask(false); gl.uniform1f(U.ombre, 1);
        gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0); gl.depthMask(true);
      }
      gl.uniform1f(U.ombre, 0);
      gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0);
    };
  }

  var actifs = [];
  Array.prototype.forEach.call(toiles, function (cv) {
    cv.setAttribute('aria-hidden', 'true');
    var peindre = atelier(cv);
    if (!peindre) { cv.style.display = 'none'; return; }
    actifs.push({ cv: cv, peindre: peindre, vu: true });
    cv.classList.add('ruban-pret');
  });
  if (!actifs.length) return;

  function tout(t) { for (var i = 0; i < actifs.length; i++) if (actifs[i].vu) actifs[i].peindre(t); }
  if (calme) {
    var fige = function () { requestAnimationFrame(function () { tout(3); }); };
    fige(); window.addEventListener('resize', fige); window.addEventListener('load', fige);
    return;
  }
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { actifs.forEach(function (r) { if (r.cv === e.target) r.vu = e.isIntersecting; }); });
    }, { rootMargin: '80px' });
    actifs.forEach(function (r) { io.observe(r.cv); });
  }
  // Un seul temps pour tous : les deux moitiés d'un même ruban restent raccord.
  var t0 = performance.now();
  (function tour(n) {
    requestAnimationFrame(tour);
    if (document.hidden) return;
    tout(3 + (n - t0) / 1000);
  })(t0);
})();
