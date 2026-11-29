/* ═══════════════════════════════════════
   TEMPORIZADORES Y ALARMAS
   - Puedes tener VARIOS a la vez (timers y alarmas mezclados)
   - Timer: atajos de minutos o tiempo manual, con nombre opcional
   - Alarma a una hora concreta, con nombre opcional
   - Al terminar suena una melodía fuerte en bucle hasta pulsar "Detener"
   - Puntualidad con la pestaña en segundo plano (PC): conteo en Web Worker
     y melodía programada por adelantado en el reloj de audio
   - Solo Android: opción "Reloj" → avisa también en la app Reloj del móvil
   - Usa la hora real (Date.now) y se guarda en localStorage
═══════════════════════════════════════ */
(function () {
  'use strict';

  const LS_KEY = 'rubencechef-timer';
  const LS_CLOCK = 'rubencechef-timer-clock';
  const LOOP_MS = 4000;              // un ciclo: 4 tonos (~1 s) + 3 s de silencio
  const PRE_MS = 30 * 60000;         // programa la melodía cuando faltan ≤ 30 min
  const IS_ANDROID = /Android/i.test(navigator.userAgent);
  const $ = id => document.getElementById(id);

  let tab = 'timer';                 // 'timer' | 'alarm' | 'list'
  let runs = [];                     // [{ id, type, endAt, totalMs, pausedLeft, label, name, clock, ringing }]
  let tickId = null, worker = null, vibId = null, lastPre = 0;
  let audioCtx = null, master = null, sched = null, wakeLock = null;
  let baseTitle = document.title;

  /* ───────── utilidades ───────── */
  function pad(n) { return String(n).padStart(2, '0'); }
  function esc(s) { return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
  function newId() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }

  function fmtClock(ms) {
    const t = Math.max(0, Math.ceil(ms / 1000));
    const h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), s = t % 60;
    return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
  }
  function fmtLeftHuman(ms) {
    const mins = Math.max(1, Math.ceil(ms / 60000));
    const h = Math.floor(mins / 60), m = mins % 60;
    return h > 0 ? `${h} h ${m} min` : `${m} min`;
  }
  function fmtHM(ts) { const d = new Date(ts); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; }

  // "5" · "3,5" · "1:30" (mm:ss) → milisegundos, o NaN
  function parseToMs(str) {
    let s = String(str || '').trim().replace(',', '.');
    if (!s) return NaN;
    if (s.includes(':')) {
      const [a, b] = s.split(':');
      const m = parseInt(a, 10), sec = parseInt(b, 10);
      if (isNaN(m) || isNaN(sec) || sec < 0 || sec > 59) return NaN;
      return (m * 60 + sec) * 1000;
    }
    const v = parseFloat(s);
    return isNaN(v) ? NaN : Math.round(v * 60000);
  }

  function save() {
    try {
      if (runs.length) localStorage.setItem(LS_KEY, JSON.stringify(runs.map(r => Object.assign({}, r, { ringing: false }))));
      else localStorage.removeItem(LS_KEY);
    } catch (e) {}
  }

  function clockEnabled() {
    try { return IS_ANDROID && localStorage.getItem(LS_CLOCK) === '1'; } catch (e) { return false; }
  }

  const anyRinging = () => runs.some(r => r.ringing);
  const firstRinging = () => runs.find(r => r.ringing) || null;
  const nextRun = () => runs.filter(r => r.pausedLeft == null && !r.ringing).sort((a, b) => a.endAt - b.endAt)[0] || null;
  const findRun = id => runs.find(r => r.id === id) || null;

  /* ───────── audio ───────── */
  function ensureAudio() {
    try {
      if (!audioCtx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        audioCtx = new AC();
        // compresor para poder subir el volumen sin que sature
        const comp = audioCtx.createDynamicsCompressor();
        comp.threshold.value = -18; comp.ratio.value = 6;
        master = audioCtx.createGain();
        master.gain.value = 1.0;
        master.connect(comp); comp.connect(audioCtx.destination);
      }
      if (audioCtx.state === 'suspended') audioCtx.resume();
    } catch (e) {}
    return audioCtx;
  }

  /* ───────── 🎅 "Jo jo jo" de Papá Noel (señal horaria del modo Navidad) ─────────
     Voz sintetizada, sin archivos: cascabeles + tres "jo" graves (onda de sierra con vibrato que
     pasa por filtros de vocal "o") y un soplido de "j" al inicio de cada uno. */
  function hoSynth(ctx, dest, t0) {
    const sine = (f, t, dur, vol) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + 0.02);
    };
    // cascabeles del trineo
    [2093, 2637, 3136, 2349, 2794, 3520].forEach((f, k) => { sine(f, t0 + k * 0.065, 0.4, 0.07); sine(f * 1.5, t0 + k * 0.065, 0.2, 0.025); });
    const noiseBuf = ctx.createBuffer(1, Math.round(ctx.sampleRate * 0.09), ctx.sampleRate);
    const nd = noiseBuf.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = (Math.random() * 2 - 1) * (1 - i / nd.length);
    const HOS = [[128, 98], [116, 88], [104, 74]];       // tono de arranque y de caída de cada "jo"
    const FORM = [[460, 6, 1.0], [830, 8, 0.7], [2550, 10, 0.12]]; // formantes de la "o": frecuencia, Q, ganancia
    HOS.forEach(([fa, fb], i) => {
      const t = t0 + 0.6 + i * 0.47, dur = 0.31;
      // garganta: onda de sierra con caída de tono y vibrato
      const osc = ctx.createOscillator(); osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(fa, t); osc.frequency.linearRampToValueAtTime(fb, t + dur);
      const lfo = ctx.createOscillator(), lg = ctx.createGain();
      lfo.frequency.value = 5.6; lg.gain.value = 2.4; lfo.connect(lg); lg.connect(osc.frequency);
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, t);
      env.gain.exponentialRampToValueAtTime(0.9, t + 0.05);
      env.gain.setValueAtTime(0.9, t + dur * 0.55);
      env.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.05);
      osc.connect(env);
      FORM.forEach(([f, q, v]) => {
        const bp = ctx.createBiquadFilter(), g = ctx.createGain();
        bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = q; g.gain.value = v * 2.2;
        env.connect(bp); bp.connect(g); g.connect(dest);
      });
      // pecho: un poco de graves para que la voz no suene fina
      const lp = ctx.createBiquadFilter(), lpg = ctx.createGain();
      lp.type = 'lowpass'; lp.frequency.value = 260; lpg.gain.value = 0.8;
      env.connect(lp); lp.connect(lpg); lpg.connect(dest);
      osc.start(t); lfo.start(t); osc.stop(t + dur + 0.08); lfo.stop(t + dur + 0.08);
      // la "j" del principio: soplido
      const ns = ctx.createBufferSource(); ns.buffer = noiseBuf;
      const hp = ctx.createBiquadFilter(), ng = ctx.createGain();
      hp.type = 'bandpass'; hp.frequency.value = 1500; hp.Q.value = 0.8; ng.gain.value = 0.35;
      ns.connect(hp); hp.connect(ng); ng.connect(dest); ns.start(t - 0.03);
    });
    return 0.6 + HOS.length * 0.47 + 0.1; // duración total en segundos
  }
  // Lo llama el modo Navidad cada hora en punto (y el botón "Probar" de Admin). No suena si hay una alarma sonando o si el navegador aún no permite audio.
  window.playHoHoHo = function () {
    if (anyRinging()) return false;
    const ctx = ensureAudio();
    if (!ctx || ctx.state !== 'running' || !master) return false;
    hoSynth(ctx, master, ctx.currentTime + 0.05);
    return true;
  };

  function beep(freq, t, dur, bus, list) {
    const ctx = audioCtx;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.9, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    g.connect(bus);
    [['square', 0.45], ['triangle', 1.0]].forEach(([type, vol]) => {
      const o = ctx.createOscillator(), og = ctx.createGain();
      o.type = type; o.frequency.value = freq; og.gain.value = vol;
      o.connect(og); og.connect(g);
      o.start(t); o.stop(t + dur + 0.02);
      list.push({ o, end: t + dur + 0.02 });
    });
  }

  // Tono de la alarma. Cada nota: [frecuencia Hz, inicio (s), duración (s)].
  // Tras cada ciclo hay una pausa de 3 s antes de repetir.
  const PAUSE_S = 3;
  // Estribillo de "Jingle Bells" (James Lord Pierpont, 1857, dominio público),
  // una octava arriba para que se oiga bien en la cocina.
  // Notas: [frecuencia, duración en tiempos]. Se convierte al formato de TONES.
  const JB = (() => {
    const E = 659.25, G = 783.99, C = 523.25, D = 587.33, F = 698.46;
    const beat = 0.2;
    const notes = [
      [E, 1], [E, 1], [E, 2],           // jin-gle bells
      [E, 1], [E, 1], [E, 2],           // jin-gle bells
      [E, 1], [G, 1], [C, 1.5], [D, 0.5], [E, 4],   // jin-gle all the way
      [F, 1], [F, 1], [F, 1.5], [F, 0.5],           // oh what fun it
      [F, 1], [E, 1], [E, 1], [E, 0.5], [E, 0.5],   // is to ride in a
      [E, 1], [D, 1], [D, 1], [E, 1], [D, 2], [G, 2], // one-horse o-pen sleigh
    ];
    let t = 0;
    return notes.map(([f, b]) => { const n = [f, t, Math.max(0.1, b * beat * 0.85)]; t += b * beat; return n; });
  })();

  // Inicio del "Dies Irae" (canto gregoriano, siglo XIII, autor desconocido,
  // de dominio público): la frase que el cine lleva un siglo citando como "la
  // melodía del mal" (El resplandor, El rey león, Star Wars...).
  const DI = (() => {
    const A = 220.00, B = 246.94, C = 261.63, D = 293.66;
    const beat = 0.26;
    const notes = [
      [C, 1], [B, 1], [C, 1], [A, 1], [B, 1], [C, 1], [C, 1], [C, 2],
      [B, 1], [C, 1], [D, 1], [C, 1], [B, 1], [A, 1], [B, 1], [C, 3],
    ];
    let t = 0;
    return notes.map(([f, b]) => { const n = [f, t, Math.max(0.12, b * beat * 0.9)]; t += b * beat; return n; });
  })();

  // De serie hay siempre 3 melodías fijas (nunca dependen de red, nunca fallan);
  // el admin puede añadir más subiendo un MIDI, que se guardan aparte (ids largos).
  const BUILTIN_MELODIES = [
    { id: '1', name: 'Tono clásico' },
    { id: 'jingle', name: 'Villancico (Jingle Bells)' },
    { id: 'diesirae', name: 'Dies Irae' },
  ];
  const TONES = { 1: [[880, 0, 0.15], [1108.7, 0.16, 0.15], [1318.5, 0.32, 0.15], [1760, 0.48, 0.5]], jingle: JB, diesirae: DI };
  // Ids de las melodías que ha subido el admin (no las de serie): son las únicas que
  // dependen de una descarga y usan el "reproducir ya mismo" en vez de "preparar con
  // antelación" (ver más abajo), porque una melodía subida puede tardar en llegar o
  // fallar, mientras que las de serie están siempre listas al instante.
  let customMelodyIds = new Set();
  let defaultMelodyId = '1';
  // Con un modo de temporada que traiga melodía propia (Navidad → Jingle Bells), esa es la predeterminada de los timers nuevos.
  const effDefault = () => (window.SEASON_MELODY && TONES[window.SEASON_MELODY]) ? window.SEASON_MELODY : defaultMelodyId;
  let _lastCustom = [], _lastDefId = '1';
  // El desplegable arranca ya con las 3 de serie (sin esperar a app.js), para que nunca se
  // quede vacío aunque la llamada de más abajo llegue antes de que este archivo esté listo.
  { const sel0 = document.getElementById('timerMelodySelect'); if (sel0 && !sel0.innerHTML) sel0.innerHTML = BUILTIN_MELODIES.map(m => `<option value="${m.id}">${m.id === '1' ? '★ ' : ''}${m.name}</option>`).join(''); }

  // Lista de melodías para el desplegable del timer (la rellena app.js con las que
  // haya guardadas) y cuál es la predeterminada para un timer/alarma nuevos.
  let _melodyOptionsReady = false; // false = lo que hay en el <select> es solo el arranque de emergencia, no una elección real
  window.setMelodyOptions = function (customList, defaultId) {
    _lastCustom = customList || []; _lastDefId = defaultId;
    customMelodyIds = new Set((customList || []).map(m => m.id));
    defaultMelodyId = (defaultId && (TONES[defaultId] || customMelodyIds.has(defaultId))) ? defaultId : '1';
    const sel = $('timerMelodySelect');
    if (sel) {
      // Solo se respeta lo que hubiera elegido si ya hubo antes una lista de verdad
      // (si no, lo que hay es el "1" del arranque de emergencia, no una elección)
      const keep = _melodyOptionsReady ? sel.value : null;
      sel.innerHTML = BUILTIN_MELODIES.concat(customList || [])
        .map(m => `<option value="${esc(m.id)}">${m.id === effDefault() ? '★ ' : ''}${esc(m.name)}</option>`).join('');
      sel.value = (keep && [...sel.options].some(o => o.value === keep)) ? keep : effDefault();
      _melodyOptionsReady = true;
    }
  };
  // Al activar/quitar un modo con melodía propia: vuelve a marcar la predeterminada en el desplegable.
  window.refreshMelodyDefault = function () { _melodyOptionsReady = false; window.setMelodyOptions(_lastCustom, _lastDefId); };
  // La melodía subida por el admin (a diferencia de las de serie) llega en un
  // segundo paso, cuando termina de descargarse: aquí se le añaden sus notas.
  window.setMelodyTone = function (id, notes) {
    if (Array.isArray(notes) && notes.length) TONES[id] = notes; else delete TONES[id];
  };

  // Tono con el que suena un timer/alarma: el que se eligió al crearlo, o la
  // melodía predeterminada si no se guardó ninguno (timers de antes de este cambio).
  const ringToneOf = r => (r && r.tone && (TONES[r.tone] || customMelodyIds.has(r.tone))) ? r.tone : effDefault();
  // Cualquier id desconocido (una melodía subida que se ha borrado, o un "Tono 2"
  // de versiones muy antiguas) usa el tono clásico en vez de romper la melodía.
  const toneOf = n => (TONES[n] ? n : 1);
  const toneLoopS = n => Math.max.apply(null, TONES[toneOf(n)].map(x => x[1] + x[2])) + PAUSE_S;

  // v149 — Las melodías de serie se "pintan" UNA vez en un buffer de audio (nota a nota, con la
  // misma envolvente y la misma mezcla cuadrada+triangular de antes) y se reproducen en bucle con
  // un único nodo. Antes se programaban cientos de osciladores por adelantado (Jingle Bells: ~60
  // por vuelta × 10 vueltas), lo que en un PC flojo podía hacer que el audio se cortara o fallara.
  const loopBuffers = {};
  function getLoopBuffer(tone) {
    const ctx = audioCtx, key = toneOf(tone) + '@' + ctx.sampleRate;
    if (loopBuffers[key]) return loopBuffers[key];
    const sr = ctx.sampleRate, notes = TONES[toneOf(tone)];
    const len = Math.round(toneLoopS(tone) * sr);
    const buf = ctx.createBuffer(1, len, sr), d = buf.getChannelData(0);
    notes.forEach(([f, off, dur]) => {
      const i0 = Math.round(off * sr), n = Math.min(len - i0, Math.round((dur + 0.02) * sr)), A = 0.012;
      for (let i = 0; i < n; i++) {
        const t = i / sr;
        const g = t < A ? 0.0001 * Math.pow(0.9 / 0.0001, t / A)
                : t < dur ? 0.9 * Math.pow(0.0001 / 0.9, (t - A) / (dur - A)) : 0;
        if (g <= 0) continue;
        const ph = 2 * Math.PI * f * t;
        let sq = 0; // cuadrada sin armónicos por encima de Nyquist (como el oscilador del navegador)
        for (let k = 1; k * f < sr / 2; k += 2) sq += Math.sin(k * ph) / k;
        d[i0 + i] += g * (0.45 * (4 / Math.PI) * sq + (2 / Math.PI) * Math.asin(Math.sin(ph)));
      }
    });
    return (loopBuffers[key] = buf);
  }

  // Una melodía subida por el admin (a diferencia de las 3 de serie) se
  // reproduce aparte, con el mismo mecanismo sencillo y ya probado del botón
  // "Escuchar" de Admin → Sonido (tocar las notas ya mismo y volver a
  // empezar al terminar), en vez del sistema de programar-con-antelación que
  // usan las melodías de serie. Ese sistema depende del reloj interno del
  // audio y de tenerlo todo listo con minutos de margen; para un archivo que
  // puede tardar en descargarse o cambiar en cualquier momento, tocarlo al
  // momento es más fiable.
  let melodyLoopTimer = null, melodyLoopBus = null, melodyLoopOscs = [], melodyLoopId = null;
  function stopMelodyLoop() {
    if (melodyLoopTimer) { clearTimeout(melodyLoopTimer); melodyLoopTimer = null; }
    if (melodyLoopBus) { try { melodyLoopBus.disconnect(); } catch (e) {} melodyLoopBus = null; }
    melodyLoopOscs.forEach(o => { try { o.stop(); } catch (e) {} });
    melodyLoopOscs = []; melodyLoopId = null;
  }
  function startMelodyLoop(id) {
    const ctx = ensureAudio();
    if (!ctx || audioCtx.state !== 'running' || !TONES[id] || !TONES[id].length) return false;
    stopMelodyLoop();
    melodyLoopId = id;
    const playOnce = () => {
      if (!anyRinging() || ringToneOf(firstRinging()) !== id) { stopMelodyLoop(); return; }
      const notes = TONES[id]; if (!notes || !notes.length) { stopMelodyLoop(); return; }
      const bus = audioCtx.createGain(); bus.connect(master);
      melodyLoopBus = bus; melodyLoopOscs = [];
      const t0 = audioCtx.currentTime + 0.05;
      let maxEnd = 0.3;
      notes.forEach(([f, off, dur]) => { beep(f, t0 + off, dur, bus, melodyLoopOscs); maxEnd = Math.max(maxEnd, off + dur); });
      melodyLoopTimer = setTimeout(playOnce, (maxEnd + PAUSE_S) * 1000);
    };
    playOnce();
    return true;
  }
  // Tono que está sonando AHORA MISMO de verdad (para saber si hay que cambiar de melodía
  // cuando dejan de sonar varios timers/alarmas a la vez con tonos distintos)
  function currentPlayingTone() { return melodyLoopTimer ? melodyLoopId : (sched ? sched.tone : null); }

  function scheduleFrom(base, minLoops, forEnd, tone) {
    cancelScheduled();
    const bus = audioCtx.createGain();
    bus.connect(master);
    const src = audioCtx.createBufferSource();
    src.buffer = getLoopBuffer(tone); src.loop = true;
    src.connect(bus); src.start(base);
    sched = { bus, src, base, forEnd: forEnd || 0, tone: tone, loopS: toneLoopS(tone) };
  }

  // (antes mantenía programados 60 s de osciladores; con el bucle de buffer ya no hace falta, se deja por compatibilidad)
  function topUp() {}

  function cancelScheduled() {
    if (!sched) return;
    try { sched.src.stop(); } catch (e) {}
    try { sched.bus.disconnect(); } catch (e) {}
    sched = null;
  }

  // Deja la melodía lista para que suene EXACTAMENTE cuando termine el próximo timer/alarma,
  // aunque la pestaña esté dormida. Solo hay una melodía programada: la del más cercano.
  function refreshSched() {
    if (anyRinging()) return;                       // ya hay melodía sonando
    const n = nextRun();
    if (!n) { cancelScheduled(); return; }
    if (customMelodyIds.has(ringToneOf(n))) { cancelScheduled(); return; } // esta se decide y arranca justo al sonar, no antes
    if (sched && sched.forEnd === n.endAt && sched.tone === ringToneOf(n)) return;  // ya está programada para este
    cancelScheduled();
    const ctx = ensureAudio();
    if (!ctx) return;
    const doIt = () => {
      if (sched || anyRinging() || audioCtx.state !== 'running') return;
      const nx = nextRun();
      if (!nx) return;
      const left = nx.endAt - Date.now();
      if (left <= 0 || left > PRE_MS) return;
      scheduleFrom(audioCtx.currentTime + left / 1000, 10, nx.endAt, ringToneOf(nx));
    };
    if (ctx.state === 'running') doIt();
    else ctx.resume().then(doIt).catch(() => {});
  }

  function vibrate() { if (navigator.vibrate) { try { navigator.vibrate([400, 200, 400]); } catch (e) {} } }

  function startMelody() {
    vibrate();
    if (!vibId) vibId = setInterval(vibrate, LOOP_MS);
    const tone = ringToneOf(firstRinging());
    const isCustom = customMelodyIds.has(tone);
    if (isCustom) cancelScheduled(); else stopMelodyLoop(); // solo una de las dos formas de sonar a la vez
    const ctx = ensureAudio();
    const go = () => {
      if (!anyRinging() || !audioCtx || audioCtx.state !== 'running') return false;
      if (isCustom) { if (!melodyLoopTimer && !startMelodyLoop(tone)) return false; }
      else { if (!sched) scheduleFrom(audioCtx.currentTime + 0.05, 1, 0, tone); topUp(); }
      return true;
    };
    if (go()) return;
    // El navegador bloquea el audio (no hubo toque previo): descarta lo programado y arranca en el primer toque
    cancelScheduled(); stopMelodyLoop();
    const unlock = () => { ensureAudio(); setTimeout(go, 60); };
    ['pointerdown', 'touchstart', 'keydown'].forEach(ev =>
      document.addEventListener(ev, unlock, { once: true, passive: true }));
    if (ctx) ctx.resume().then(go).catch(() => {});
  }

  function stopMelody() {
    cancelScheduled();
    stopMelodyLoop();
    if (vibId) { clearInterval(vibId); vibId = null; }
    if (navigator.vibrate) { try { navigator.vibrate(0); } catch (e) {} }
  }

  // Escuchar una melodía de prueba (Admin → Sonido). Devuelve su duración en segundos.
  let previewNodes = null;
  window.timerStopPreview = function () {
    if (!previewNodes) return;
    try { previewNodes.bus.disconnect(); } catch (e) {}
    previewNodes.oscs.forEach(x => { try { x.o.stop(); } catch (e) {} });
    previewNodes = null;
  };
  window.timerPlayNotes = function (notes) {
    const ctx = ensureAudio();
    window.timerStopPreview();
    if (!ctx || !notes || !notes.length) return 0;
    const bus = audioCtx.createGain(); bus.connect(master);
    const oscs = [], t0 = audioCtx.currentTime + 0.1;
    notes.forEach(([f, off, dur]) => beep(f, t0 + off, dur, bus, oscs));
    previewNodes = { bus, oscs };
    return Math.max.apply(null, notes.map(n => n[1] + n[2]));
  };
  // Igual, pero para una melodía YA guardada (de serie o subida), por su id
  window.timerPreviewSaved = function (id, btn) {
    const notes = TONES[id];
    if (!notes || !notes.length) return 0;
    const secs = window.timerPlayNotes(notes);
    if (btn) { btn.setAttribute('data-mel-playing', '1'); btn.innerHTML = '<span class="material-symbols-outlined">stop</span>'; }
    setTimeout(() => { if (btn) { btn.removeAttribute('data-mel-playing'); btn.innerHTML = '<span class="material-symbols-outlined">play_arrow</span>'; } }, (secs + 0.4) * 1000);
    return secs;
  };

  /* ───────── pantalla encendida mientras corre ───────── */
  async function acquireWakeLock() {
    try {
      if ('wakeLock' in navigator && !wakeLock) {
        wakeLock = await navigator.wakeLock.request('screen');
        wakeLock.addEventListener('release', () => { wakeLock = null; });
      }
    } catch (e) {}
  }
  function releaseWakeLock() {
    try { if (wakeLock) wakeLock.release(); } catch (e) {}
    wakeLock = null;
  }

  /* ───────── motor: el conteo lo lleva un Web Worker ───────── */
  function startTick() {
    stopTick();
    try {
      if (!worker) {
        const src = 'let id=null;onmessage=e=>{clearInterval(id);id=null;if(e.data==="start")id=setInterval(()=>postMessage(0),250)}';
        worker = new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' })));
        worker.onmessage = tick;
      }
      worker.postMessage('start');
    } catch (e) {
      worker = null;
      tickId = setInterval(tick, 250); // sin Worker: temporizador normal
    }
    tick();
  }
  function stopTick() {
    if (worker) worker.postMessage('stop');
    if (tickId) { clearInterval(tickId); tickId = null; }
  }

  function tick() {
    if (!runs.length) return;
    const now = Date.now();
    runs.slice().forEach(r => {
      if (!r.ringing && r.pausedLeft == null && r.endAt <= now) ring(r);
    });
    if (anyRinging()) topUp();
    else if (now - lastPre > 5000) { lastPre = now; refreshSched(); }
    updateTimes(now);
  }

  function begin() {
    ensureAudio();
    acquireWakeLock();
    save();
    startTick();
    refreshSched();
    render();
  }

  function ring(r) {
    r.ringing = true;
    if (typeof radioAlarmStart === 'function') radioAlarmStart(); // que la radio no tape la alarma
    updateTitle();
    startMelody();
    acquireWakeLock();
    openTimerModal();
    render();
  }

  function updateTitle() {
    const r = firstRinging();
    document.title = r ? '⏰ ¡Tiempo!' + (r.name ? ' ' + r.name.toUpperCase() : '') + ' — ' + baseTitle : baseTitle;
  }

  // Quita un timer/alarma (cancelar o detener cuando suena)
  function removeRun(id) {
    const r = findRun(id);
    if (!r) return null;
    const wasRinging = r.ringing;
    runs = runs.filter(x => x.id !== id);
    if (!anyRinging()) {
      stopMelody();
      if (wasRinging && typeof radioAlarmEnd === 'function') radioAlarmEnd(); // reanudar la radio si la pausó la alarma
    }
    else if (currentPlayingTone() !== ringToneOf(firstRinging())) { cancelScheduled(); stopMelodyLoop(); startMelody(); } // sigue sonando otro con distinto tono
    if (wasRinging && !anyRinging()) tab = runs.length ? 'list' : 'timer';
    updateTitle();
    save();
    if (!runs.length) { stopTick(); releaseWakeLock(); }
    refreshSched();
    render();
    return r;
  }

  /* ───────── Android: avisar también en la app Reloj ───────── */
  function launchClock(r) {
    let url;
    const msg = encodeURIComponent(r.name ? r.name.toUpperCase() : 'RubenceChef');
    if (r.type === 'timer') {
      url = 'intent:#Intent;action=android.intent.action.SET_TIMER;'
          + 'i.android.intent.extra.alarm.LENGTH=' + Math.round(r.totalMs / 1000) + ';'
          + 'S.android.intent.extra.alarm.MESSAGE=' + msg + ';'
          + 'B.android.intent.extra.alarm.SKIP_UI=true;end';
    } else {
      const [h, m] = r.label.split(':').map(Number);
      url = 'intent:#Intent;action=android.intent.action.SET_ALARM;'
          + 'i.android.intent.extra.alarm.HOUR=' + h + ';'
          + 'i.android.intent.extra.alarm.MINUTES=' + m + ';'
          + 'S.android.intent.extra.alarm.MESSAGE=' + msg + ';'
          + 'B.android.intent.extra.alarm.SKIP_UI=true;end';
    }
    try {
      const a = document.createElement('a');
      a.href = url;
      document.body.appendChild(a);
      a.click();
      a.remove();
      showToast('Enviado al Reloj del móvil');
    } catch (e) {}
  }

  // Arranca un timer/alarma nuevo (siempre desde un toque del usuario). Los anteriores siguen en marcha.
  function startRun(r) {
    const nameEl = $('timerNameInput');
    const nm = nameEl ? nameEl.value.trim().slice(0, 40) : '';
    r.id = newId();
    r.ringing = false;
    if (nm && !r.name) r.name = nm;   // el nombre del atajo (p. ej. Patatas) manda; sin nombre no se guarda nada
    if (nameEl) nameEl.value = '';
    const melSel = $('timerMelodySelect');
    r.tone = (melSel && melSel.value) || effDefault();
    if (clockEnabled()) r.clock = true;
    runs.push(r);
    tab = 'list';
    begin();
    if (r.clock) launchClock(r);
  }

  /* ───────── acciones (llamadas desde el HTML) ───────── */
  // El timer se comporta como una pestaña más: su panel se abre por encima de
  // la página pero SIN tapar el menú inferior, y el icono Timer queda marcado.
  // Tocar otra pestaña del menú lo cierra (salvo si está sonando).
  function setTimerNavActive(on) {
    const tBtn = document.getElementById('nav-timer');
    if (!tBtn) return;
    if (on) {
      document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
      tBtn.classList.add('active');
    } else {
      tBtn.classList.remove('active');
      const pg = (typeof currentPage !== 'undefined') ? currentPage : 'recipes';
      document.getElementById('nav-' + pg)?.classList.add('active');
    }
  }
  window.timerNavRestore = function () { setTimerNavActive(false); };

  // Altura del menú inferior → variable CSS, para que el panel del timer se
  // quede justo encima y el menú siga visible y se pueda tocar. En pantallas
  // anchas donde el menú no va abajo, el panel llega hasta el borde.
  function measureNav() {
    const nav = document.getElementById('mainNav');
    if (!nav) return;
    const r = nav.getBoundingClientRect();
    const atBottom = r.height > 0 && r.bottom >= window.innerHeight - 2;
    document.documentElement.style.setProperty('--nav-h', atBottom ? Math.round(window.innerHeight - r.top) + 'px' : '0px');
  }
  window.addEventListener('resize', measureNav);
  window.addEventListener('orientationchange', () => setTimeout(measureNav, 250));
  setTimeout(measureNav, 0);

  window.openTimerModal = function () {
    ensureAudio(); // este toque desbloquea el audio para cuando suene
    const m = $('timerModal');
    if (m.style.display !== 'flex') {
      if (!anyRinging()) tab = runs.length ? 'list' : 'timer';
      openModalNav('timerModal');
    }
    setTimerNavActive(true);
    render();
  };

  window.closeTimerModal = function () {
    if (anyRinging()) return; // sonando solo se cierra con "Detener"
    closeModal('timerModal');
    setTimerNavActive(false);
  };

  // Al tocar otra pestaña del menú: cerrar el panel sin tocar el historial
  // (la navegación que viene detrás sustituye su entrada)
  window.timerCloseForNav = function () {
    const m = $('timerModal');
    if (!m || m.style.display !== 'flex' || anyRinging()) return;
    m.style.display = 'none';
    delete m.dataset.nav;
    document.getElementById('nav-timer')?.classList.remove('active');
  };

  window.setTimerTab = function (t) { tab = t; render(); };

  window.timerToggleClock = function () {
    const on = !clockEnabled();
    try { localStorage.setItem(LS_CLOCK, on ? '1' : '0'); } catch (e) {}
    render();
    showToast(on ? 'Avisará también en el Reloj' : 'Solo en la app');
  };

  window.timerStartMinutes = function (min, name) {
    const r = { type: 'timer', endAt: Date.now() + min * 60000, totalMs: min * 60000, pausedLeft: null };
    if (name) r.name = name;          // atajo con nombre fijo: al terminar sale ese nombre
    startRun(r);
  };

  window.timerStartManual = function () {
    const ms = parseToMs($('timerManualInput').value);
    if (!(ms >= 1000) || ms > 999 * 60000) { showToast('Introduce un tiempo válido (ej. 3,5 o 1:30)'); return; }
    $('timerManualInput').value = '';
    startRun({ type: 'timer', endAt: Date.now() + ms, totalMs: ms, pausedLeft: null });
  };

  window.timerStartAlarm = function () {
    const v = $('alarmInput').value;
    if (!v) { showToast('Elige la hora de la alarma'); return; }
    const [h, m] = v.split(':').map(Number);
    const d = new Date(); d.setHours(h, m, 0, 0);
    if (d.getTime() <= Date.now()) d.setDate(d.getDate() + 1); // ya pasó hoy → mañana
    startRun({ type: 'alarm', endAt: d.getTime(), totalMs: d.getTime() - Date.now(), pausedLeft: null, label: v });
    $('alarmHH').value = ''; $('alarmMM').value = ''; $('alarmInput').value = '';
  };

  // Selector de hora propio (siempre 24 h): dos campos HH y MM que se combinan
  // en #alarmInput con el mismo formato "HH:MM" de siempre, para no tocar el resto.
  function alarmSync() {
    const hh = $('alarmHH').value, mm = $('alarmMM').value;
    $('alarmInput').value = (hh !== '' && mm !== '') ? `${hh.padStart(2, '0')}:${mm.padStart(2, '0')}` : '';
    timerAlarmPreview();
  }
  window.timerAlarmPartInput = function (part) {
    const el = $('alarm' + part);
    let v = el.value.replace(/[^0-9]/g, '').slice(0, 2);
    const max = part === 'HH' ? 23 : 59;
    if (v !== '' && parseInt(v, 10) > max) v = String(max);
    el.value = v;
    if (v.length === 2) { // 2 cifras ya puestas: salta al siguiente campo, o cierra el teclado en el último
      if (part === 'HH') $('alarmMM').focus(); else el.blur();
    }
    alarmSync();
  };
  window.timerAlarmPartBlur = function (part) {
    const el = $('alarm' + part);
    if (el.value !== '') el.value = el.value.padStart(2, '0');
    alarmSync();
  };
  window.timerAlarmPartKey = function (ev, part) {
    if (ev.key === 'Enter') { ev.target.blur(); timerStartAlarm(); return; }
    if (ev.key === 'Backspace' && part === 'MM' && ev.target.value === '') $('alarmHH').focus();
  };

  window.timerPause = function (id) {
    const r = findRun(id);
    if (!r || r.type !== 'timer' || r.pausedLeft != null || r.ringing) return;
    r.pausedLeft = Math.max(0, r.endAt - Date.now());
    save(); refreshSched(); render();
  };

  window.timerResume = function (id) {
    const r = findRun(id);
    if (!r || r.pausedLeft == null) return;
    r.endAt = Date.now() + r.pausedLeft;
    r.pausedLeft = null;
    save(); refreshSched(); render();
  };

  window.timerCancel = function (id) {
    const r = removeRun(id);
    if (r && r.clock) showToast('Cancélalo también en el Reloj');
  };
  window.timerStop = function (id) {   // "Detener" cuando suena
    const r = removeRun(id);
    if (r && r.clock) showToast('Si el Reloj también suena, páralo allí');
  };

  window.timerManualPreview = function () {
    const ms = parseToMs($('timerManualInput').value);
    const d = $('timerDisplay');
    d.textContent = ms >= 1000 && ms <= 999 * 60000 ? fmtClock(ms) : '00:00';
    d.classList.toggle('dim', !(ms >= 1000));
    d.classList.toggle('long', d.textContent.length > 5);
  };

  window.timerAlarmPreview = function () {
    const v = $('alarmInput').value;
    if (!v) { $('timerSub').textContent = 'Elige la hora a la que quieres que suene'; return; }
    const [h, m] = v.split(':').map(Number);
    const d = new Date(); d.setHours(h, m, 0, 0);
    $('timerSub').textContent = d.getTime() > Date.now() ? 'Sonará hoy' : 'Sonará mañana';
  };

  // Para app.js: no recargar la app si algo está sonando o va a sonar pronto
  window.timerIsRinging = () => anyRinging();
  window.timerBlocksReload = () =>
    anyRinging() || runs.some(r => r.pausedLeft == null && r.endAt - Date.now() < 20 * 60000);

  /* ───────── pintado ───────── */
  function rowTexts(r, now) {
    const isT = r.type === 'timer';
    const left = r.pausedLeft != null ? r.pausedLeft : Math.max(0, r.endAt - now);
    const ck = r.clock ? ' · Reloj' : '';
    return {
      time: isT ? fmtClock(left) : r.label,
      sub: r.pausedLeft != null ? 'En pausa' : (isT ? 'Termina a las ' + fmtHM(r.endAt) + ck : 'Faltan ' + fmtLeftHuman(left) + ck),
      pct: isT ? Math.max(0, Math.min(100, (left / r.totalMs) * 100)) : 0
    };
  }

  // Solo actualiza los textos de las filas (no las reconstruye, para no perder toques en los botones)
  function updateTimes(now) {
    runs.forEach(r => {
      const t = $('tt-' + r.id);
      if (!t) return;
      const x = rowTexts(r, now);
      t.textContent = x.time;
      t.classList.toggle('long', x.time.length > 5);
      const s = $('ts-' + r.id); if (s) s.textContent = x.sub;
      const b = $('tb-' + r.id); if (b) b.style.width = x.pct + '%';
    });
    applyWarn(now);
  }

  function rowHtml(r, now, single) {
    const isT = r.type === 'timer';
    const x = rowTexts(r, now);
    const name = (isT ? '⏱ ' : '⏰ ') + esc((r.name || (isT ? 'Timer' : 'Alarma')).toUpperCase());
    let btns = '';
    if (isT && !r.clock) {
      btns += r.pausedLeft != null
        ? `<button class="trow-btn" onclick="timerResume('${r.id}')">Continuar</button>`
        : `<button class="trow-btn" onclick="timerPause('${r.id}')">Pausar</button>`;
    }
    btns += `<button class="trow-btn ghost" onclick="timerCancel('${r.id}')">Cancelar</button>`;
    return `<div class="trow${single ? ' single' : ''}">
      <div class="trow-name">${name}</div>
      <div class="trow-line">
        <div class="trow-time${r.pausedLeft != null ? ' dim' : ''}${x.time.length > 5 ? ' long' : ''}" id="tt-${r.id}">${x.time}</div>
        <div class="trow-btns">${btns}</div>
      </div>
      ${isT ? `<div class="timer-bar"><div class="timer-bar-fill" id="tb-${r.id}" style="width:${x.pct}%"></div></div>` : ''}
      <div class="trow-sub" id="ts-${r.id}">${x.sub}</div>
    </div>`;
  }

  // Últimos 10 s de cualquier timer/alarma en marcha (sin pausar): la ventana parpadea en rojo
  function applyWarn(now) {
    const s = $('timerSheet');
    if (!s) return;
    const warn = !anyRinging() && runs.some(r => r.pausedLeft == null && !r.ringing && r.endAt - now > 0 && r.endAt - now <= 10000);
    s.classList.toggle('warn', warn);
  }

  // Ajusta el tamaño de letra del nombre para que llene el panel sin salirse
  function fitRingText(el) {
    el.style.fontSize = '';
    el.style.overflowWrap = '';                        // normal: las palabras no se parten
    if (!el.clientWidth || !el.clientHeight) return;   // panel aún no visible
    const rg = document.createRange();
    rg.selectNodeContents(el);
    let size = 110;
    for (; size > 26; size -= 3) {
      el.style.fontSize = size + 'px';
      const r = rg.getBoundingClientRect();
      if (r.width <= el.clientWidth - 8 && r.height <= el.clientHeight - 4) break;
    }
    // Último recurso (palabra larguísima): permitir partirla
    if (size <= 26) el.style.overflowWrap = 'anywhere';
  }

  function show(id, on) { const el = $(id); if (el) el.style.display = on ? '' : 'none'; }

  function btn(cls, label, fn) { return `<button class="timer-btn ${cls}" onclick="${fn}">${label}</button>`; }

  function render() {
    const sheet = $('timerSheet');
    if (!sheet) return;
    const rr = firstRinging();
    const ring = !!rr;
    if (!ring && tab === 'list' && !runs.length) tab = 'timer';
    const now = Date.now();

    sheet.classList.toggle('ringing', ring);
    $('timerDisplay').classList.remove('dim');
    $('timerSub').classList.toggle('big', ring);

    // cabecera
    show('timerTabs', !ring);
    show('timerTitle', ring);
    show('timerClose', !ring);
    show('timerTabList', runs.length > 0);
    $('timerTabList').textContent = 'Activos ' + runs.length;
    show('timerClockToggle', !ring && tab !== 'list' && IS_ANDROID);
    $('timerClockToggle').classList.toggle('on', clockEnabled());
    ['timer', 'alarm', 'list'].forEach(t => {
      const el = $('timerTab' + t.charAt(0).toUpperCase() + t.slice(1));
      if (el) el.classList.toggle('active', tab === t);
    });
    if (ring) {
      const more0 = runs.filter(r => r.ringing).length - 1;
      $('timerTitle').textContent = (rr.type === 'alarm' ? '⏰ ¡Alarma!' : '⏱ ¡Tiempo!') + (more0 > 0 ? ` (+${more0} más)` : '');
    }

    // qué se ve en cada modo
    const mode = ring ? 'ring' : tab;
    show('timerDisplay', mode === 'ring' || mode === 'timer');
    show('alarmPicker', mode === 'alarm');
    show('timerNameRow', mode === 'timer' || mode === 'alarm');
    show('timerMelodySelect', mode === 'timer' || mode === 'alarm');
    show('timerSub', mode === 'ring' || mode === 'alarm');
    show('timerPresets', mode === 'timer');
    show('timerManual', mode === 'timer');
    show('timerList', mode === 'list');
    show('timerActions', mode === 'ring' || mode === 'alarm');

    const actions = $('timerActions');
    if (mode === 'ring') {
      // El nombre (en mayúsculas) ocupa todo el panel; "¡Tiempo!" queda pequeño arriba.
      // Sin nombre, se muestra "¡TIEMPO!" / "¡ALARMA!" grande como antes.
      $('timerDisplay').textContent = (rr.name || (rr.type === 'alarm' ? '¡Alarma!' : '¡Tiempo!')).toUpperCase();
      $('timerSub').textContent = rr.type === 'alarm' ? 'Son las ' + rr.label : '';
      actions.innerHTML = btn('stop', 'Detener', `timerStop('${rr.id}')`);
    } else if (mode === 'timer') {
      $('timerDisplay').textContent = '00:00';
      $('timerDisplay').classList.add('dim');
      $('timerManualInput').value = '';
    } else if (mode === 'alarm') {
      actions.innerHTML = btn('', 'Activar alarma', 'timerStartAlarm()');
      window.timerAlarmPreview();
    } else {
      $('timerList').innerHTML = runs.slice().sort((a, b) => (a.pausedLeft != null) - (b.pausedLeft != null) || a.endAt - b.endAt)
        .map(r => rowHtml(r, now, runs.length === 1)).join('');
    }

    $('timerDisplay').classList.toggle('long', $('timerDisplay').textContent.length > 5);
    if (mode === 'ring') fitRingText($('timerDisplay')); else $('timerDisplay').style.fontSize = '';
    applyWarn(now);

    // icono del menú inferior
    const nav = $('nav-timer');
    if (nav) {
      nav.classList.toggle('timer-active', runs.length > 0 && !ring);
      nav.classList.toggle('timer-ringing', ring);
    }
  }

  /* ───────── arranque ───────── */
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) return;
    if (runs.length) acquireWakeLock(); // el sistema suelta el wake lock al ocultar la app
    tick();
  });

  (function restore() {
    try {
      const raw = localStorage.getItem(LS_KEY);
      if (raw) {
        let arr = JSON.parse(raw);
        if (arr && !Array.isArray(arr)) arr = [arr];           // formato antiguo: un solo timer
        runs = (arr || []).filter(r => r && (r.type === 'timer' || r.type === 'alarm')
          && !(r.pausedLeft == null && r.endAt < Date.now() - 30 * 60000)) // caducó hace >30 min
          .map(r => Object.assign({}, r, { id: r.id || newId(), ringing: false }));
        save();
      }
    } catch (e) { runs = []; }
    if (runs.some(r => r.pausedLeft == null)) { acquireWakeLock(); startTick(); }
    else if (runs.length) startTick();
    render();
  })();
})();
