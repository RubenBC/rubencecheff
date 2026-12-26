/* ═══════════════════════════════════════
   RADIO EN DIRECTO  (v65)
   Ventana emergente con vinilo, que se puede minimizar a una burbuja
   movible visible en cualquier pestaña de la app.
   - MP3/AAC: el <audio> las reproduce de forma nativa.
   - M3U8 (HLS): se usa hls.js si el navegador no sabe reproducir HLS él solo.
   - Nombre de canción/grupo: no se intenta (la mayoría de emisoras no lo dan
     al navegador); siempre se muestra el nombre de la emisora + "En directo".
   Solo suena una emisora a la vez.
═══════════════════════════════════════ */
(function () {
  'use strict';

  // Secciones de la lista (en este orden)
  const GROUPS = [
    { key: 'es',     name: 'España' },
    { key: 'custom', name: 'Otras emisoras' },
  ];

  // Emisoras de serie. Expuestas en window.RADIO_BUILTIN para que el panel
  // de Admin pueda listarlas y ofrecer borrarlas (tabla radio_hidden_builtin).
  // Las demás se añaden desde Admin (tabla radio_stations), con su estilo y comentario.
  // Los enlaces http:// de la lista original van en https:// (http no suena en la app).
  const E = (id, name, desc, url) => ({ id: 'es_' + id, group: 'es', flag: '🇪🇸', name, desc, type: 'audio', url });
  const BUILTIN = [
    E('los40',        'LOS40',         'Pop, hits actuales y clásicos',            'https://playerservices.streamtheworld.com/api/livestream-redirect/Los40.mp3'),
    E('los40classic', 'LOS40 Classic', 'Rock y pop clásicos',                      'https://playerservices.streamtheworld.com/api/livestream-redirect/LOS40_CLASSIC.mp3'),
    E('los40urban',   'LOS40 Urban',   'Reggaetón, trap, hip-hop y música urbana',  'https://playerservices.streamtheworld.com/api/livestream-redirect/LOS40_URBAN.mp3'),
    E('los40dance',   'LOS40 Dance',   'Dance, house y electrónica comercial',      'https://playerservices.streamtheworld.com/api/livestream-redirect/LOS40_DANCE.mp3'),
    E('kissfm',       'KISS FM',       'Pop/rock de los 80, 90 y 2000',             'https://kissfm.kissfmradio.cires21.com/kissfm.mp3'),
    E('dial',         'Cadena Dial',   'Pop español',                               'https://playerservices.streamtheworld.com/api/livestream-redirect/CADENADIAL.mp3'),
    E('cadena100',    'Cadena 100',    'Pop-rock y éxitos',                         'https://cadena100-streamers-mp3.flumotion.com/cope/cadena100.mp3'),
    E('rockfm',       'Rock FM',       'Rock clásico',                              'https://flucast26-h-cloud.flumotion.com/cope/rockfm-low.mp3'),
    E('radiole',      'Radiolé',       'Música española, copla, flamenco y rumba',  'https://playerservices.streamtheworld.com/api/livestream-redirect/RADIOLE.mp3'),
  ];
  window.RADIO_BUILTIN = BUILTIN;

  function STATIONS_LIST() {
    const hidden = new Set(typeof hiddenBuiltinStations !== 'undefined' ? hiddenBuiltinStations : []);
    const builtin = BUILTIN.filter(s => !hidden.has(s.id));
    const custom = (typeof customStations !== 'undefined' ? customStations : []).map(s => ({
      id: 'custom_' + s.id, group: 'custom', flag: '📻', name: s.name, type: s.type || 'audio', url: s.url,
      desc: [s.style, s.comment].map(x => (x || '').trim()).filter(Boolean).join(' · ') || 'Emisora añadida',
    }));
    return builtin.concat(custom);
  }

  // ───────── Favoritas (en este dispositivo) ─────────
  const LS_FAVS = 'rubencechef-radio-favs';
  let favs = [];
  try { favs = JSON.parse(localStorage.getItem(LS_FAVS)) || []; } catch (e) { favs = []; }
  const isFav = id => favs.includes(id);
  window.radioToggleFav = function (id, e) {
    if (e) e.stopPropagation();
    favs = isFav(id) ? favs.filter(x => x !== id) : favs.concat(id);
    try { localStorage.setItem(LS_FAVS, JSON.stringify(favs)); } catch (err) {}
    render();
  };
  window.radioToggleFavCurrent = function () { if (current) radioToggleFav(current); };

  let current = null;   // id de la emisora sonando/cargando, o null
  let status = 'idle';  // 'idle' | 'connecting' | 'playing' | 'paused' | 'error'
  let hls = null;
  let pausedAt = 0;      // cuándo se pausó (para volver al directo si la pausa fue larga)
  let alarmPaused = false; // la pausó una alarma/timer: se reanuda sola al detenerla
  const LIVE_RESYNC_MS = 20000;

  const $ = id => document.getElementById(id);

  /* ───────── volumen (solo de la radio, no del sistema) ─────────
     audio.volume es un control del propio elemento <audio>: ajusta qué
     fracción del volumen del dispositivo usa este sonido en concreto, sin
     tocar el volumen general de Windows/Android ni el de otras apps. */
  const LS_VOL = 'rubencechef-radio-volume';
  let volume = 100;       // 0-100, lo que se ve en el slider
  let volBeforeMute = 100; // para restaurar al quitar el silencio
  try { const v = parseInt(localStorage.getItem(LS_VOL), 10); if (Number.isFinite(v) && v >= 0 && v <= 100) volume = v; } catch (e) {}
  if (volume > 0) volBeforeMute = volume;

  function applyVolume() {
    const a = $('radioAudio');
    if (a) a.volume = volume / 100;
    const slider = $('radioVolSlider'), pct = $('radioVolPct'), icon = $('radioVolIcon'), btn = $('radioVolBtn');
    if (slider) { slider.value = volume; slider.style.setProperty('--val', volume + '%'); }
    if (pct) pct.textContent = volume + '%';
    if (icon) icon.textContent = volume === 0 ? 'volume_off' : volume < 50 ? 'volume_down' : 'volume_up';
    if (btn) btn.setAttribute('aria-label', volume === 0 ? 'Quitar silencio' : 'Silenciar');
  }

  window.radioSetVolume = function (v) {
    volume = Math.max(0, Math.min(100, parseInt(v, 10) || 0));
    if (volume > 0) volBeforeMute = volume;
    try { localStorage.setItem(LS_VOL, String(volume)); } catch (e) {}
    applyVolume();
  };

  window.radioToggleMute = function () {
    radioSetVolume(volume > 0 ? 0 : volBeforeMute);
  };
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const audio = () => $('radioAudio');

  function stopHls() {
    if (hls) { try { hls.destroy(); } catch (e) {} hls = null; }
  }

  window.radioPlayPause = function () {
    if (!current) return;
    alarmPaused = false;
    if (status === 'error') { radioToggle(current); return; } // reintentar desde cero
    const a = audio();
    if (status === 'playing' || status === 'connecting') {
      try { a.pause(); } catch (e) {}
      status = 'paused';
      pausedAt = Date.now();
      render();
    } else if (status === 'paused') {
      // Es radio en directo: si la pausa fue larga, reanudar el búfer daría
      // audio atrasado (o la conexión ya se habría cortado). Mejor reconectar.
      if (Date.now() - pausedAt > LIVE_RESYNC_MS) { const id = current; radioStop(); radioToggle(id); return; }
      status = 'connecting';
      tries = 0;
      const st = currentStation();
      if (!st) { radioStop(); return; }
      startWatch(st);
      render();
      const my = connId;
      a.play().catch(e => { if (!(e && e.name === 'AbortError') && status === 'connecting') retry(st, my); });
    }
  };

  window.radioBubblePlayPause = function (e) {
    e.stopPropagation();
    if (bubbleDragged) { bubbleDragged = false; return; } // era un arrastre agarrando el botón
    radioPlayPause();
  };

  // Cuando suena un timer o alarma, la radio se pausa para que se oiga bien
  // la melodía, y se reanuda sola al pulsar Detener (reconecta al directo si
  // la alarma ha sonado un buen rato). Si ya estaba en pausa o parada, no se toca.
  window.radioAlarmStart = function () {
    if (!current || !(status === 'playing' || status === 'connecting')) return;
    try { audio().pause(); } catch (e) {}
    status = 'paused';
    pausedAt = Date.now();
    alarmPaused = true;
    render();
  };
  window.radioAlarmEnd = function () {
    const resume = alarmPaused && current && status === 'paused';
    alarmPaused = false;
    if (resume) radioPlayPause(); else render();
  };

  window.radioStop = function () {
    alarmPaused = false;
    const a = audio();
    if (a) { try { a.pause(); } catch (e) {} a.removeAttribute('src'); try { a.load(); } catch (e) {} }
    connId++; stopWatch();
    stopHls();
    current = null;
    status = 'idle';
    renderRadio();
  };

  window.radioToggle = function (id) {
    if (current === id && status === 'paused') { radioPlayPause(); return; }
    if (current === id && status !== 'error') { radioStop(); return; }
    radioStop();
    const st = STATIONS_LIST().find(s => s.id === id);
    if (!st) return;
    current = id;
    status = 'connecting';
    renderRadio();

    applyVolume(); // por si el <audio> se ha vuelto a crear o venía de una prueba en Admin
    tries = 0;
    connect(st);
  };

  /* ───────── conexión con vigilancia (v236) ─────────
     Antes, si el servidor no contestaba, se quedaba en "Conectando…" sin fin.
     Ahora: si no llegan datos se vuelve a conectar sola, y si tampoco, da error.
     Si llegan datos (aunque sea despacio) no se corta: reconectar la retrasaría más. */
  const NO_DATA_MS = 8000;    // sin recibir nada: reconectar
  const MAX_WAIT_MS = 30000;  // recibe algo pero no llega a sonar: reconectar
  const SLOW_MS = 5000;       // a partir de aquí se avisa de que va lenta
  const MAX_TRIES = 2;        // reconexiones automáticas antes de dar error
  let tries = 0, connId = 0, watchTimer = null, waitStart = 0, lastData = 0, slow = false;

  function stopWatch() { clearInterval(watchTimer); watchTimer = null; slow = false; }

  function startWatch(st) {
    stopWatch();
    const my = connId;
    waitStart = lastData = Date.now();
    watchTimer = setInterval(() => {
      if (my !== connId || status !== 'connecting') { stopWatch(); return; }
      const now = Date.now();
      if (now - lastData > NO_DATA_MS || now - waitStart > MAX_WAIT_MS) { retry(st, my); return; }
      if (!slow && now - waitStart > SLOW_MS) { slow = true; renderRadio(); }
    }, 1000);
  }

  function fail() { connId++; stopWatch(); stopHls(); status = 'error'; renderRadio(); }

  function retry(st, my) {
    if (my !== connId || current !== st.id) return; // aviso de una conexión anterior
    if (tries >= MAX_TRIES) { fail(); return; }
    tries++;
    connId++;
    stopWatch(); stopHls();
    status = 'connecting';
    renderRadio();
    const wait = connId;
    // Pequeña espera: si el fallo es inmediato, no gastar los intentos de golpe
    setTimeout(() => { if (wait === connId && current === st.id && status === 'connecting') connect(st); }, 1000);
  }

  function connect(st) {
    const my = ++connId;
    const mine = () => my === connId && current === st.id;
    const a = audio();
    a.onerror = () => { if (mine() && !(status === 'paused')) retry(st, my); };
    a.onprogress = a.onloadedmetadata = () => { if (mine()) lastData = Date.now(); };
    a.onwaiting = () => { if (mine() && status === 'playing') { status = 'connecting'; startWatch(st); renderRadio(); } };
    a.onplaying = () => { if (mine()) { tries = 0; stopWatch(); status = 'playing'; renderRadio(); } };
    // Solo cuenta como pausa si estaba sonando (p. ej. el sistema cortó el audio).
    // El 'pause' del stop de la emisora anterior llega tarde y no debe marcar "En pausa".
    a.onpause = () => { if (mine() && status === 'playing') { status = 'paused'; pausedAt = Date.now(); renderRadio(); } };
    startWatch(st);
    const play = () => a.play().catch(e => {
      if (!mine() || status !== 'connecting' || (e && e.name === 'AbortError')) return;
      if (e && e.name === 'NotAllowedError') fail(); else retry(st, my); // sin permiso no sirve reintentar
    });

    if (st.type === 'hls' && !a.canPlayType('application/vnd.apple.mpegurl')) {
      // v210: hls.js se descarga la primera vez que hace falta
      const lib = typeof Hls !== 'undefined' ? Promise.resolve() : loadScriptOnce(HLS_URL);
      lib.then(() => {
        if (!mine() || status !== 'connecting') return;
        if (!Hls.isSupported()) { fail(); return; }
        hls = new Hls();
        hls.on(Hls.Events.FRAG_LOADED, () => { if (mine()) lastData = Date.now(); });
        hls.on(Hls.Events.ERROR, (evt, data) => { if (data && data.fatal && status !== 'paused') retry(st, my); });
        hls.loadSource(st.url);
        hls.attachMedia(a);
        play();
      }).catch(() => { if (mine()) retry(st, my); });
    } else {
      a.src = st.url;
      play();
    }
  }

  // Al entrar en la pestaña Radio se abre ya la conexión con los servidores
  // (favoritas primero), para ahorrar ese tiempo al tocar una emisora.
  let lastWarm = 0;
  function warmUp(list) {
    if (Date.now() - lastWarm < 60000) return;
    lastWarm = Date.now();
    document.querySelectorAll('link[data-radio-warm]').forEach(l => l.remove());
    const hosts = new Set();
    list.slice().sort((x, y) => isFav(y.id) - isFav(x.id)).forEach(s => { try { hosts.add(new URL(s.url).origin); } catch (e) {} });
    [...hosts].slice(0, 8).forEach(h => {
      const l = document.createElement('link');
      l.rel = 'preconnect'; l.href = h; l.dataset.radioWarm = '1';
      document.head.appendChild(l);
    });
  }

  function statusText() {
    if (status === 'connecting') return tries > 0 ? 'Reconectando…' : slow ? 'Va lenta, sigue conectando…' : 'Conectando…';
    if (status === 'playing') return 'En directo';
    if (status === 'paused' && alarmPaused) return 'En pausa · está sonando una alarma';
    if (status === 'paused') return 'En pausa';
    if (status === 'error') return 'No se pudo conectar · toca para reintentar';
    return '';
  }

  function currentStation() { return current ? STATIONS_LIST().find(s => s.id === current) : null; }

  /* ───────── pestaña Radio y burbuja ─────────
     La radio es una pestaña más del menú inferior. Si sale de ella mientras
     suena, aparece la burbuja con sus controles en las demás pestañas. */
  const onRadioPage = () => !!$('radioPage') && $('radioPage').classList.contains('active');

  // Compatibilidad: todo lo que antes "abría la ventana" ahora va a la pestaña
  window.openRadioModal = function () {
    if (typeof showPage === 'function') showPage('radio', document.getElementById('nav-radio'));
    else render();
  };
  // Para app.js: ¿está la radio sonando (o conectando)? Así las recargas
  // automáticas (resumen de las 07:30, aviso del admin) no la cortan.
  window.radioIsActive = () => current !== null && (status === 'playing' || status === 'connecting');

  window.radioBubbleClick = function (e) {
    if (bubbleDragged) { bubbleDragged = false; return; } // fue un arrastre, no un toque
    openRadioModal();
  };

  window.radioBubbleStop = function (e) {
    e.stopPropagation();
    if (bubbleDragged) { bubbleDragged = false; return; } // era un arrastre agarrando el botón
    radioStop();
    hideBubble();
  };

  function showBubble() {
    const b = $('radioBubble');
    if (!b) return;
    if (b.style.display !== 'flex') {
      b.style.display = 'flex';
      restoreBubblePosition();
    }
    renderBubble();
  }
  function hideBubble() {
    const b = $('radioBubble');
    if (b) b.style.display = 'none';
  }

  // Mantiene la burbuja siempre dentro de la pantalla visible. Se usa al
  // restaurar su posición, al arrastrarla y al cambiar el tamaño/orientación
  // de la pantalla (si no, una posición guardada en horizontal podía quedar
  // fuera de la pantalla al volver a vertical, y la burbuja "desaparecía").
  function clampBubbleXY(x, y) {
    const b = $('radioBubble');
    const margin = 10;
    const maxX = window.innerWidth - b.offsetWidth - margin;
    const maxY = window.innerHeight - b.offsetHeight - margin;
    return [Math.min(Math.max(x, margin), Math.max(margin, maxX)), Math.min(Math.max(y, margin), Math.max(margin, maxY))];
  }

  function reclampBubble() {
    const b = $('radioBubble');
    if (!b || b.style.display !== 'flex' || b.style.left === 'auto' || !b.style.left) return;
    const [x, y] = clampBubbleXY(parseFloat(b.style.left), parseFloat(b.style.top));
    b.style.left = x + 'px'; b.style.top = y + 'px';
  }
  window.addEventListener('resize', reclampBubble);
  window.addEventListener('orientationchange', () => setTimeout(reclampBubble, 200));

  /* ───────── arrastrar la burbuja por la pantalla ───────── */
  let bubbleDragged = false;
  (function setupBubbleDrag() {
    const b = document.getElementById('radioBubble');
    if (!b) return;
    let sx = 0, sy = 0, ox = 0, oy = 0, dragging = false;

    function onDown(e) {
      const p = e.touches ? e.touches[0] : e;
      dragging = true; bubbleDragged = false;
      sx = p.clientX; sy = p.clientY;
      const r = b.getBoundingClientRect();
      ox = r.left; oy = r.top;
      b.style.transition = 'none';
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onUp);
    }
    function onMove(e) {
      if (!dragging) return;
      const p = e.touches ? e.touches[0] : e;
      const dx = p.clientX - sx, dy = p.clientY - sy;
      if (Math.abs(dx) > 6 || Math.abs(dy) > 6) bubbleDragged = true;
      const [x, y] = clampBubbleXY(ox + dx, oy + dy);
      b.style.left = x + 'px'; b.style.top = y + 'px';
      b.style.right = 'auto'; b.style.bottom = 'auto';
    }
    function onUp() {
      dragging = false;
      b.style.transition = '';
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      try {
        localStorage.setItem('rubencechef-radio-bubble-pos', JSON.stringify({ left: b.style.left, top: b.style.top }));
      } catch (e) {}
    }
    b.addEventListener('pointerdown', onDown);
  })();

  function restoreBubblePosition() {
    const b = $('radioBubble');
    if (!b) return;
    try {
      const saved = JSON.parse(localStorage.getItem('rubencechef-radio-bubble-pos'));
      const lx = saved && parseFloat(saved.left), ly = saved && parseFloat(saved.top);
      if (saved && Number.isFinite(lx) && Number.isFinite(ly)) {
        b.style.left = lx + 'px'; b.style.top = ly + 'px';
        b.style.right = 'auto'; b.style.bottom = 'auto';
        // el tamaño real solo se conoce una vez pintada (display:flex ya
        // aplicado antes de llamar aquí); reclamplamos en el siguiente frame
        requestAnimationFrame(reclampBubble);
        return;
      }
    } catch (e) {}
    // posición por defecto: esquina inferior derecha, encima del menú
    b.style.left = 'auto'; b.style.top = 'auto';
    b.style.right = '14px'; b.style.bottom = 'calc(84px + env(safe-area-inset-bottom))';
  }

  /* ───────── pintado ───────── */
  function renderBubble() {
    const v = $('radioBubbleVinyl');
    if (!v) return;
    v.classList.toggle('spinning', status === 'playing');
    v.classList.toggle('connecting', status === 'connecting');
    v.classList.toggle('error', status === 'error');
    const st = currentStation();
    const nameEl = $('radioBubbleName');
    if (nameEl) nameEl.textContent = st ? st.name : '';
    const icon = $('radioBubblePlayIcon');
    if (icon) icon.textContent = (status === 'playing' || status === 'connecting') ? 'pause' : (status === 'error' ? 'refresh' : 'play_arrow');
  }

  window.renderRadio = function () {
    render();
  };

  function render() {
    applyVolume(); // refleja el volumen guardado en el deslizador cada vez que se pinta la pestaña
    const list = $('radioList');
    if (!list) return;
    const st = currentStation();
    if (current && !st) { radioStop(); return; } // la emisora que sonaba se ha borrado

    const all = STATIONS_LIST();
    if (onRadioPage()) warmUp(all);
    const favList = all.filter(x => isFav(x.id));

    const card = s => {
      const active = current === s.id;
      const cls = 'radio-card' + (active ? (status === 'error' ? ' error' : ' active') : '');
      let badge;
      if (!active) badge = `<span class="radio-card-flag">${s.flag || '📻'}</span>`;
      else if (status === 'playing') badge = '<span class="radio-eq"><i></i><i></i><i></i></span>';
      else if (status === 'connecting') badge = '<span class="material-symbols-outlined spin">progress_activity</span>';
      else if (status === 'paused') badge = '<span class="material-symbols-outlined">pause</span>';
      else badge = '<span class="material-symbols-outlined">error</span>';
      const fav = isFav(s.id);
      return `<div class="${cls}" role="button" tabindex="0" data-id="${esc(s.id)}" onclick="radioToggle(this.dataset.id)">
        <div class="radio-card-badge">${badge}</div>
        <div class="radio-card-text">
          <div class="radio-card-name">${esc(s.name)}</div>
          <div class="radio-card-desc">${esc(active && status !== 'playing' ? statusText() : s.desc)}</div>
        </div>
        <button class="radio-fav-btn${fav ? ' on' : ''}" data-id="${esc(s.id)}" onclick="radioToggleFav(this.dataset.id, event)" aria-label="${fav ? 'Quitar de favoritas' : 'Añadir a favoritas'}">
          <span class="material-symbols-outlined">star</span>
        </button>
      </div>`;
    };
    const section = (title, items, icon) => items.length
      ? `<div class="radio-section">${icon ? `<span class="material-symbols-outlined">${icon}</span>` : ''}${esc(title)}<span class="radio-section-count">${items.length}</span></div>` + items.map(card).join('')
      : '';

    // Favoritas arriba; el resto por secciones (sin repetir las favoritas)
    let html = section('Favoritas', favList, 'star');
    GROUPS.forEach(g => { html += section(g.name, all.filter(x => x.group === g.key && !isFav(x.id))); });
    list.innerHTML = html || '<div class="radio-empty">No hay emisoras.</div>';

    // vinilo, aguja y "ahora suena"
    const vinyl = $('radioVinyl'), arm = $('radioTonearm'), icon = $('radioVinylIcon');
    const playingLike = status === 'playing' || status === 'connecting';
    if (vinyl) vinyl.classList.toggle('spinning', status === 'playing');
    if (arm) arm.classList.toggle('down', playingLike);
    if (icon) icon.textContent = status === 'error' ? 'error' : 'radio';

    const nameEl = $('radioNpName'), subEl = $('radioNpSub'), descEl = $('radioNpDesc');
    if (nameEl && subEl) {
      subEl.classList.remove('error', 'live');
      if (!st) {
        nameEl.textContent = 'Elige una emisora';
        subEl.textContent = 'Toca una de la lista para escucharla';
        if (descEl) descEl.textContent = '';
      } else {
        nameEl.textContent = st.name;
        subEl.textContent = statusText();
        if (status === 'playing') subEl.classList.add('live');
        if (status === 'error') subEl.classList.add('error');
        if (descEl) descEl.textContent = st.desc || '';
      }
    }

    // controles de reproducción
    const playBtn = $('radioPlayPauseBtn'), playIcon = $('radioPlayPauseIcon'), stopBtn = $('radioStopBtn'), favBtn = $('radioFavBtn');
    if (playBtn && playIcon && stopBtn) {
      playBtn.disabled = !current;
      stopBtn.disabled = !current;
      playIcon.textContent = (status === 'playing' || status === 'connecting') ? 'pause' : (status === 'error' ? 'refresh' : 'play_arrow');
      playBtn.setAttribute('aria-label', status === 'playing' || status === 'connecting' ? 'Pausar' : 'Reproducir');
    }
    if (favBtn) {
      favBtn.disabled = !current;
      favBtn.classList.toggle('on', !!current && isFav(current));
    }

    // burbuja: solo fuera de la pestaña Radio y si hay algo puesto
    if (current && !onRadioPage()) showBubble(); else hideBubble();
    renderBubble();

    // icono del menú inferior: puntito si suena algo aunque la ventana esté minimizada
    const nav = $('nav-radio');
    if (nav) nav.classList.toggle('radio-active', !!current);
  }

  document.addEventListener('DOMContentLoaded', render);
})();
