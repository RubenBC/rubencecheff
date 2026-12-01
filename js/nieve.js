/* ❄️ NIEVE — decoración fija (sin modos ni ajustes). Canvas de copos de distintas formas entre la barra de arriba y el menú de
   abajo, sin tapar ni bloquear nada. Para quitarla: borrar este archivo y su <script> en index.html (y #nieveLayer en styles.css). */
(function () {
  'use strict';
  var running = false, raf = 0, last = 0, W = 0, H = 0, dpr = 1;
  var canvas, ctx, flakes = [], ro = null, placeTimers = [], layer, resizeT = 0;

  function rnd(a, b) { return a + Math.random() * (b - a); }

  // ── Nieve: 4 formas (punto, estrella, cristal, hexágono) y tamaños distintos ──
  function newFlake(initial) {
    var r = Math.random(), type, s;
    if (r < 0.42)      { type = 0; s = rnd(1.6, 4.2); }
    else if (r < 0.62) { type = 1; s = rnd(3.5, 7); }
    else if (r < 0.84) { type = 2; s = rnd(6, 11); }
    else               { type = 3; s = rnd(4, 8); }
    return { x: rnd(0, W), y: initial ? rnd(0, H) : -rnd(6, 20), s: s, type: type,
             vy: rnd(14, 24) + s * 2.2, amp: rnd(6, 24), fr: rnd(0.5, 1.2), ph: rnd(0, 6.28),
             rot: rnd(0, 6.28), vr: rnd(-0.7, 0.7), a: rnd(0.7, 1) };
  }
  function target() { return Math.max(8, Math.min(21, Math.round(W * H / 50000))); } // v155: 50% de nieve
  function resize() {
    if (!canvas) return;
    var w = layer.clientWidth, h = layer.clientHeight;
    if (!w || !h) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = w; H = h;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var n = target();
    while (flakes.length < n) flakes.push(newFlake(true));
    if (flakes.length > n) flakes.length = n;
  }
  function drawFlake(f, dark) {
    var s = f.s, c = dark ? '#eaf4ff' : '#5f8fc4';
    ctx.save();
    ctx.translate(f.sx, f.y); ctx.rotate(f.rot); ctx.globalAlpha = f.a;
    ctx.strokeStyle = c; ctx.fillStyle = '#fff'; ctx.lineCap = 'round';
    if (f.type === 0) {                       // copo redondo
      ctx.beginPath(); ctx.arc(0, 0, s, 0, 6.2832); ctx.fill();
      if (!dark) { ctx.lineWidth = 0.9; ctx.stroke(); }
    } else if (f.type === 1) {                // estrella de 6 puntas
      ctx.lineWidth = Math.max(1.1, s / 4.5);
      ctx.beginPath();
      for (var i = 0; i < 3; i++) { var a = i * 1.0472; ctx.moveTo(-Math.cos(a) * s, -Math.sin(a) * s); ctx.lineTo(Math.cos(a) * s, Math.sin(a) * s); }
      ctx.stroke();
    } else if (f.type === 2) {                // cristal con ramitas
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      for (var k = 0; k < 6; k++) {
        var ang = k * 1.0472, ca = Math.cos(ang), sa = Math.sin(ang);
        ctx.moveTo(0, 0); ctx.lineTo(ca * s, sa * s);
        var bx = ca * s * 0.58, by = sa * s * 0.58, bl = s * 0.34;
        ctx.moveTo(bx, by); ctx.lineTo(bx + Math.cos(ang + 0.85) * bl, by + Math.sin(ang + 0.85) * bl);
        ctx.moveTo(bx, by); ctx.lineTo(bx + Math.cos(ang - 0.85) * bl, by + Math.sin(ang - 0.85) * bl);
      }
      ctx.stroke();
    } else {                                  // hexágono con radios
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (var j = 0; j < 6; j++) { var an = j * 1.0472; var px = Math.cos(an) * s, py = Math.sin(an) * s; if (j) ctx.lineTo(px, py); else ctx.moveTo(px, py); }
      ctx.closePath(); ctx.stroke();
      ctx.beginPath();
      for (var m = 0; m < 6; m++) { var am = m * 1.0472; ctx.moveTo(0, 0); ctx.lineTo(Math.cos(am) * s * 0.55, Math.sin(am) * s * 0.55); }
      ctx.stroke();
    }
    ctx.restore();
  }
  function frame(t) {
    if (!running) return;
    raf = requestAnimationFrame(frame);
    var dt = Math.min(0.05, (t - last) / 1000); last = t;
    if (!W || !H) { resize(); return; }
    var dark = document.body.classList.contains('dark');
    var wind = Math.sin(t / 5000) * 9;
    ctx.clearRect(0, 0, W, H);
    for (var i = 0; i < flakes.length; i++) {
      var f = flakes[i];
      f.y += f.vy * dt; f.x += wind * dt; f.ph += f.fr * dt; f.rot += f.vr * dt;
      if (f.x < -20) f.x = W + 20; else if (f.x > W + 20) f.x = -20;
      f.sx = f.x + Math.sin(f.ph) * f.amp;
      if (f.y > H + 14) flakes[i] = newFlake(false);
      else drawFlake(f, dark);
    }
  }


  function place() {
    var tb = document.getElementById('mainTopbar') || document.querySelector('.topbar');
    var nav = document.querySelector('.bottom-nav');
    var root = document.documentElement.style;
    if (tb) root.setProperty('--nv-top', Math.round(tb.getBoundingClientRect().bottom) + 'px');
    if (nav) root.setProperty('--nv-bottom', Math.round(nav.getBoundingClientRect().height) + 'px');
    resize();
  }
  function onResize() { clearTimeout(resizeT); resizeT = setTimeout(place, 120); }
  function start() {
    if (running) return;
    running = true;
    layer = document.createElement('div'); layer.id = 'nieveLayer'; layer.setAttribute('aria-hidden', 'true');
    canvas = document.createElement('canvas'); layer.appendChild(canvas); ctx = canvas.getContext('2d');
    document.body.appendChild(layer);
    place();
    window.addEventListener('resize', onResize);
    [300, 1200, 3000].forEach(function (t) { placeTimers.push(setTimeout(place, t)); });
    if (window.ResizeObserver) {
      ro = new ResizeObserver(place);
      var a = document.getElementById('mainTopbar'), b = document.querySelector('.bottom-nav');
      if (a) ro.observe(a); if (b) ro.observe(b);
    }
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
