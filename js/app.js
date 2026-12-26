// ═══════════════════════════════════════
//   SUPABASE
// ═══════════════════════════════════════
const { createClient } = supabase;
const sb = createClient(
  'https://rswzirygkeyainerfzjx.supabase.co',
  'sb_publishable_Uno7xmeQJLmvtcyZvtZfQw_IkpEth_y'
);

// ═══════════════════════════════════════
//   CONSTANTES
// ═══════════════════════════════════════
const APP_VERSION = 'v236';
// v168 — imagen genérica para los platos sin foto (está en el repositorio, no en Supabase)
const NO_PHOTO_IMG = 'img/plato-sin-foto.jpg';
// ¿index.html pide una versión de app.js distinta de esta? (pasa si en GitHub
// se sube uno de los dos archivos y el otro no, o aún no se ha publicado)
function versionMismatch() {
  const src = document.querySelector('script[src*="js/app.js"]')?.getAttribute('src') || '';
  const m = src.match(/[?&]v=(\d+)/);
  return !!m && ('v' + m[1]) !== APP_VERSION;
}
// Recarga forzando que se descargue todo de nuevo (no una copia guardada del navegador).
// Con la app instalada, abrirla no siempre coge la versión nueva aunque ya esté subida
// a GitHub; antes había que cerrarla del todo para que se notara. Con esto no hace falta.
// v111 — Antes recargaba sin más: si estabas editando un plato con cambios
// sin guardar, se perdían sin avisar. Ahora pregunta, y al volver te deja
// en la misma ficha o pestaña donde estabas (no siempre en Platos).
async function forceReload() {
  const recipeDirty = document.getElementById('editorPage')?.classList.contains('active') && isRecipeEditorDirty();
  const prodDirty   = document.getElementById('productionEditorPage')?.classList.contains('active') && isProdEditorDirty();
  if (recipeDirty || prodDirty) {
    const ok = await showConfirm({
      title: 'Cambios sin guardar', message: 'Si actualizas ahora perderás los cambios que no has guardado.',
      confirmText: 'Actualizar igualmente', cancelText: 'Seguir editando', icon: 'edit_off',
    });
    if (!ok) return;
  }
  reloadKeepingView();
}

// Aviso de "hay algo nuevo, pulsa para actualizar" arriba del todo: no interrumpe
// a nadie, decide el que esté delante cuándo le viene bien.
function showUpdateBanner(message) {
  if (document.getElementById('updateBanner')) return;
  const b = document.createElement('div');
  b.id = 'updateBanner';
  b.className = 'update-banner';
  b.innerHTML = `<span class="material-symbols-outlined update-banner-icon">new_releases</span>
    <span class="update-banner-text">${escapeHtml(message)}</span>
    <button onclick="forceReload()">Actualizar</button>`;
  document.body.appendChild(b);
}

// Comprueba si hay una versión nueva publicada, sin recargar nada todavía; si la hay,
// muestra un aviso para que el que esté delante decida cuándo actualizar.
async function checkForUpdate() {
  try {
    const res = await fetch(location.pathname + '?chk=' + Date.now(), { cache: 'no-store' });
    if (!res.ok) return;
    const html = await res.text();
    const m = html.match(/js\/app\.js\?v=(\d+)/);
    if (m && ('v' + m[1]) !== APP_VERSION) showUpdateBanner('Hay una versión nueva de la app.');
  } catch (e) {}
}
setInterval(checkForUpdate, 20 * 60 * 1000); // cada 20 min, por si la pantalla se queda abierta horas sin tocar
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') checkForUpdate(); });

// Recarga guardando antes dónde estabas (ficha o
// pestaña) para volver exactamente ahí después. La usan tanto el resumen de
// las 07:30 como el aviso del admin para actualizar todos los dispositivos.
function reloadKeepingView() {
  try {
    if (currentRecipeId && document.getElementById('detailPage')?.classList.contains('active')) {
      sessionStorage.setItem('rubencechef-reload-restore', JSON.stringify({ view: 'recipe', id: currentRecipeId, fromPage: currentPage }));
    } else if (currentProdId && document.getElementById('productionDetailPage')?.classList.contains('active')) {
      sessionStorage.setItem('rubencechef-reload-restore', JSON.stringify({ view: 'production', id: currentProdId, fromPage: currentPage }));
    } else {
      sessionStorage.setItem('rubencechef-reload-restore', JSON.stringify({ view: 'tab', page: currentPage }));
    }
  } catch (e) {}
  location.href = location.pathname + '?r=' + Date.now();
}
// ¿Está alguien usando la app ahora mismo? (editor abierto, un modal, o
// escribiendo en un campo). Entonces no se recarga nada por sorpresa.
function isUserBusy() {
  if (document.getElementById('editorPage')?.classList.contains('active')) return true;
  if (document.getElementById('productionEditorPage')?.classList.contains('active')) return true;
  if (document.querySelector('.modal-overlay[style*="flex"]')) return true;
  const ae = document.activeElement;
  if (ae && (ae.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName))) return true;
  return false;
}
// v111 — ¿Suena algo, o va a sonar pronto? (un timer sonando o a menos de
// 20 min de sonar, o la radio puesta). Recargar cortaría el sonido, y el
// navegador no deja que vuelva a sonar solo hasta que alguien toque la
// pantalla: un timer podía acabar sin pitar tras la recarga de las 07:30.
function isMediaActive() {
  return (typeof timerBlocksReload === 'function' && timerBlocksReload()) ||
         (typeof radioIsActive === 'function' && radioIsActive());
}
// ¿Es buen momento para recargar sin preguntar?
function isSafeToAutoReload() { return !isUserBusy() && !isMediaActive(); }
function authGateOpen() {
  const g = document.getElementById('authGate');
  return !!g && g.style.display !== 'none';
}
// ═══════════════════════════════════════
//   RESUMEN DIARIO (cada día a las 07:30)
// ═══════════════════════════════════════
// Fecha+tiempo de Madrid+eventos de hoy. En una pantalla que se queda
// abierta (el monitor fijo de cocina) se recarga ella sola a esa hora,
// igual que "Actualizar" en la cabecera, para traer datos frescos; el
// resumen se enseña ya con la página recién cargada (ver el final de
// loadData()). En el móvil de cada uno, que no puede "despertarse" solo,
// se enseña la primera vez que se abra la app ese día, aunque no sea a
// las 07:30 en punto.
const DAILY_BRIEF_HOUR = 7, DAILY_BRIEF_MIN = 30;
const MADRID_LAT = 40.4168, MADRID_LON = -3.7038;

// v210: librerías que casi nunca se usan (PDF y radio HLS) se cargan solo cuando hacen falta
const _scriptLoads = {};
function loadScriptOnce(url) {
  if (!_scriptLoads[url]) _scriptLoads[url] = new Promise((res, rej) => {
    const el = document.createElement('script');
    el.src = url; el.async = true;
    el.onload = () => res(); el.onerror = () => { delete _scriptLoads[url]; rej(new Error('No se pudo cargar ' + url)); };
    document.head.appendChild(el);
  });
  return _scriptLoads[url];
}
const JSPDF_URL = 'js/vendor/jspdf-4.2.1.umd.min.js';
const HLS_URL = 'js/vendor/hls-1.5.15.min.js';
async function ensureJsPDF() {
  if (!(window.jspdf && window.jspdf.jsPDF)) { try { await loadScriptOnce(JSPDF_URL); } catch (e) {} }
  return !!(window.jspdf && window.jspdf.jsPDF);
}
// Los PDF usan la fuente estándar (Windows-1252): emojis y símbolos raros salían como basura
function pdfSafe(t) {
  return String(t == null ? '' : t)
    .replace(/[\u2010-\u2015]/g, '-').replace(/[\u2018\u2019]/g, "'").replace(/[\u201C\u201D]/g, '"')
    .replace(/[^\x00-\xFF\u20AC\u2026\u2022\u2013\u2014]/gu, '').replace(/  +/g, ' ');
}
function pdfSafeDoc(doc) {
  const t = doc.text.bind(doc), sp = doc.splitTextToSize.bind(doc);
  doc.text = (txt, ...rest) => t(Array.isArray(txt) ? txt.map(pdfSafe) : pdfSafe(txt), ...rest);
  doc.splitTextToSize = (txt, ...rest) => sp(pdfSafe(txt), ...rest);
  return doc;
}

function todayKey(d = new Date()) {
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
function isPastDailyBriefTime(d = new Date()) {
  return d.getHours() > DAILY_BRIEF_HOUR || (d.getHours() === DAILY_BRIEF_HOUR && d.getMinutes() >= DAILY_BRIEF_MIN);
}
function dailyBriefAlreadyShownToday() {
  try { return localStorage.getItem('rubencechef-daily-brief-date') === todayKey(); } catch (e) { return false; }
}
function msUntilDailyBrief() {
  const now = new Date();
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate(), DAILY_BRIEF_HOUR, DAILY_BRIEF_MIN, 0, 0);
  if (next <= now) next.setDate(next.getDate() + 1);
  return next - now;
}
// v111 — Decide qué hacer cuando toca el resumen:
//  · alguien está editando / con un modal abierto → se espera 1 min y se
//    vuelve a mirar (antes recargaba igual y se perdía lo que estaba escrito);
//  · suena o va a sonar un timer, o está la radio → se enseña el resumen SIN
//    recargar, para no cortar el sonido;
//  · pantalla de acceso abierta (sin sesión) → nada (antes recargaba en
//    bucle cada vez que se volvía a la app, borrando la contraseña a medias);
//  · si no → recarga guardando dónde estabas, y el resumen sale al terminar.
function dailyBriefTick() {
  if (!isPastDailyBriefTime() || dailyBriefAlreadyShownToday()) return;
  if (document.visibilityState !== 'visible' || authGateOpen()) return;
  if (isUserBusy()) {
    clearTimeout(window._dailyBriefRetry);
    window._dailyBriefRetry = setTimeout(dailyBriefTick, 60 * 1000);
    return;
  }
  if (isMediaActive()) { maybeShowDailyBrief(); return; }
  reloadKeepingView();
}
function scheduleDailyBriefReload() {
  clearTimeout(window._dailyBriefTimer);
  window._dailyBriefTimer = setTimeout(() => { dailyBriefTick(); scheduleDailyBriefReload(); }, msUntilDailyBrief());
}
scheduleDailyBriefReload();
// Red de seguridad por si a las 07:30 el dispositivo estaba dormido o la
// pestaña en segundo plano (el temporizador exacto de arriba no se dispara
// fiable en esos casos): lo pilla en menos de 10 min, o al instante al
// volver a mirar la pantalla.
setInterval(dailyBriefTick, 10 * 60 * 1000);
document.addEventListener('visibilitychange', dailyBriefTick);

// ═══════════════════════════════════════
//   AVISO SEMANAL: COPIA DE SEGURIDAD (lunes 08:30)
// ═══════════════════════════════════════
// Banner rojo arriba del todo, solo con la sesión de admin (la copia solo la
// puede hacer el admin). Sale desde el lunes a las 08:30 y se queda hasta que
// se guarda o comparte el PDF del recetario; la fecha de la última copia se
// guarda en Supabase (app_settings.last_backup_at), así que si la haces desde
// otro dispositivo, el aviso desaparece en todos. La ✕ lo oculta hasta mañana.
const BACKUP_DAY = 1, BACKUP_HOUR = 8, BACKUP_MIN = 30; // 1 = lunes
let lastBackupAt = null;          // ISO de la última copia hecha, o null
let _backupStampLoaded = false;   // hasta saberlo no se enseña el aviso (evita falsos avisos)
const BACKUP_SNOOZE_KEY = 'rubencechef-backup-snooze';

// Último "lunes 08:30" ya pasado (inicio del ciclo semanal actual)
function backupCycleStart(d = new Date()) {
  const c = new Date(d);
  c.setHours(BACKUP_HOUR, BACKUP_MIN, 0, 0);
  c.setDate(c.getDate() - ((c.getDay() - BACKUP_DAY + 7) % 7));
  if (c > d) c.setDate(c.getDate() - 7);
  return c;
}
function isBackupDue() {
  if (!isAdmin || !_backupStampLoaded) return false;
  const last = lastBackupAt ? new Date(lastBackupAt) : null;
  return !last || isNaN(last) || last < backupCycleStart();
}
function renderBackupBanner() {
  const el = document.getElementById('backupBanner');
  if (!el) return;
  let snoozed = false;
  try { snoozed = localStorage.getItem(BACKUP_SNOOZE_KEY) === todayKey(); } catch (e) {}
  const show = isBackupDue() && !snoozed;
  el.style.display = show ? '' : 'none';
  if (show) {
    const last = lastBackupAt ? new Date(lastBackupAt) : null;
    const sub = document.getElementById('backupBannerSub');
    if (sub) sub.textContent = last && !isNaN(last)
      ? 'La última fue el ' + last.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' }) + '.'
      : 'Todavía no hay ninguna hecha.';
  }
  if (currentPage === 'admin' && isAdmin) renderAdminTabs();
}
function snoozeBackupBanner() {
  try { localStorage.setItem(BACKUP_SNOOZE_KEY, todayKey()); } catch (e) {}
  renderBackupBanner();
}
async function loadBackupStamp() {
  if (!isAdmin) return;
  try {
    const r = await sb.from('app_settings').select('value').eq('key', 'last_backup_at').maybeSingle();
    if (!r.error) { lastBackupAt = r.data ? r.data.value : null; _backupStampLoaded = true; }
  } catch (e) { console.warn('No se pudo leer la fecha de la última copia:', e?.message || e); }
  renderBackupBanner();
  if (currentPage === 'admin' && adminTab === 'maint') renderBackupAdmin();
}
async function markBackupDone() {
  lastBackupAt = new Date().toISOString();
  _backupStampLoaded = true;
  renderBackupBanner();
  if (currentPage === 'admin' && adminTab === 'maint') renderBackupAdmin();
  try {
    const { error } = await sb.from('app_settings').upsert({ key: 'last_backup_at', value: lastBackupAt });
    if (error) throw error;
    showToast('Copia de seguridad registrada ✓');
  } catch (e) {
    if (!handleAuthError(e)) showToast('No se ha podido registrar la fecha de la copia');
  }
}
// El botón del aviso lleva directamente a la copia (Admin → Sistema)
function openBackupSection() {
  adminTab = 'maint';
  openAdminPanel();
  setTimeout(() => { const el = document.getElementById('backupSection'); if (el) el.scrollIntoView({ block: 'start', behavior: 'smooth' }); }, 150);
}
setInterval(renderBackupBanner, 60 * 1000);                        // para que salga a las 08:30 con la app abierta
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') renderBackupBanner(); });

// ═══════════════════════════════════════
//   ACTUALIZAR TODOS LOS DISPOSITIVOS (botón de Admin)
// ═══════════════════════════════════════
// El admin pulsa el botón → se guarda un aviso en app_settings → Supabase
// Realtime lo manda al instante a todos los dispositivos conectados (sin
// esperar a la comprobación cada 20 min). Si alguien tiene algo a medias
// (editando, un modal abierto...) no se le interrumpe: le sale el aviso de
// "Actualizar" para que lo haga cuando quiera, igual que con una versión
// nueva normal. Necesita el Realtime activado para app_settings
// (sql/tiempo-real-actualizaciones.sql); si no está activado, este aviso
// instantáneo no llega, pero la comprobación normal cada 20 min lo sigue
// recogiendo igual, así que nunca se rompe nada por no haberlo ejecutado.
let _forceReloadChannel = null;
function setupForceReloadListener() {
  if (_forceReloadChannel) return;
  try {
    _forceReloadChannel = sb.channel('app-settings-force-reload')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'app_settings', filter: 'key=eq.force_reload' }, () => {
        if (isSafeToAutoReload()) reloadKeepingView();
        else showUpdateBanner('El admin ha publicado cambios nuevos.');
      })
      .subscribe();
  } catch (e) { console.warn('No se pudo activar el aviso en tiempo real:', e?.message || e); }
}
async function forceReloadAllDevices() {
  const ok = await showConfirm({
    title:       'Actualizar en todos los dispositivos',
    message:     'Los móviles y el monitor que tengan la app abierta ahora mismo se van a recargar (o les saldrá el aviso, si alguno está editando algo). ¿Continuar?',
    confirmText: 'Actualizar a todos',
    icon:        'sync',
  });
  if (!ok) return;
  try {
    const { error } = await sb.from('app_settings').upsert({ key: 'force_reload', value: String(Date.now()) });
    if (error) throw error;
    showToast('Aviso enviado a todos los dispositivos');
  } catch (e) {
    if (!handleAuthError(e)) showToast('No se pudo enviar el aviso');
  }
}

const ADMIN_EMAIL = 'rbcheca@gmail.com';
// Cuenta compartida del equipo de cocina (se crea en Supabase → Authentication → Users).
// La app pide su contraseña al abrir; sin sesión no se carga ningún dato.
// v235: «.invalid» es un dominio reservado que nadie puede registrar, así que nadie puede recibir ahí un
// correo para recuperar la contraseña. Si hay que cambiarla, se hace desde Supabase.
const KITCHEN_EMAIL = 'cocina@rubencechef.invalid';

const ALLERGENS = [
  { id: 'gluten',     label: 'Gluten',           emoji: '🌾' },
  { id: 'crustaceos', label: 'Crustáceos',        emoji: '🦐' },
  { id: 'huevo',      label: 'Huevo',             emoji: '🥚' },
  { id: 'pescado',    label: 'Pescado',            emoji: '🐟' },
  { id: 'cacahuetes', label: 'Cacahuetes',         emoji: '🥜' },
  { id: 'soja',       label: 'Soja',              emoji: '🫘' },
  { id: 'lacteos',    label: 'Lácteos',           emoji: '🥛' },
  { id: 'frutoscas',  label: 'Frutos de cáscara', emoji: '🌰' },
  { id: 'apio',       label: 'Apio',              emoji: '🌿' },
  { id: 'mostaza',    label: 'Mostaza',           emoji: '🟡' },
  { id: 'sesamo',     label: 'Sésamo',            emoji: '🌱' },
  { id: 'sulfitos',   label: 'Sulfitos',          emoji: '🍷' },
  { id: 'altramuces', label: 'Altramuces',        emoji: '🫛' },
  { id: 'moluscos',   label: 'Moluscos',          emoji: '🐚' },
];

// v214: riesgos en embarazo (criterios de la AESAN). Se marcan en cada producción y en «Y lleva»;
// el plato los suma. El punto de carnes y pescados no cuenta: si es para una embarazada se hacen bien hechos al momento.
const PREG_RISKS = [
  { id: 'huevo_crudo',   label: 'Huevo crudo o poco cuajado',    emoji: '🍳' },
  { id: 'queso_blando',  label: 'Queso blando o sin pasteurizar', emoji: '🧀' },
  { id: 'curado',        label: 'Embutido o carne curada',        emoji: '🥓' },
  { id: 'pescado_crudo', label: 'Pescado o marisco crudo o ahumado', emoji: '🍣' },
  { id: 'mercurio',      label: 'Pescado con mucho mercurio',     emoji: '🦈' },
  { id: 'alcohol',       label: 'Alcohol sin evaporar',           emoji: '🍸' },
];

// ─── Grupos de proveedor para la lista de pedidos ───
const SUPPLIER_GROUPS = [
  { id: 'aves',       label: 'Aves',                   emoji: '🐔', kw: ['pollo','pollos','pavo','pavos','pato','patos','magret','pechuga','pechugas','muslo','muslos','contramuslo','contramuslos','alita','alitas','gallina','gallinas','codorniz','codornices','perdiz','perdices','pularda','pulardas','capon','capones','pichon','pichones','jamoncito','jamoncitos','ave','aves'] },
  { id: 'carnes',     label: 'Carnes',                 emoji: '🥩', kw: ['ternera','vacuno','buey','solomillo','lomo','cerdo','cochinillo','cordero','lechazo','conejo','costilla','costillar','chuleta','chuleton','entrecot','panceta','bacon','beicon','jamon','chorizo','salchicha','salchichon','morcilla','butifarra','secreto','presa','pluma','carrillera','carrilleras','rabo','codillo','hamburguesa','albondiga','albondigas','foie','higado','callos','manitas','careta','tocino','cabezada'] },
  { id: 'pescados',   label: 'Pescados y mariscos',    emoji: '🐟', kw: ['salmon','merluza','bacalao','atun','bonito','lubina','dorada','rape','mero','rodaballo','lenguado','trucha','sardina','sardinas','boqueron','boquerones','anchoa','anchoas','caballa','jurel','pez','gamba','gambas','langostino','langostinos','cigala','cigalas','bogavante','carabinero','quisquilla','mejillon','mejillones','almeja','almejas','navaja','navajas','berberecho','berberechos','calamar','calamares','chipiron','chipirones','sepia','choco','pulpo','vieira','vieiras','zamburina','ostra','ostras','marisco','percebe','percebes','centollo','necora','langosta'] },
  { id: 'fruver',     label: 'Frutas y verduras',      emoji: '🥬', kw: ['lechuga','tomate','tomates','cebolla','cebolleta','chalota','ajo','ajos','puerro','puerros','pimiento','pimientos','zanahoria','zanahorias','calabacin','berenjena','berenjenas','espinaca','espinacas','acelga','acelgas','brocoli','coliflor','romanesco','patata','patatas','apio','calabaza','champinon','champinones','seta','setas','boletus','niscalo','esparrago','esparragos','judia','judias','guisante','guisantes','haba','habas','rucula','canonigo','canonigos','escarola','endivia','endivias','remolacha','nabo','rabano','rabanos','hinojo','alcachofa','alcachofas','pepino','maiz','col','repollo','lombarda','kale','germinado','brote','brotes','jengibre','aguacate','tirabeque','tirabeques','borraja','cardo','grelo','grelos','perejil','cilantro','albahaca','hierbabuena','menta','manzana','manzanas','pera','peras','platano','platanos','naranja','naranjas','limon','limones','lima','limas','mandarina','pomelo','fresa','fresas','freson','frambuesa','frambuesas','arandano','arandanos','mora','moras','grosella','mango','pina','melon','sandia','uva','uvas','higo','higos','granada','kiwi','melocoton','albaricoque','nectarina','cereza','cerezas','ciruela','ciruelas','coco','maracuya','papaya'] },
  { id: 'lacteos',    label: 'Lácteos y huevos',       emoji: '🧀', kw: ['leche','nata','queso','quesos','mantequilla','yogur','yogures','huevo','huevos','crema','parmesano','mozzarella','mascarpone','requeson','cuajada','kefir','burrata','feta','gruyer','emmental','cheddar','idiazabal','manchego','cabra','mantequa'] },
  { id: 'encurtidos', label: 'Encurtidos y conservas', emoji: '🫙', kw: ['pepinillo','pepinillos','alcaparra','alcaparras','aceituna','aceitunas','encurtido','encurtidos','banderilla','banderillas','guindilla','guindillas','piparra','piparras','conserva','escabeche','antipasto','mojama','salazon','ventresca'] },
  { id: 'panaderia',  label: 'Panadería y pastelería', emoji: '🥖', kw: ['harina','pan','levadura','masa','hojaldre','brioche','miga','picatoste','picatostes','obleas','empanadilla','panko','bizcocho','galleta','galletas','fondant','merengue','crema pastelera','pasta brisa','filo','tortilla de trigo'] },
  { id: 'despensa',   label: 'Despensa y especias',    emoji: '🧂', kw: ['sal','azucar','aceite','vinagre','pimienta','pimenton','comino','curry','canela','nuez moscada','clavo','azafran','laurel','oregano','tomillo','romero','especia','especias','caldo','fondo','soja','mostaza','miel','sirope','chocolate','cacao','almendra','almendras','nuez','nueces','avellana','avellanas','pinon','pinones','pistacho','pistachos','sesamo','gelatina','agar','maicena','fecula','tomate frito','concentrado','mayonesa','ketchup','wasabi','miso','tahini','tahin','vainilla','bicarbonato','glucosa','isomalt','lecitina','arroz','pasta','fideo','fideos','espagueti','macarron','macarrones','cuscus','semola','polenta','bulgur','quinoa','lenteja','lentejas','garbanzo','garbanzos','alubia','alubias','pan rallado'] },
  { id: 'bebidas',    label: 'Bebidas y bodega',       emoji: '🍷', kw: ['vino','brandy','conac','jerez','ron','whisky','cerveza','cava','champan','champagne','oporto','vermut','vermouth','licor','sidra','ginebra','sake','agua','zumo','refresco','tonica'] },
];
const OTHER_GROUP = { id: 'otros', label: 'Otros / Sin asignar', emoji: '📦' };

function normalizeText(s) {
  return (s || '').toString().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim();
}

// v109 — Aspecto de "modo admin": el icono del nombre de la app (arriba a la
// izquierda, que es el acceso a Admin) se rellena mientras estás dentro.
function setAdminIndicator(on) {
  const icon = document.getElementById('brandIcon');
  if (!icon) return;
  icon.classList.toggle('admin-on', on);
  const sym = icon.querySelector('.material-symbols-outlined');
  if (sym) sym.textContent = on ? 'admin_panel_settings' : 'restaurant_menu';
}

// Detecta si un error de Supabase se debe a sesión caducada / falta de permisos
// (RLS rechaza la escritura) y, en ese caso, avisa claramente y reabre el login.
// Devuelve true si el error era de sesión (ya gestionado), false si es otro error.
function handleAuthError(error) {
  const msg  = String(error?.message || '').toLowerCase();
  const code = String(error?.code || '');
  const isAuth = code === '42501' || code === 'PGRST301' ||
    msg.includes('row-level security') || msg.includes('jwt') ||
    msg.includes('not authenticated') || msg.includes('refresh token');
  if (!isAuth) return false;
  if (!isAdmin) {
    // Sesión de cocina: o se ha caducado/revocado, o se intentó algo que solo puede el admin.
    showToast('No tienes permiso para hacer eso, o la sesión ha caducado.');
    sb.auth.getSession().then(r => { if (!r.data.session) showAuthGate('La sesión ha caducado. Introduce la contraseña.'); }).catch(() => {});
    return true;
  }
  isAdmin = false;
  dropAdminSession(); // cierra la de admin y vuelve a la de cocina
  setAdminIndicator(false);
  updateBadges();
  showToast('Tu sesión de administrador ha caducado. Inicia sesión de nuevo.');
  // Se reabre el login sin mover de pantalla (para no perder lo que estabas haciendo)
  setTimeout(() => { toggleAdmin(); _openAdminAfterLogin = (currentPage === 'admin'); }, 600);
  return true;
}

// Escapa texto para insertarlo con seguridad en HTML (contenido y atributos).
function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}
const escapeAttr = escapeHtml;
// v234 — Para meter un identificador dentro de un onclick="f('…')". escapeHtml no basta ahí: el navegador
// deshace el escapado antes de ejecutar el código. Todo lo que no sea letra, número, _ o - pasa a \\uXXXX.
function jsStr(v) {
  return String(v ?? '').replace(/[^A-Za-z0-9_-]/g, c => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'));
}

// Enfoca el último elemento que casa con el selector (p. ej. el ingrediente
// recién añadido en el editor) para poder escribir sin un toque extra.
function focusLast(selector) {
  requestAnimationFrame(() => {
    const els = document.querySelectorAll(selector);
    const el = els[els.length - 1];
    if (el) { el.focus(); el.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
  });
}

// Coletillas de cantidad que a veces se escriben dentro del nombre del
// ingrediente. Se quitan SOLO para la lista de pedidos (no tocan la receta).
const AMOUNT_NOTE_PHRASES = ['a ojo', 'al gusto', 'cantidad suficiente', 'c/s', 'qb', 'a discrecion', 'a discreción', 'a demanda', 'to taste'];
function cleanIngredientName(raw) {
  let s = (raw || '').toString();
  AMOUNT_NOTE_PHRASES.forEach(p => {
    const esc = p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    s = s.replace(new RegExp('\\(?\\s*\\b' + esc + '\\b\\s*\\)?', 'gi'), ' ');
  });
  return s
    .replace(/\(\s*\)/g, ' ')        // paréntesis vacíos
    .replace(/\s{2,}/g, ' ')         // espacios dobles
    .replace(/^[\s,;:.\-–]+|[\s,;:.\-–]+$/g, '') // separadores colgando
    .trim();
}

// Clasifica una materia prima en un grupo. Prioridad: asignación manual
// guardada > diccionario por palabra clave > "Otros / Sin asignar".
function classifyIngredient(name) {
  const key = normalizeText(name);
  if (!key) return 'otros';
  const override = orderState[key] && orderState[key].supplier_group;
  if (override) return override;
  for (const g of SUPPLIER_GROUPS) {
    for (const kw of g.kw) {
      const k = normalizeText(kw).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      if (new RegExp('\\b' + k + '\\b').test(key)) return g.id;
    }
  }
  return 'otros';
}
function groupMeta(id) { return SUPPLIER_GROUPS.find(g => g.id === id) || OTHER_GROUP; }

let recipes              = [];
let productions          = [];
let recipeProductions    = [];
let comments             = [];
let importantDates       = [];
let eventsWindowDays     = 5; // se sobreescribe con el ajuste guardado en Supabase (app_settings)
let weights              = [];
let brines               = [];
let tags = []; // etiquetas: pueden llevarlas varias a la vez tanto platos como producciones
let tagFilter = { recipes: [], productions: [] }; // ids de las etiquetas activas en cada lista (v204: ver matchesTagFilter)
let customStations       = []; // emisoras de radio añadidas desde Admin (tabla radio_stations)
let hiddenBuiltinStations = []; // ids de emisoras de serie que el admin ha borrado (tabla radio_hidden_builtin)
let orderItems = [];        // filas de la tabla order_items (estado guardado)
let orderState = {};        // key normalizada -> { name, supplier_group, checked, comment }
let utilTab    = 'pesos';   // 'pesos' | 'conv' | 'pedidos' | 'alerg'
let alergQuery = '';
let adminTab   = 'comments'; // pestaña del panel de admin: comments | events | tags | sound | maint
let pedidosSearch = '';
let pedidosEdit   = false;  // modo edición de la lista de pedidos
let orderEditCols = false;  // ¿existen las columnas hidden/manual/display_name?
let recipeThumbCol = false; // ¿existe la columna recipes.photo_thumb (miniatura para la lista)?
let radioStyleCols = false; // ¿existen las columnas radio_stations.style y .comment?
let recipeEditorUploads = []; // fotos subidas en esta sesión del editor (para limpiar las que no se usen)
let isAdmin     = false;
let currentPage = 'recipes';
let savedScroll = {};
// Si hay un plato o una producción abiertos y se va a otra pestaña (p. ej. Radio, para
// cambiar de emisora), se guarda aquí para volver a ese mismo detalle al tocar de nuevo
// "Platos"/"Producción" en el menú de abajo, en vez de caer en la lista general.
// Solo se olvida al pulsar "Volver" (backTo), que es el "vista general" explícito.
let recipesSubView = null;      // { id } | null
let productionsSubView = null;  // { id, fromPage } | null

// Recetas
let currentRecipeId     = null;
let recipeEditorMode    = null;
let recipeEditorData    = null;
let recipeEditorBaseline = null;   // snapshot para detectar cambios sin guardar
let recipeEditorOrigin = null;     // v207: el plato tal como estaba al abrir el editor (para mezclar al guardar)

// Producciones
let currentProdId      = null;
let prodEditorMode     = null;
let prodEditorData     = null;
let prodEditorBaseline = null;     // snapshot para detectar cambios sin guardar
let prodEditorOrigin = null;       // v207: la producción tal como estaba al abrir el editor

let currentMultiplier  = 1;

// Comentarios
let commentContext     = { name: '', section: '', id: null };

// Fichas
let editingWeightId    = null;
let editingBrineId     = null;

// Link producciones
let linkingRecipeId    = null;
let selectedProdIds    = [];

// ═══════════════════════════════════════
//   CARGA INICIAL
// ═══════════════════════════════════════
// Blindaje: si algún registro llegó de Supabase con ingredients/steps/
// allergens/tags en null (p. ej. insertado por SQL sin esos campos), se
// normaliza a array vacío para que abrir su detalle no rompa la app.
function normalizeItem(it) {
  it.ingredients = Array.isArray(it.ingredients) ? it.ingredients : [];
  it.steps       = Array.isArray(it.steps)       ? it.steps       : [];
  it.allergens   = Array.isArray(it.allergens)   ? it.allergens   : [];
  it.tags        = Array.isArray(it.tags)        ? it.tags        : [];
  if (it.name == null) it.name = '';
  if (it.description == null) it.description = '';
  return it;
}
async function loadData() {
  try {
    const mainResults = await Promise.all([
      sb.from('recipes').select('*').order('name'),
      sb.from('productions').select('*').order('name'),
      sb.from('recipe_productions').select('*'),
      sb.from('comments').select('*').order('created_at', { ascending: false }),
      sb.from('weights').select('*').order('name'),
      sb.from('brines').select('*').order('category'),
      sb.from('tags').select('*').order('sort_order'),
    ]);
    // Supabase no lanza excepción si falla la conexión: devuelve { error }.
    // Antes eso dejaba las listas vacías ("Aún no hay platos creados"),
    // como si se hubieran borrado. Ahora se muestra el aviso de error.
    const mainErr = mainResults.find(r => r && r.error);
    if (mainErr) throw mainErr.error;
    const [
      { data: rData }, { data: pData }, { data: rpData }, { data: cData },
      { data: wData }, { data: bData }, { data: tgData },
    ] = mainResults;

    recipes              = rData  || [];
    productions          = pData  || [];
    recipeProductions    = rpData || [];
    comments             = cData  || [];
    weights              = wData  || [];
    brines               = bData  || [];
    tags                 = tgData || [];

    recipes.forEach(normalizeItem);
    recipes.forEach(r => { if (!Array.isArray(r.weight_ids)) r.weight_ids = []; }); // v213
    productions.forEach(normalizeItem);

    // Tablas opcionales (pueden no existir todavía): se cargan a la vez, en
    // paralelo, y si alguna falla la app sigue funcionando sin ella.
    const optional = async (label, q) => {
      try { const r = await q; if (r.error) throw r.error; return r; }
      catch (e) { console.warn(label + ' no disponible (¿falta crear la tabla?):', e?.message || e); return null; }
    };
    const [idRes, rsRes, hbRes, setRes, oRes, colsRes, thumbRes, styleRes, melRes, melDefRes, fcRes, cmRes] = await Promise.all([
      optional('important_dates',      sb.from('important_dates').select('*').order('event_date')),
      optional('radio_stations',       sb.from('radio_stations').select('*').order('sort_order')),
      optional('radio_hidden_builtin', sb.from('radio_hidden_builtin').select('*')),
      optional('app_settings',         sb.from('app_settings').select('*').eq('key', 'events_window_days').maybeSingle()),
      optional('order_items',          sb.from('order_items').select('*')),
      // ¿Están las columnas para editar la lista de pedidos (hidden/manual/display_name)?
      optional('order_items (columnas de edición)', sb.from('order_items').select('hidden,manual,display_name').limit(1)),
      optional('recipes.photo_thumb (miniaturas)', sb.from('recipes').select('photo_thumb').limit(1)),
      optional('radio_stations.style/comment', sb.from('radio_stations').select('style,comment').limit(1)),
      optional('timer_melodies',       sb.from('timer_melodies').select('*').order('sort_order')),
      optional('app_settings (melodía predet.)', sb.from('app_settings').select('*').eq('key', 'default_melody').maybeSingle()),
      optional('app_settings (fuera de carta)', sb.from('app_settings').select('*').eq('key', 'show_fuera_carta').maybeSingle()),
      optional('app_settings (carta mejorada)', sb.from('app_settings').select('*').eq('key', 'alerg_pdf_full').maybeSingle()),
    ]);
    if (fcRes) fueraCartaVisible = !!(fcRes.data && fcRes.data.value === '1');
    if (cmRes) cartaMejorada = !!(cmRes.data && cmRes.data.value === '1');
    importantDates        = idRes ? (idRes.data || []) : [];
    customStations        = rsRes ? (rsRes.data || []) : [];
    hiddenBuiltinStations = hbRes ? (hbRes.data || []).map(r => r.id) : [];
    if (setRes && setRes.data) eventsWindowDays = parseInt(setRes.data.value, 10) || 5;
    orderItems            = oRes ? (oRes.data || []) : [];
    orderEditCols         = !!colsRes;
    recipeThumbCol        = !!thumbRes;
    radioStyleCols        = !!styleRes;
    melodies              = melRes ? (melRes.data || []) : [];
    melodyDefaultId       = (melDefRes && melDefRes.data && melDefRes.data.value) || '1';
    applyMelodyOptions();
    loadAllMelodyTones();
    rebuildOrderState();

    await restoreAdminSession();
    renderRecipes();
    renderEventsButton();
    updateBadges();

    // Si veníamos de una recarga (botón Actualizar, resumen de las 07:30 o aviso del admin), volver exactamente a la
    // ficha/pestaña donde estaba, en vez de aterrizar siempre en Platos.
    try {
      const raw = sessionStorage.getItem('rubencechef-reload-restore');
      if (raw) {
        sessionStorage.removeItem('rubencechef-reload-restore');
        const saved = JSON.parse(raw);
        if (saved.view === 'recipe' && recipes.some(r => r.id === saved.id)) {
          const fromPage = saved.fromPage || 'recipes';
          if (fromPage !== 'recipes') showPage(fromPage, null, true);
          restoreRecipeDetail(saved.id);
          history.pushState({ view: 'recipeDetail', id: saved.id, fromPage }, '');
        } else if (saved.view === 'production' && productions.some(p => p.id === saved.id)) {
          const fromPage = saved.fromPage || 'productions';
          if (fromPage !== 'recipes') showPage(fromPage, null, true);
          restoreProdDetail(saved.id, fromPage);
          history.pushState({ view: 'prodDetail', id: saved.id, fromPage }, '');
        } else if (saved.view === 'tab' && saved.page && saved.page !== 'recipes') {
          showPage(saved.page, null, false);
        }
      }
    } catch (e) { console.warn('No se pudo restaurar la vista tras recargar:', e); }

    maybeShowDailyBrief();
    maybeShowInstallPrompt();
    setupForceReloadListener();

  } catch (err) {
    console.error('Error cargando datos:', err);
    // Distinguir un fallo de conexión/base de datos de un fallo del propio
    // código (p. ej. archivos de versiones distintas en GitHub), y enseñar
    // el detalle para poder saber qué ha pasado.
    const msg = String(err?.message || err || '');
    const isDb = !!(err && (err.code || err.details || err.hint)) || /fetch|network|load failed|conex/i.test(msg);
    const title = versionMismatch()
      ? 'Hay archivos de versiones distintas. Sube a la vez index.html y js/app.js'
      : (isDb ? 'Error al conectar con la base de datos' : 'Error al cargar la app');
    const errHtml = `
      <div class="empty-state">
        <span class="material-symbols-outlined">${isDb ? 'wifi_off' : 'error'}</span>
        ${escapeHtml(title)}
        ${msg ? `<div style="font-size:11.5px; color:var(--text2); margin-top:8px; max-width:320px; word-break:break-word;">Detalle: ${escapeHtml(msg.slice(0, 200))}</div>` : ''}
        <button class="btn-pill filled" style="margin-top:14px;" onclick="startApp()">
          <span class="material-symbols-outlined" style="font-size:16px;">refresh</span> Reintentar
        </button>
      </div>`;
    const rl = document.getElementById('recipeList');
    const pl = document.getElementById('productionList');
    if (rl) rl.innerHTML = errHtml;
    if (pl) pl.innerHTML = errHtml;
  }
}

// ═══════════════════════════════════════
//   NAVEGACIÓN
// ═══════════════════════════════════════
function showPage(page, btn, skipPush) {
  // El panel de admin es una página propia (se abre pulsando el nombre de la app, arriba a la izquierda) y solo con sesión
  if (page === 'admin' && !isAdmin) page = 'recipes';
  if (typeof radioPreviewStop === 'function') radioPreviewStop(); // no dejar sonando una prueba de emisora al salir de Admin
  if (typeof midiStopPreview === 'function') midiStopPreview();   // ni la de la melodía
  if (typeof timerCloseForNav === 'function') timerCloseForNav(); // el panel del timer se cierra al cambiar de pestaña
  // v169 — Los iconos de abajo llevan SIEMPRE a la pantalla principal de su pestaña
  // (Platos → lista de platos, Producción → lista de producciones), aunque hubiera un
  // detalle abierto. Para volver a lo anterior está la flecha "Volver".
  // (skipPush=true es un "atrás" aterrizando en una pestaña: se respeta tal cual.)
  const inDetail = ['detailPage', 'productionDetailPage'].some(id => document.getElementById(id)?.classList.contains('active'));
  if (!skipPush) {
    if (page === 'recipes') recipesSubView = null;
    if (page === 'productions') productionsSubView = null;
  }
  exitInnerView();
  hideSearchDropdown();
  const switchingPage = page !== currentPage || inDetail;
  if (switchingPage) {
    // v207: desde una ficha no se guarda: scrollY es el de la ficha y machacaba la posición de la lista
    if (!inDetail) savedScroll[currentPage] = window.scrollY;
    if (!skipPush) history.pushState({ view: 'tab', page }, '');
  }
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
  document.getElementById(page + 'Page').classList.add('active');
  if (btn) btn.classList.add('active');
  else document.getElementById('nav-' + page)?.classList.add('active');
  currentPage = page;

  const isRecipes = page === 'recipes';
  const isProd    = page === 'productions';
  // El buscador global siempre visible (salvo en admin y radio, donde no aplica)
  document.getElementById('searchSection').style.display = (page === 'admin' || page === 'radio') ? 'none' : '';
  document.getElementById('adminAddRecipeRow').style.display    = (isRecipes && isAdmin) ? '' : 'none';
  document.getElementById('adminAddProductionRow').style.display = (isProd    && isAdmin) ? '' : 'none';

  if (isRecipes) renderRecipes();
  if (isProd)    renderProductions();
  if (page === 'fichas')    renderFichas();
  if (page === 'admin')     renderAdmin();
  // Radio: pinta la pestaña, y en las demás muestra u oculta la burbuja
  if (typeof renderRadio === 'function') renderRadio();
  if (typeof updateFloatBack === 'function') updateFloatBack();

  if (switchingPage) {
    const y = savedScroll[page] || 0;
    requestAnimationFrame(() => window.scrollTo(0, y));
  }
}

function exitInnerView() {
  document.getElementById('mainNav').style.display       = '';
  document.getElementById('searchSection').style.display = '';
}

// ═══════════════════════════════════════
//   SEARCH
// ═══════════════════════════════════════
function onSearch() {
  const si = document.getElementById('searchInput');
  const btn = document.getElementById('searchClearBtn');
  const raw = (si ? si.innerText : '').trim();
  const q = normalizeText(raw);
  if (btn) btn.style.display = q ? 'flex' : 'none';

  // Filtrado inline de la lista actual (platos/producciones/mis recetas)
  if (currentPage === 'recipes')     renderRecipes();
  if (currentPage === 'productions') renderProductions();

  // Búsqueda global en desplegable (no incluye Mis Recetas, es privada)
  renderSearchDropdown(q, raw);
}

function renderSearchDropdown(q, raw) {
  const dd = document.getElementById('searchDropdown');
  if (!dd) return;
  if (!q) { dd.style.display = 'none'; dd.innerHTML = ''; return; }

  // v206: mismo motor que las listas; los fuera de carta solo si se muestran
  const rh = searchItems(recipes, raw || q, recipeSearchFields, recipeAllergens) || new Map();
  const ph = searchItems(productions, raw || q, prodSearchFields, p => p.allergens || []) || new Map();
  const matchedRecipes = recipes.filter(r => rh.has(r.id) && (showFueraCarta() || !(r.tags || []).includes(TAG_FUERA_CARTA)))
    .sort((a, b) => rh.get(b.id).score - rh.get(a.id).score).slice(0, 12);
  const matchedProds = productions.filter(p => ph.has(p.id)).sort((a, b) => ph.get(b.id).score - ph.get(a.id).score).slice(0, 12);

  if (matchedRecipes.length === 0 && matchedProds.length === 0) {
    dd.innerHTML = `<div class="search-dropdown-empty">Sin resultados para &ldquo;${escapeHtml(raw || q)}&rdquo;</div>`;
    dd.style.display = 'block';
    return;
  }

  let html = '';
  if (matchedRecipes.length > 0) {
    html += `<div class="search-dropdown-section">Platos</div>`;
    html += matchedRecipes.map(r => `
      <div class="search-dropdown-item" onclick="goToSearchResult('recipe','${jsStr(r.id)}')">
        <span class="material-symbols-outlined" style="font-size:18px; color:var(--primary);">menu_book</span>
        <div class="search-dropdown-info">
          <div class="search-dropdown-name">${escapeHtml(r.name)}</div>
          <div style="display:flex; gap:4px; flex-wrap:wrap;">${tagChipsHtml(r, 10)}</div>
        </div>
      </div>`).join('');
  }
  if (matchedProds.length > 0) {
    html += `<div class="search-dropdown-section">Producciones</div>`;
    html += matchedProds.map(p => `
      <div class="search-dropdown-item" onclick="goToSearchResult('production','${jsStr(p.id)}')">
        <span class="material-symbols-outlined" style="font-size:18px; color:var(--primary);">blender</span>
        <div class="search-dropdown-info">
          <div class="search-dropdown-name">${escapeHtml(p.name)}</div>
          <div style="display:flex; gap:4px; flex-wrap:wrap;">${tagChipsHtml(p, 10)}</div>
        </div>
      </div>`).join('');
  }
  dd.innerHTML = html;
  dd.style.display = 'block';
}

function goToSearchResult(type, id) {
  clearSearch();
  if (type === 'recipe') showRecipeDetail(id);
  else showProdDetail(id);
}

// Cierra solo el desplegable de resultados (sin borrar el texto buscado)
function hideSearchDropdown() {
  const dd = document.getElementById('searchDropdown');
  if (dd) dd.style.display = 'none';
}
// Al tocar fuera del buscador, cerrar el desplegable
document.addEventListener('click', (e) => {
  if (!e.target.closest('#searchSection')) hideSearchDropdown();
});

function clearSearch() {
  const si = document.getElementById('searchInput');
  if (si) si.innerText = '';
  const btn = document.getElementById('searchClearBtn');
  if (btn) btn.style.display = 'none';
  const dd = document.getElementById('searchDropdown');
  if (dd) { dd.style.display = 'none'; dd.innerHTML = ''; }
  if (currentPage === 'recipes')     renderRecipes();
  if (currentPage === 'productions') renderProductions();
}

// ═══════════════════════════════════════
//   ALÉRGENOS HELPERS
// ═══════════════════════════════════════
function renderAllergenBadges(allergens, rid) {
  if (!allergens || allergens.length === 0)
    return '<p style="font-size:13px; color:var(--text2);">Sin alérgenos declarados</p>';
  return `<div class="allergen-grid">${allergens.map(id => {
    const a = ALLERGENS.find(x => x.id === id);
    return a ? `<div class="allergen-badge"${rid ? ` data-r="${escapeAttr(rid)}" data-a="${a.id}" style="cursor:help;-webkit-touch-callout:none;user-select:none;-webkit-user-select:none;"` : ''}><span class="allergen-emoji">${a.emoji}</span><span class="allergen-label">${a.label}</span></div>` : '';
  }).join('')}</div>`;
}

// v201: en «Y lleva», cada línea puede terminar con sus alérgenos entre paréntesis,
// p. ej. «Burrata (lácteos).». La ficha y el PDF no muestran ese paréntesis, y al
// tocar un alérgeno se dice de qué línea viene. Los alérgenos del plato siguen
// saliendo de la casilla de alérgenos de «Y lleva» (extra_allergens), como antes.
function _normAlerg(t) { return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim(); }
function parseLlevaLine(line) {
  const m = line.match(/\s*\(([^()]*)\)(\s*\.?)\s*$/);
  if (!m) return { text: line, al: [] };
  const all = m[1].split(/\s*,\s*|\s+y\s+/).map(_normAlerg).filter(Boolean);
  const pork = all.includes('cerdo'); // v226: «(cerdo)» marca la línea como cerdo (no es un alérgeno)
  const toks = all.filter(t => t !== 'cerdo');
  const ids = toks.map(t => (ALLERGENS.find(a => _normAlerg(a.label) === t || a.id === t) || {}).id);
  if (!all.length || ids.some(x => !x)) return { text: line, al: [], pork: false };
  return { text: line.slice(0, m.index) + m[2].trim(), al: ids, pork };
}
// v219: cada línea de «Y lleva» puede marcarse «se puede quitar» y tener sus riesgos en embarazo
// (recipes.lleva_meta, por texto normalizado de la línea). Si se reescribe la línea, se pierde su marca.
function llevaKey(t) { return _normAlerg(t).replace(/[.\s]+$/, ''); }
function llevaLines(r) {
  const meta = (r && r.lleva_meta) || {};
  return String((r && r.extra_text) || '').split('\n').filter(l => l.trim()).map(parseLlevaLine)
    .map(x => { const m = meta[llevaKey(x.text)] || {}; return { ...x, key: llevaKey(x.text), rem: !!m.rem, preg: Array.isArray(m.preg) ? m.preg : [] }; });
}
function llevaDisplay(r) { return llevaLines(r).map(x => x.text).join('\n'); }


function renderAllergenSelector(selectedIds, onToggleFn) {
  return `<div class="allergen-selector">${ALLERGENS.map(a => `
    <div class="allergen-option ${selectedIds.includes(a.id) ? 'selected' : ''}" onclick="${onToggleFn}('${jsStr(a.id)}')">
      <span class="allergen-emoji">${a.emoji}</span>
      <span class="allergen-label">${a.label}</span>
    </div>`).join('')}</div>`;
}

function renderPregSelector(selectedIds, onToggleFn) {
  return `<div class="allergen-selector">${PREG_RISKS.map(a => `
    <div class="allergen-option ${selectedIds.includes(a.id) ? 'selected' : ''}" onclick="${onToggleFn}('${jsStr(a.id)}')">
      <span class="allergen-emoji">${a.emoji}</span>
      <span class="allergen-label">${a.label}</span>
    </div>`).join('')}</div>`;
}
function _toggleIn(arr, id) { arr = arr || []; return arr.includes(id) ? arr.filter(x => x !== id) : [...arr, id]; }
function toggleProdPreg(id) { prodEditorData.preg_risks = _toggleIn(prodEditorData.preg_risks, id); renderProdEditor(); }
// Riesgos del plato: Map riesgo → [de dónde viene]
function recipePregSources(r) {
  const out = new Map();
  const add = (id, src) => { if (!out.has(id)) out.set(id, []); if (!out.get(id).includes(src)) out.get(id).push(src); };
  recipeProductions.filter(rp => rp.recipe_id === r.id).forEach(rp => {
    const p = productions.find(x => x.id === rp.production_id);
    if (p) (p.preg_risks || []).forEach(id => add(id, p.name));
  });
  const lines = llevaLines(r);
  lines.forEach(x => x.preg.forEach(id => add(id, x.text.replace(/\.\s*$/, ''))));
  (r.extra_preg_risks || []).forEach(id => { if (!lines.some(x => x.preg.includes(id))) add(id, '«Y lleva»'); });
  return out;
}
// v219: qué se puede quitar. Alérgenos: fijos (azul) o que solo vienen de cosas que se pueden quitar (naranja).
function recipeAllergenStatus(r) {
  const fixed = new Set(r.allergens || []), ev = new Set();
  const excl = r.allergens_excluded || [];
  recipeProductions.filter(rp => rp.recipe_id === r.id).forEach(rp => {
    const p = productions.find(x => x.id === rp.production_id); if (!p) return;
    (p.allergens || []).forEach(a => (rp.removable ? ev : fixed).add(a));
  });
  const lines = llevaLines(r), tagged = new Set();
  lines.forEach(x => x.al.forEach(a => { tagged.add(a); (x.rem ? ev : fixed).add(a); }));
  (r.extra_allergens || []).forEach(a => { if (!tagged.has(a)) fixed.add(a); }); // marcado sin línea: fijo
  excl.forEach(a => { fixed.delete(a); ev.delete(a); });
  fixed.forEach(a => ev.delete(a));
  return { fixed, ev };
}
// Embarazo para la carta: 'apto', 'sin' (apto quitando algo; label «Sin …») o 'no'
function _quitarCorto(t) {
  const n = _normAlerg(t);
  const k = [['grana', 'queso'], ['queso', 'queso'], ['burrata', 'queso'], ['feta', 'queso'], ['mojama', 'mojama'], ['anchoa', 'anchoa'], ['pesto', 'pesto'], ['bacon', 'bacon'], ['huevo', 'huevo'], ['salsa', 'salsa'], ['jamon', 'jamón'], ['atun', 'atún']].find(([w]) => n.includes(w));
  return k ? k[1] : n.split(/[ ,]/)[0];
}
function recipePregStatus(r) {
  let fixed = false; const ev = [];
  recipeProductions.filter(rp => rp.recipe_id === r.id).forEach(rp => {
    const p = productions.find(x => x.id === rp.production_id);
    if (p && (p.preg_risks || []).length) { if (rp.removable) ev.push(p.name); else fixed = true; }
  });
  const lines = llevaLines(r);
  lines.forEach(x => { if (x.preg.length) { if (x.rem) ev.push(x.text); else fixed = true; } });
  if ((r.extra_preg_risks || []).some(id => !lines.some(x => x.preg.includes(id)))) fixed = true;
  if (fixed) return { k: 'no', label: 'No apto' };
  if (!ev.length) return { k: 'apto', label: 'Apto' };
  const w = [...new Set(ev.map(_quitarCorto))];
  return { k: 'sin', label: 'Sin ' + (w.length > 1 ? w.slice(0, -1).join(', ') + ' ni ' + w[w.length - 1] : w[0]) };
}
// Al guardar: quita marcas de líneas que ya no existen y deja extra_preg_risks = suma de los riesgos de las líneas
function syncLlevaMeta(r) {
  const lines = llevaLines(r), meta = {};
  lines.forEach(x => { if (x.rem || x.preg.length) meta[x.key] = { rem: x.rem, preg: x.preg }; });
  r.lleva_meta = meta;
  const fromLines = [...new Set(lines.flatMap(x => x.preg))];
  if (fromLines.length || !(r.extra_preg_risks || []).length) r.extra_preg_risks = fromLines;
}
// v222: «se puede quitar» (recipe_productions.removable y recipes.lleva_meta) ya no se edita en la app:
// se decide en la nota de Obsidian «Se puede quitar» y se pasa a la base de datos por SQL.
// v226 — Cerdo (para clientes musulmanes). No es un alérgeno: se marca en la producción (casilla «Lleva cerdo»)
// o en «Y lleva» terminando la línea con «(cerdo)». El plato lo hereda; si solo viene de algo que se puede quitar, sale en naranja.
function recipePorkSources(r) {
  const out = [];
  recipeProductions.filter(rp => rp.recipe_id === r.id).forEach(rp => {
    const p = productions.find(x => x.id === rp.production_id);
    if (p && p.cerdo) out.push({ src: p.name, rem: !!rp.removable });
  });
  llevaLines(r).forEach(x => { if (x.pork) out.push({ src: x.text.replace(/\.\s*$/, ''), rem: x.rem }); });
  return out;
}
function porkStatus(r) { const s = recipePorkSources(r); return !s.length ? '' : s.some(x => !x.rem) ? 'fixed' : 'ev'; }
function hasPork(it) { return productions.includes(it) ? !!it.cerdo : recipePorkSources(it).length > 0; }
function renderPorkBlock(srcs) {
  const fixed = srcs.some(x => !x.rem);
  return `<p style="font-size:14px; color:var(--danger, #c0392b); font-weight:600; margin-bottom:6px;">🐖 Lleva cerdo</p>` +
    (srcs.length ? `<div style="font-size:12px; color:var(--text2); line-height:1.45;">De: ${escapeHtml(srcs.map(x => x.src + (x.rem ? ' (se puede quitar)' : '')).join(', '))}</div>` : '') +
    (!fixed && srcs.length ? `<p style="font-size:12px; color:var(--text2); margin-top:6px;">Se puede preparar sin cerdo quitando lo indicado (pregunte antes a cocina).</p>` : '');
}
function toggleProdCerdo() { prodEditorData.cerdo = !prodEditorData.cerdo; renderProdEditor(); }
function pregRisksOf(it) { return productions.includes(it) ? (it.preg_risks || []) : [...recipePregSources(it).keys()]; }
function renderPregBlock(map) {
  if (!map.size) return `<p style="font-size:14px; color:var(--success, #2e7d32); font-weight:600;">✓ Sin riesgos conocidos en embarazo</p>`;
  const items = PREG_RISKS.filter(x => map.has(x.id)).map(x => `<div style="font-size:13px; line-height:1.45; margin-bottom:6px;"><span>${x.emoji}</span> <strong>${x.label}</strong>${map.get(x.id).length ? `<br><span style="color:var(--text2); font-size:12px;">De: ${escapeHtml(map.get(x.id).join(', '))}</span>` : ''}</div>`).join('');
  const soloLleva = [...map.values()].every(src => src.length === 1 && src[0] === '«Y lleva»');
  return `<p style="font-size:14px; color:var(--danger, #c0392b); font-weight:600; margin-bottom:8px;">No recomendado en embarazo</p>${items}` +
    (soloLleva ? `<p style="font-size:12px; color:var(--text2); margin-top:4px;">Sin lo marcado en «Y lleva», sin riesgos conocidos.</p>` : '');
}

function toggleRecipeAllergen(id) {
  const arr = recipeEditorData.allergens || [];
  recipeEditorData.allergens = arr.includes(id) ? arr.filter(x => x !== id) : [...arr, id];
  if (recipeEditorData.allergens.includes(id)) recipeEditorData.allergens_excluded = (recipeEditorData.allergens_excluded || []).filter(x => x !== id);
  renderRecipeEditor();
}

function toggleRecipeExtraAllergen(id) {
  const arr = recipeEditorData.extra_allergens || [];
  recipeEditorData.extra_allergens = arr.includes(id) ? arr.filter(x => x !== id) : [...arr, id];
  renderRecipeEditor();
}

function toggleProdAllergen(id) {
  const arr = prodEditorData.allergens || [];
  prodEditorData.allergens = arr.includes(id) ? arr.filter(x => x !== id) : [...arr, id];
  renderProdEditor();
}

// Arrastrar para reordenar ingredientes y pasos en los editores
function initSortable(containerId, arr, rerender) {
  const el = document.getElementById(containerId);
  if (!el || typeof Sortable === 'undefined') return;
  Sortable.create(el, {
    handle: '.drag-handle',
    animation: 150,
    delay: 120,
    delayOnTouchOnly: true,
    onEnd: (evt) => {
      if (evt.oldIndex === evt.newIndex) return;
      const item = arr.splice(evt.oldIndex, 1)[0];
      arr.splice(evt.newIndex, 0, item);
      rerender();
    }
  });
}

// v200: precio de carta del plato ("34 €", "8,50 €"); vacío si no tiene
function fmtPrice(v) {
  if (v === null || v === undefined || v === '') return '';
  const n = Number(v);
  if (!Number.isFinite(n)) return '';
  return n.toLocaleString('es-ES', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }) + ' €';
}

function formatAmount(amount) {
  const num = Number(amount);
  if (!Number.isFinite(num)) return 0;
  const fractions = {
    0.25: '¼', 0.5: '½', 0.75: '¾',
    0.33: '⅓', 0.333: '⅓', 0.66: '⅔', 0.667: '⅔',
    1.25: '1¼', 1.5: '1½', 1.75: '1¾',
    2.5: '2½', 3.5: '3½',
  };
  if (Number.isInteger(num)) return num;
  const rounded = parseFloat(num.toFixed(3));
  if (fractions[rounded] !== undefined) return fractions[rounded];
  // Decimales con coma, como se escriben en España ("1,8 kg" y no "1.8 kg",
  // que en cocina se puede leer como mil ochocientos)
  return parseFloat(num.toFixed(2)).toLocaleString('es-ES', { maximumFractionDigits: 2 });
}

// Número con coma decimal, como se escribe en España (para conversor, regla de tres…)
function fmtEs(n, maxDec = 2) {
  const x = Number(n);
  return Number.isFinite(x) ? x.toLocaleString('es-ES', { maximumFractionDigits: maxDec, useGrouping: false }) : '—';
}

// ═══════════════════════════════════════
//   RECETAS — LISTA
// ═══════════════════════════════════════
function renderRecipeSkeletons(n = 4) {
  const list = document.getElementById('recipeList');
  if (!list) return;
  const card = `
    <div class="sk-card" aria-hidden="true">
      <div class="sk-img skeleton"></div>
      <div class="sk-body">
        <div class="sk-tag skeleton"></div>
        <div class="sk-line title skeleton"></div>
        <div class="sk-line w90 skeleton"></div>
        <div class="sk-line w70 skeleton"></div>
      </div>
    </div>`;
  list.innerHTML = card.repeat(n);
}

// ═══════════════════════════════════════
//   v206 — MOTOR DE BÚSQUEDA
// ═══════════════════════════════════════
// - Busca en nombre, etiquetas, descripción, «Y lleva», producciones e ingredientes.
// - Cada palabra tiene que aparecer en algún sitio, en cualquier orden.
// - «sin gluten», «sin lácteos»… quitan los platos con ese alérgeno; «sin cebolla», los que la nombran.
// - «embarazo» / «embarazada» deja solo lo que no tiene riesgos en embarazo (v214).
// - «sin cerdo», «halal», «musulmán» quitan lo que lleva cerdo (v226).
// - Si no sale nada, prueba con erratas pequeñas (una o dos letras).
const SEARCH_STOP = new Set(['de', 'del', 'con', 'y', 'e', 'la', 'el', 'los', 'las', 'a', 'al', 'en', 'un', 'una', 'para', 'o']);
const SEARCH_ALERG_ALIAS = {
  gluten: 'gluten', trigo: 'gluten', crustaceos: 'crustaceos', crustaceo: 'crustaceos', marisco: 'crustaceos',
  huevo: 'huevo', huevos: 'huevo', pescado: 'pescado', pescados: 'pescado', cacahuete: 'cacahuetes', cacahuetes: 'cacahuetes',
  soja: 'soja', lacteos: 'lacteos', lacteo: 'lacteos', leche: 'lacteos', lactosa: 'lacteos',
  'frutos secos': 'frutoscas', 'frutos de cascara': 'frutoscas', apio: 'apio', mostaza: 'mostaza',
  sesamo: 'sesamo', sulfitos: 'sulfitos', sulfito: 'sulfitos', altramuces: 'altramuces', altramuz: 'altramuces',
  moluscos: 'moluscos', molusco: 'moluscos'
};
function parseSearchQuery(raw) {
  let q = normalizeText(raw);
  const sin = [], not = [];
  // v214: «embarazo», «embarazada», «apto embarazo»… dejan solo lo que no tiene riesgos en embarazo
  let preg = false;
  q = q.replace(/(^|\s)(aptos?\s+(para\s+)?)?(embarazo|embarazadas?)(?=\s|$)/g, () => { preg = true; return ' '; }).replace(/\s+/g, ' ').trim();
  // v226: «sin cerdo», «halal», «musulmán»… quitan lo que lleva cerdo
  let noPork = false;
  q = q.replace(/(^|\s)(sin\s+cerdo|halal|musulman(es|a|as)?)(?=\s|$)/g, () => { noPork = true; return ' '; }).replace(/\s+/g, ' ').trim();
  // primero los de dos o tres palabras («frutos secos», «frutos de cascara»)
  const aliases = Object.keys(SEARCH_ALERG_ALIAS).sort((a, b) => b.length - a.length);
  // «sin X» puede repetirse («sin gluten sin lacteos»): se trata uno a uno
  let out = '', m;
  while ((m = q.match(/(^|\s)sin\s+(\S.*)$/))) {
    out += ' ' + q.slice(0, m.index);
    const rest = m[2];
    const hit = aliases.find(a => rest === a || rest.startsWith(a + ' '));
    let used;
    if (hit) { sin.push(SEARCH_ALERG_ALIAS[hit]); used = hit.length; }
    else { const w = rest.split(' ')[0]; not.push(w); used = w.length; } // «sin cebolla»
    q = rest.slice(used);
  }
  q = out + ' ' + q;
  const words = q.split(' ').filter(w => w && !SEARCH_STOP.has(w));
  return { words, sin, not, preg, noPork };
}
function _lev(a, b) {
  if (Math.abs(a.length - b.length) > 2) return 9;
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++)
    dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return dp[a.length][b.length];
}
function _wordHit(word, text, fuzzy) {
  // v208: palabras de 1-2 letras («té») solo al principio de una palabra; si no, «te» salía en tomate, aceite…
  if (word.length <= 2) return new RegExp('(^|[^a-z0-9])' + word.replace(/[^a-z0-9]/g, '')).test(text);
  if (text.includes(word)) return true;
  if (!fuzzy || word.length < 4) return false;
  const max = word.length >= 7 ? 2 : 1;
  return text.split(/[^a-z0-9]+/).some(t => t.length >= 3 && _lev(word, t) <= max);
}
// Campos de un plato con su peso y su nombre para «por qué sale»
function recipeSearchFields(r) {
  const links = recipeProductions.filter(rp => rp.recipe_id === r.id).map(rp => productions.find(p => p.id === rp.production_id)).filter(Boolean);
  return [
    { w: 10, label: null, text: normalizeText(r.name) },
    { w: 6, label: 'etiqueta', text: normalizeText(itemTagIds(r).map(id => (tags.find(t => t.id === id) || {}).name || '').join(' | ')) },
    { w: 3, label: 'descripción', text: normalizeText(r.plating) },
    { w: 3, label: 'y lleva', text: normalizeText(llevaDisplay(r)) },
    { w: 2, label: 'producción', text: normalizeText(links.map(p => p.name).join(' | ')) },
    { w: 1, label: 'ingrediente', text: normalizeText(links.flatMap(p => (p.ingredients || []).map(i => i.name)).join(' | ')) }
  ];
}
function prodSearchFields(p) {
  return [
    { w: 10, label: null, text: normalizeText(p.name) },
    { w: 6, label: 'etiqueta', text: normalizeText((p.tags || []).map(id => (tags.find(t => t.id === id) || {}).name || '').join(' | ')) },
    { w: 3, label: 'descripción', text: normalizeText(p.description) },
    { w: 1, label: 'ingrediente', text: normalizeText((p.ingredients || []).map(i => i.name).join(' | ')) }
  ];
}
// Devuelve null si no hay búsqueda; si no, un Map id → { score, why }
function searchItems(items, raw, fieldsFn, allergensFn) {
  const { words, sin, not, preg, noPork } = parseSearchQuery(raw);
  if (!words.length && !sin.length && !not.length && !preg && !noPork) return null;
  const run = fuzzy => {
    const out = new Map();
    items.forEach(it => {
      if (sin.length && allergensFn) { const al = allergensFn(it); if (sin.some(a => al.includes(a))) return; }
      if (preg && pregRisksOf(it).length) return;
      if (noPork && hasPork(it)) return;
      const fields = fieldsFn(it);
      if (not.some(w => fields.some(f => f.text.includes(w)))) return;
      let score = 0; const why = [];
      for (const w of words) {
        const f = fields.find(f => _wordHit(w, f.text, fuzzy));
        if (!f) return;
        score += f.w;
        if (f.label && !why.includes(f.label)) why.push(f.label);
      }
      out.set(it.id, { score, why: fields[0].text && words.every(w => _wordHit(w, fields[0].text, fuzzy)) ? [] : why });
    });
    return out;
  };
  const exact = run(false);
  return exact.size || !words.length ? exact : run(true);
}
function searchWhyHtml(hit) {
  if (!hit || !hit.why.length) return '';
  return `<div class="search-why">Encontrado en: ${escapeHtml(hit.why.join(', '))}</div>`;
}

function renderRecipes() {
  const si = document.getElementById('searchInput');
  const raw = (si ? (si.innerText || '') : '').trim();
  const hits = searchItems(recipes, raw, recipeSearchFields, recipeAllergens); // v206
  const byName = (a, b) => (a.name || '').trim().localeCompare((b.name || '').trim(), 'es', { sensitivity: 'base', numeric: true });
  const filtered = recipes.filter(r =>
    (!hits || hits.has(r.id)) &&
    matchesTagFilter(r, tagFilter.recipes) &&
    (showFueraCarta() || tagFilter.recipes.includes(TAG_FUERA_CARTA) || !(r.tags || []).includes(TAG_FUERA_CARTA))
  ).sort((a, b) => hits ? (hits.get(b.id).score - hits.get(a.id).score) || byName(a, b) : byName(a, b));

  const list = document.getElementById('recipeList');
  if (!list) return;

  const filterRow = renderTagFilterRow('recipes');
  if (filtered.length === 0) {
    // v208: mensaje según lo que haya (búsqueda, etiquetas o las dos) y botón para quitar los filtros
    const nTags = tagFilter.recipes.length;
    const msg = recipes.length === 0 ? 'Aún no hay platos creados'
      : !raw ? 'Ningún plato tiene a la vez esas etiquetas'
      : nTags ? `Ningún plato coincide con «${escapeHtml(raw)}» y las etiquetas marcadas`
      : `Ningún plato coincide con «${escapeHtml(raw)}»`;
    const clearBtn = nTags ? `<button class="btn-pill ghost" style="margin-top:12px;" onclick="tagFilter.recipes=[]; renderRecipes()"><span class="material-symbols-outlined" style="font-size:16px;">filter_alt_off</span> Quitar etiquetas</button>` : '';
    list.innerHTML = filterRow + `<div class="empty-state"><span class="material-symbols-outlined">restaurant</span>${msg}${clearBtn}</div>`;
    return;
  }

  list.innerHTML = filterRow + filtered.map(r => {
    const numProds = recipeProductions.filter(rp => rp.recipe_id === r.id && productions.some(p => p.id === rp.production_id)).length;
    return `
    <div class="recipe-card"${dietStripeAttr(r)} onclick="showRecipeDetail('${jsStr(r.id)}')">
      ${(r.tags || []).includes(TAG_FUERA_CARTA) ? '<span class="lazo-negro" title="Fuera de carta"><svg viewBox="0 0 24 24" width="27" height="27" fill="#fff" aria-hidden="true"><path d="M12 2c-2.8 0-5 2.1-5 4.8 0 2 1.1 3.5 2.6 5.2L6.4 20.2c-.2.6.5 1.1 1 .7L12 18l4.6 2.9c.5.4 1.2-.1 1-.7l-3.2-8.2c1.5-1.7 2.6-3.2 2.6-5.2C17 4.1 14.8 2 12 2zm0 2c1.6 0 3 1.1 3 2.8 0 1.2-.8 2.3-2 3.7l-1 1.2-1-1.2C9.8 9.100 9 8 9 6.800 9 5.100 10.400 4 12 4z"/></svg></span>' : ''}
      ${r.photo
        ? `<img class="recipe-card-img" src="${escapeAttr(r.photo_thumb || r.photo)}" alt="${escapeAttr(r.name)}" loading="lazy" decoding="async" onload="this.classList.add('loaded')">`
        : `<img class="recipe-card-img no-photo" src="${NO_PHOTO_IMG}" alt="Foto próximamente" loading="lazy" decoding="async" onload="this.classList.add('loaded')">`}
      <div class="recipe-card-body">
        <div class="recipe-card-meta">
          ${tagChipsHtml(r)}
        </div>
        <h3>${escapeHtml(r.name)}</h3>
        ${fmtPrice(r.price) ? `<div class="dish-price">${fmtPrice(r.price)}</div>` : ''}
        ${hits ? searchWhyHtml(hits.get(r.id)) : ''}
        ${numProds > 0
          ? `<div class="recipe-card-footer"><span><span class="material-symbols-outlined">blender</span>${numProds} ${numProds === 1 ? 'producción' : 'producciones'}</span></div>`
          : r.no_productions ? '' // v174: marcado "sin producciones": sin aviso
          : `<div class="recipe-card-footer no-prods"><span><span class="material-symbols-outlined">warning</span>Sin producciones</span></div>`}
      </div>
    </div>`;
  }).join('');
}

// ═══════════════════════════════════════
//   RECETAS — DETALLE
// ═══════════════════════════════════════
// El menú de abajo se queda visible también dentro de un detalle (desde la
// v95), así que tiene que marcar el icono que corresponde (Platos o
// Producción) sin importar desde qué pestaña se haya llegado hasta aquí
// (p. ej. buscando una receta estando en Utilidades).
function setActiveNavBtn(page) {
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
  const btn = document.getElementById('nav-' + page);
  if (btn) btn.classList.add('active');
}

function showRecipeDetail(id) {
  savedScroll[currentPage] = window.scrollY;
  currentRecipeId = id;
  recipesSubView = { id };
  history.pushState({ view: 'recipeDetail', id, fromPage: currentPage }, '');
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.getElementById('detailPage').classList.add('active');
  document.getElementById('searchSection').style.display = 'none';
  document.getElementById('adminAddRecipeRow').style.display = 'none';
  // El menú de abajo se queda visible también en el detalle, para poder saltar a otra
  // pestaña (p. ej. Radio) sin tener que pulsar antes "Volver".
  setActiveNavBtn('recipes');
  window.scrollTo(0, 0);
  renderRecipeDetail();
}

function renderRecipeDetail() {
  const r = recipes.find(x => x.id === currentRecipeId);
  if (!r) return;

  // Producciones vinculadas (ordenadas por sort_order)
  const linkedRels = recipeProductions
    .filter(rp => rp.recipe_id === r.id)
    .sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));
  const linkedProds = linkedRels
    .map(rel => productions.find(p => p.id === rel.production_id))
    .filter(Boolean);

  const prodsHtml = linkedProds.length > 0
    ? linkedProds.map((p, idx) => `
        <div class="prod-link-row">
          <div style="flex:1; display:flex; align-items:center; gap:8px;" onclick="showProdDetail('${jsStr(p.id)}')">
            ${isAdmin ? `<div class="reorder-btns">
              <button class="reorder-btn" ${idx === 0 ? 'disabled' : ''} onclick="event.stopPropagation(); moveLinkedProd('${jsStr(r.id)}',${idx},-1)"><span class="material-symbols-outlined">keyboard_arrow_up</span></button>
              <button class="reorder-btn" ${idx === linkedProds.length - 1 ? 'disabled' : ''} onclick="event.stopPropagation(); moveLinkedProd('${jsStr(r.id)}',${idx},1)"><span class="material-symbols-outlined">keyboard_arrow_down</span></button>
            </div>` : ''}
            <div>
              <div class="prod-link-name">${escapeHtml(p.name)}</div>
              <div style="display:flex; gap:4px; flex-wrap:wrap;">${tagChipsHtml(p, 10)}</div>
            </div>
          </div>
          <span class="material-symbols-outlined" style="color:var(--outline);" onclick="showProdDetail('${jsStr(p.id)}')">chevron_right</span>
        </div>`).join('')
    : r.no_productions
    ? `<p style="font-size:13px; color:var(--text2); margin:0;">Este plato no lleva producciones.</p>`
    : `<div class="no-prods-warning"><span class="material-symbols-outlined">warning</span><div>Este plato todavía no tiene producciones.${isAdmin ? ' Usa «Vincular» para añadir las que lo componen.' : ''}</div></div>`;

  const photoHtml = r.photo
    ? `<img class="detail-img" src="${escapeAttr(r.photo)}" alt="Foto del plato" data-src="${escapeAttr(r.photo)}" loading="lazy" onload="this.classList.add('loaded')" onclick="openLightbox(this.dataset.src)" style="cursor:zoom-in;">`
    : `<img class="detail-img no-photo" src="${NO_PHOTO_IMG}" alt="Foto próximamente" onload="this.classList.add('loaded')" style="cursor:default;">`; // v168: imagen genérica hasta que se suba la foto

  const adminBtns = isAdmin ? `
    <button class="btn-pill" onclick="openEditRecipe()">
      <span class="material-symbols-outlined" style="font-size:16px;">edit</span> Editar
    </button>
    <button class="btn-pill" onclick="openLinkModal('${jsStr(r.id)}')">
      <span class="material-symbols-outlined" style="font-size:16px;">link</span> Vincular
    </button>
    <button class="btn-pill danger" onclick="deleteRecipe('${jsStr(r.id)}')">
      <span class="material-symbols-outlined" style="font-size:16px;">delete</span>
    </button>` : '';

  document.getElementById('detailPage').innerHTML = `
    <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:16px; flex-wrap:wrap; gap:8px;">
      <button class="back-btn" onclick="detailBack('recipeDetail', currentRecipeId, () => backTo('recipes'))">
        <span class="material-symbols-outlined">arrow_back</span> Volver
      </button>
      <div style="display:flex; gap:6px; flex-wrap:wrap;">
        <button class="btn-pill ghost" onclick="openCommentModal(this.dataset.name,'recipe','${jsStr(r.id)}')" data-name="${escapeHtml(r.name)}">
          <span class="material-symbols-outlined" style="font-size:16px;">report</span> Reportar un error
        </button>
        ${adminBtns}
      </div>
    </div>
    ${photoHtml}
    <div class="card">
      <div class="kind-ribbon"><span class="material-symbols-outlined">restaurant</span> Plato</div>
      <div style="display:flex; gap:8px; flex-wrap:wrap; margin-bottom:10px;">
        ${tagChipsHtml(r)}
      </div>
      <h2 style="font-size:22px; margin-bottom:6px;">${escapeHtml(r.name)}</h2>
      ${fmtPrice(r.price) ? `<div class="dish-price dish-price-lg">${fmtPrice(r.price)}</div>` : ''}
    </div>
    <div class="card">
      <div class="section-title"><span class="material-symbols-outlined">blender</span> Producciones${linkedProds.length ? ` <span class="section-count">${linkedProds.length}</span>` : ''}</div>
      ${prodsHtml}
    </div>
    ${(r.extra_text || '').trim() ? `<div class="card">
      <div class="section-title"><span class="material-symbols-outlined">add_circle</span> Y lleva</div>
      <p style="font-size:14px; line-height:1.6; white-space:pre-line;">${escapeHtml(llevaDisplay(r))}</p>
    </div>` : ''}
    <div class="card">
      <div class="section-title"><span class="material-symbols-outlined">restaurant</span> Descripción</div>
      ${r.plating
        ? `<p style="font-size:14px; line-height:1.6; white-space:pre-line;">${escapeHtml(r.plating)}</p>`
        : `<p style="font-size:13px; color:var(--text2);">Sin descripción.${isAdmin ? ' Añádela en «Editar».' : ''}</p>`}
    </div>
    <div class="card">
      <div class="section-title"><span class="material-symbols-outlined">warning</span> Alérgenos</div>
      <p style="font-size:12px; color:var(--text2); margin:-4px 0 8px;">Toca un alérgeno para ver de dónde viene.</p>
      ${(() => {
        // Suma de los alérgenos de todas las producciones del plato
        const prodAllergens = linkedProds.flatMap(p => p.allergens || []);
        const manual = r.allergens || [];
        const excl = r.allergens_excluded || [];
        const lleva = r.extra_allergens || [];
        const all = [...new Set([...prodAllergens, ...manual, ...lleva])].filter(a => !excl.includes(a));
        const extra = manual.filter(x => !prodAllergens.includes(x) && !excl.includes(x));
        return renderAllergenBadges(all, r.id) + (extra.length
          ? `<p style="font-size:12px; color:var(--text2); margin-top:8px;">Incluye ${extra.length === 1 ? 'un alérgeno marcado' : extra.length + ' alérgenos marcados'} a mano en el plato (no figura${extra.length === 1 ? '' : 'n'} en sus producciones).</p>` : '');
      })()}
    </div>
    ${(() => { const m = recipePregSources(r); return m.size ? `<div class="card">
      <div class="section-title"><span class="material-symbols-outlined">pregnant_woman</span> Embarazo</div>
      ${renderPregBlock(m)}
    </div>` : ''; })()}
    ${(() => { const s = recipePorkSources(r); return s.length ? `<div class="card">
      <div class="section-title"><span class="material-symbols-outlined">no_meals</span> Cerdo</div>
      ${renderPorkBlock(s)}
    </div>` : ''; })()}
  `;
}

// Funciones de restauración: vuelven a mostrar una vista de detalle concreta
// cuando el botón atrás aterriza sobre ella (p. ej. al cerrar un editor o una
// receta vinculada que se abrió encima de ese detalle).
function restoreRecipeDetail(id) {
  currentRecipeId = id;
  recipesSubView = { id };
  currentMultiplier = 1;
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.getElementById('detailPage').classList.add('active');
  document.getElementById('searchSection').style.display = 'none';
  document.getElementById('adminAddRecipeRow').style.display = 'none';
  setActiveNavBtn('recipes');
  renderRecipeDetail();
  requestAnimationFrame(() => window.scrollTo(0, savedScroll.recipes || 0));
}

// "Volver" del detalle de una producción abierta desde un plato: regresa a ese plato
function backToRecipeFromProd() {
  const rid = prodFromRecipeId;
  if (!rid) { backTo('productions'); return; }
  if (history.state && history.state.view === 'prodDetail' && history.state.fromRecipe === rid) history.back();
  else restoreRecipeDetail(rid);
}

function restoreProdDetail(id, fromPage, fromRecipe) {
  currentProdId = id;
  prodFromRecipeId = fromRecipe || null;
  productionsSubView = { id, fromPage, fromRecipe: fromRecipe || null };
  currentMultiplier = 1;
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.getElementById('productionDetailPage').classList.add('active');
  document.getElementById('searchSection').style.display = 'none';
  document.getElementById('adminAddProductionRow').style.display = 'none';
  document.getElementById('adminAddRecipeRow').style.display = 'none';
  setActiveNavBtn('productions');
  renderProdDetail(fromPage);
}

// v169 — Flecha "Volver" de un plato o una producción: vuelve a la pantalla que había
// justo antes (otra producción, el plato, la lista, la búsqueda u otra pestaña), igual
// que el "atrás" del móvil. Si no hay historial propio (p. ej. tras recargar), usa la
// vuelta de siempre.
function detailBack(view, id, fallback) {
  const st = history.state;
  if (st && st.view === view && String(st.id) === String(id) && history.length > 1) { history.back(); return; }
  fallback();
}

function backTo(page) {
  // "Volver" es el único sitio que de verdad pide la vista general: aquí se olvida
  // el detalle, para que cambiar a otra pestaña y volver no lo recupere ya sin querer.
  if (page === 'recipes') recipesSubView = null;
  if (page === 'productions') productionsSubView = null;
  exitInnerView();
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
  document.getElementById(page + 'Page').classList.add('active');
  document.getElementById('nav-' + page).classList.add('active');
  currentPage = page;
  if (page === 'recipes') {
    document.getElementById('adminAddRecipeRow').style.display = isAdmin ? '' : 'none';
  }
  if (page === 'productions') {
    document.getElementById('adminAddProductionRow').style.display = isAdmin ? '' : 'none';
  }
  // Restaurar la posición de scroll donde estaba el usuario
  const y = savedScroll[page] || 0;
  requestAnimationFrame(() => window.scrollTo(0, y));
}

// ═══════════════════════════════════════
//   RECETAS — EDITOR
// ═══════════════════════════════════════
function openAddRecipe() {
  recipeEditorMode = 'add';
  recipeEditorData = { id: Date.now().toString(), name: '', servings: 4, description: '', photo: '', plating: '', tags: [], ingredients: [], steps: [], no_productions: false, price: null, weight_ids: [] };
  recipeEditorBaseline = JSON.stringify(recipeEditorData);
  renderRecipeEditor();
  enterEditor('editorPage');
}

function openEditRecipe() {
  recipeEditorMode = 'edit';
  recipeEditorData = JSON.parse(JSON.stringify(recipes.find(r => r.id === currentRecipeId)));
  if (!recipeEditorData.tags) recipeEditorData.tags = []; // blindaje: recetas antiguas sin la columna aún cargada
  recipeEditorBaseline = JSON.stringify(recipeEditorData);
  recipeEditorOrigin = recipeEditorBaseline;
  renderRecipeEditor();
  enterEditor('editorPage');
}

function enterEditor(pageId) {
  history.pushState({ view: 'editor', pageId }, '');
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.getElementById(pageId).classList.add('active');
  requestAnimationFrame(() => document.querySelectorAll('#' + pageId + ' textarea').forEach(autoGrow)); // v208
  document.getElementById('searchSection').style.display = 'none';
  document.getElementById('adminAddRecipeRow').style.display = 'none';
  document.getElementById('adminAddProductionRow').style.display = 'none';
  document.getElementById('mainNav').style.display = 'none';
}

function renderRecipeEditor() {
  const r = recipeEditorData;
  const isNew = recipeEditorMode === 'add';

  const photoSection = `
    <div class="form-group">
      <div class="form-label">Foto del plato</div>
      ${r.photo
        ? `<img class="photo-preview" src="${escapeAttr(r.photo)}">
           <button class="btn-pill danger" onclick="recipeEditorData.photo=''; if (recipeThumbCol) recipeEditorData.photo_thumb=null; renderRecipeEditor();" style="margin-bottom:8px;">
             <span class="material-symbols-outlined" style="font-size:15px;">delete</span> Quitar foto
           </button>`
        : `<div class="photo-upload-area" onclick="document.getElementById('recipePhotoInput').click()">
             <span class="material-symbols-outlined">add_photo_alternate</span>
             <p>Toca para añadir una foto</p>
           </div>`}
      <input type="file" id="recipePhotoInput" accept="image/*" style="display:none;" onchange="handleRecipePhoto(event)">
      <div class="form-group" style="margin-top:8px; margin-bottom:0;">
        <div class="form-label">O pega una URL</div>
        <div class="form-input ce-input" contenteditable="true" data-placeholder="https://..." oninput="recipeEditorData.photo=this.innerText.trim(); if (recipeThumbCol) recipeEditorData.photo_thumb=null;">${escapeHtml(r.photo || '')}</div>
      </div>
    </div>`;

  document.getElementById('editorPage').innerHTML = `
    <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:20px;">
      <button class="back-btn" onclick="cancelRecipeEditor()">
        <span class="material-symbols-outlined">close</span> Cancelar
      </button>
      <span style="font-size:17px; font-weight:800;">${isNew ? 'Nuevo plato' : 'Editar plato'}</span>
      <button class="btn-pill filled" id="saveRecipeBtn" onclick="saveRecipe()">Guardar</button>
    </div>
    <div class="card">
      ${photoSection}
      <div class="form-group">
        <div class="form-label">Nombre</div>
        <div class="form-input contenteditable-input" contenteditable="true" data-placeholder="Nombre del plato..." oninput="recipeEditorData.name=this.innerText.trim()">${escapeHtml(r.name)}</div>
      </div>
      <div class="form-group">
        <div class="form-label">Precio en carta (€)</div>
        <input class="form-input" type="text" inputmode="decimal" placeholder="Ej.: 15 o 8,50 (vacío si no tiene)" value="${r.price === null || r.price === undefined ? '' : escapeAttr(String(r.price).replace('.', ','))}" oninput="const v=this.value.trim().replace(',', '.'); const bad = v !== '' && (isNaN(Number(v)) || Number(v) < 0); recipeEditorData.price = v === '' || bad ? null : Number(v); this.style.borderColor = bad ? 'var(--error, #c62828)' : ''; this.nextElementSibling.style.display = bad ? '' : 'none';">
        <div style="display:none; color:var(--error, #c62828); font-size:12px; margin-top:4px;">Escribe solo el número, por ejemplo 15 o 8,50. Así no se guardará el precio.</div>
      </div>
      <div class="form-group">
        <div class="form-label">Etiquetas</div>
        ${renderTagPicker(r.tags, 'toggleRecipeEditorTag')}
      </div>
      <label class="form-group" style="display:flex; flex-direction:row; align-items:center; gap:10px; cursor:pointer; text-align:left;">
        <input type="checkbox" ${r.no_productions ? 'checked' : ''} onchange="recipeEditorData.no_productions=this.checked" style="width:20px; height:20px; accent-color:var(--primary);">
        <span><b>Sin producciones</b><br><span style="font-size:12px; color:var(--text2);">Márcalo si este plato no lleva producciones (no saldrá el aviso).</span></span>
      </label>
      <div class="form-group">
        <div class="form-label">Descripción</div>
        <textarea class="form-textarea" rows="5" placeholder="Descripción del plato y cómo se monta..." oninput="recipeEditorData.plating=this.value">${escapeHtml(r.plating || '')}</textarea>
      </div>
    </div>
    <div class="card">
      <div class="section-title" style="margin-bottom:6px;"><span class="material-symbols-outlined">add_circle</span> Y lleva</div>
      <p style="font-size:12px; color:var(--text2); margin-bottom:10px; line-height:1.4;">Lo que lleva el plato y no es una producción (pan de aceite, tostas…). Solo se ve en la ficha si tiene algo escrito. Una cosa por línea y, al final, sus alérgenos entre paréntesis: «Burrata (lácteos).». El paréntesis no se ve en la ficha; sirve para decir de dónde viene cada alérgeno.</p>
      <textarea class="form-textarea" rows="3" placeholder="Ej.: Pan de aceite (gluten)." oninput="recipeEditorData.extra_text=this.value">${escapeHtml(r.extra_text || '')}</textarea>
      <div class="form-label" style="margin:12px 0 8px;">Alérgenos de lo que lleva</div>
      ${renderAllergenSelector(r.extra_allergens || [], 'toggleRecipeExtraAllergen')}
      ${(() => {
        const tagged = new Set(llevaLines(r).flatMap(x => x.al));
        const sel = r.extra_allergens || [];
        const sinLinea = sel.filter(a => !tagged.has(a)), sinMarcar = [...tagged].filter(a => !sel.includes(a));
        const lab = ids => ids.map(id => (ALLERGENS.find(a => a.id === id) || {}).label || id).join(', ');
        return (sinLinea.length || sinMarcar.length) ? `<p style="font-size:12px; color:var(--danger, #c0392b); margin-top:8px; line-height:1.4;">${sinLinea.length ? `Marcado sin línea que lo explique: ${escapeHtml(lab(sinLinea))}. ` : ''}${sinMarcar.length ? `En un paréntesis pero sin marcar arriba (no cuenta como alérgeno del plato): ${escapeHtml(lab(sinMarcar))}.` : ''}</p>` : '';
      })()}
    </div>`;
}

// ─── Fotos: reducir en el móvil antes de subir ───
// Una foto de cámara (4-8 MB) se queda en unos 200-400 KB a 1600 px, sin
// diferencia visible en pantalla, y se crea además una miniatura (~480 px)
// para las tarjetas de la lista. Todo en el navegador: sin servidor.
const PHOTO_BUCKET = 'recipe-photos';
const PHOTO_MAX = 1600, PHOTO_Q = 0.8;
const THUMB_MAX = 480,  THUMB_Q = 0.72;

// Decodifica la imagen respetando la orientación de la cámara (si no, las
// fotos hechas en vertical podían salir tumbadas)
async function decodeImage(blob) {
  try { return await createImageBitmap(blob, { imageOrientation: 'from-image' }); }
  catch (e) {
    const url = URL.createObjectURL(blob);
    try {
      return await new Promise((res, rej) => {
        const img = new Image();
        img.onload = () => res(img);
        img.onerror = () => rej(new Error('No se pudo leer la imagen'));
        img.src = url;
      });
    } finally { setTimeout(() => URL.revokeObjectURL(url), 1000); }
  }
}

function imageToJpeg(src, maxSide, quality) {
  const w0 = src.width || src.naturalWidth, h0 = src.height || src.naturalHeight;
  const scale = Math.min(1, maxSide / Math.max(w0, h0));
  const w = Math.max(1, Math.round(w0 * scale)), h = Math.max(1, Math.round(h0 * scale));
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h); // fotos PNG con transparencia → fondo blanco
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(src, 0, 0, w, h);
  return new Promise((res, rej) => c.toBlob(b => b ? res(b) : rej(new Error('No se pudo comprimir')), 'image/jpeg', quality));
}

// Ruta dentro del bucket a partir del enlace público (null si la foto es de otra web)
function photoPathFromUrl(url) {
  const m = String(url || '').match(/\/storage\/v1\/object\/public\/recipe-photos\/([^?#]+)/);
  return m ? decodeURIComponent(m[1]) : null;
}

// Sube la foto reducida (+ miniatura). Si no se puede reducir, sube la original.
async function uploadRecipeImages(blob, origName) {
  const bucket = sb.storage.from(PHOTO_BUCKET);
  const base = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  let big = null, thumb = null;
  try {
    const img = await decodeImage(blob);
    big = await imageToJpeg(img, PHOTO_MAX, PHOTO_Q);
    if (recipeThumbCol) thumb = await imageToJpeg(img, THUMB_MAX, THUMB_Q);
    if (img.close) img.close();
  } catch (e) { console.warn('No se pudo reducir la foto, se sube la original:', e); }

  const put = async (path, data, type) => {
    const { error } = await bucket.upload(path, data, { contentType: type, cacheControl: '31536000', upsert: false });
    if (error) throw error;
    recipeEditorUploads.push(path);
    return bucket.getPublicUrl(path).data.publicUrl;
  };
  if (!big) {
    const ext = String(origName || 'jpg').split('.').pop().toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
    return { photo: await put(`${base}.${ext}`, blob, blob.type || 'image/jpeg'), thumb: null };
  }
  const photo = await put(`${base}_opt.jpg`, big, 'image/jpeg');
  const thumbUrl = thumb ? await put(`${base}_thumb.jpg`, thumb, 'image/jpeg') : null;
  return { photo, thumb: thumbUrl };
}

// Borra del almacenamiento las fotos que ya no usa ninguna receta (nunca una
// que siga en uso). Si falla (p. ej. sin permiso de borrado), no pasa nada.
async function cleanupRecipePhotos(paths) {
  const inUse = new Set();
  recipes.forEach(r => { [r.photo, r.photo_thumb].forEach(u => { const p = photoPathFromUrl(u); if (p) inUse.add(p); }); });
  const toRemove = [...new Set(paths.filter(Boolean))].filter(p => !inUse.has(p));
  if (!toRemove.length) return;
  try { await sb.storage.from(PHOTO_BUCKET).remove(toRemove); } catch (e) { console.warn('No se pudieron borrar fotos antiguas:', e); }
}

async function handleRecipePhoto(event) {
  const file = event.target.files[0];
  if (!file) return;
  showToast('Reduciendo y subiendo foto…');
  try {
    const { photo, thumb } = await uploadRecipeImages(file, file.name);
    recipeEditorData.photo = photo;
    if (recipeThumbCol) recipeEditorData.photo_thumb = thumb;
    renderRecipeEditor();
    showToast('Foto subida ✓');
  } catch (err) {
    console.error('Error subiendo foto:', err);
    if (!handleAuthError(err)) showToast('Error al subir la foto');
  } finally {
    if (event.target) event.target.value = ''; // permite volver a elegir la misma foto
  }
}

// ═══════════════════════════════════════
//   v207 — GUARDAR SIN PISAR CAMBIOS DE OTRO DISPOSITIVO
// ═══════════════════════════════════════
// Antes se guardaba la fila entera: si otra tablet (o un cambio hecho en la base de datos) había tocado el
// mismo plato mientras el editor estaba abierto, esos cambios se perdían sin aviso. Ahora, al guardar, se lee
// la fila actual y se mezclan: se guardan solo los campos que has cambiado tú y se respetan los demás.
// Si los dos habéis cambiado el mismo campo, se pregunta antes.
const FIELD_LABELS = {
  name: 'Nombre', plating: 'Descripción', extra_text: 'Y lleva', extra_allergens: 'Alérgenos de «Y lleva»',
  tags: 'Etiquetas', price: 'Precio', photo: 'Foto', photo_thumb: 'Foto', no_productions: 'Sin producciones',
  allergens: 'Alérgenos', allergens_excluded: 'Alérgenos excluidos', description: 'Descripción',
  preg_risks: 'Riesgos en embarazo', extra_preg_risks: 'Riesgos en embarazo de «Y lleva»', lleva_meta: 'Se puede quitar / riesgos por línea', cerdo: 'Cerdo',
  ingredients: 'Ingredientes', steps: 'Pasos', servings: 'Raciones', category: 'Categoría', weight_ids: 'Pesos de ración'
};
const _same = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
// Devuelve la fila a guardar, o null si el usuario decide no guardar.
async function mergeBeforeSave(table, origin, mine, kindLabel) {
  let remote;
  try {
    const { data, error } = await sb.from(table).select('*').eq('id', mine.id).maybeSingle();
    if (error) throw error;
    remote = data;
  } catch (e) {
    console.warn('No se pudo comprobar si había cambios de otro dispositivo:', e);
    return mine; // sin poder comprobar: se guarda como antes
  }
  if (!remote) {
    const ok = await showConfirm({
      title: kindLabel + ' borrado en otro dispositivo',
      message: 'Mientras lo editabas, alguien lo ha borrado. ¿Quieres volver a crearlo con lo que tienes en el editor?',
      confirmText: 'Volver a crearlo', icon: 'warning'
    });
    return ok ? mine : null;
  }
  remote = normalizeItem(remote);
  const keys = new Set([...Object.keys(origin), ...Object.keys(mine), ...Object.keys(remote)]);
  const myKeys = [...keys].filter(k => !_same(mine[k], origin[k]));
  const theirKeys = [...keys].filter(k => !_same(remote[k], origin[k]));
  const conflicts = myKeys.filter(k => theirKeys.includes(k) && !_same(remote[k], mine[k]));
  const merged = Object.assign({}, remote);
  myKeys.forEach(k => { merged[k] = mine[k]; });
  const label = ks => [...new Set(ks.map(k => FIELD_LABELS[k] || k))].join(', ');
  if (conflicts.length) {
    const ok = await showConfirm({
      title: 'Cambiado también en otro dispositivo',
      message: `Mientras editabas, otro dispositivo ha cambiado esto mismo: ${label(conflicts)}. Si guardas, se quedará tu versión de esos campos. El resto de cambios del otro dispositivo se mantienen.`,
      confirmText: 'Guardar la mía', icon: 'sync_problem'
    });
    if (!ok) return null;
  }
  const kept = theirKeys.filter(k => !myKeys.includes(k));
  if (kept.length) setTimeout(() => showToast('Se han mantenido cambios de otro dispositivo: ' + label(kept)), 1800);
  return merged;
}

async function saveRecipe() {
  recipeEditorData.name = (recipeEditorData.name || '').trim();
  syncLlevaMeta(recipeEditorData); // v219
  if (!recipeEditorData.name) { showToast('El nombre es obligatorio'); return; }

  // Desde la v163 el plato no tiene receta propia: sus ingredientes y pasos
  // antiguos se conservan tal cual en la base de datos (no se editan ni se borran).
  if (recipeEditorMode === 'edit' && recipeEditorOrigin) {
    const merged = await mergeBeforeSave('recipes', JSON.parse(recipeEditorOrigin), recipeEditorData, 'Plato');
    if (!merged) return;
    recipeEditorData = merged;
  }
  const btn = document.getElementById('saveRecipeBtn');
  const ok = await runWithLoading(btn, 'Guardando...', async () => {
    const { error } = await sb.from('recipes').upsert(recipeEditorData);
    if (error) { console.error(error); if (!handleAuthError(error)) showToast('Error al guardar: ' + (error.message || 'desconocido')); return false; }
    return true;
  });
  if (!ok) return;
  const prevSaved = recipes.find(r => r.id === recipeEditorData.id);
  const oldPaths = prevSaved ? [photoPathFromUrl(prevSaved.photo), photoPathFromUrl(prevSaved.photo_thumb)] : [];
  if (recipeEditorMode === 'add') recipes.push(recipeEditorData);
  else recipes = recipes.map(r => r.id === recipeEditorData.id ? recipeEditorData : r);
  cleanupRecipePhotos(oldPaths); // la foto anterior, si se ha sustituido
  currentRecipeId = recipeEditorData.id;
  recipeEditorBaseline = JSON.stringify(recipeEditorData); // ya guardado: sin cambios pendientes
  showToast('Plato guardado ✓');
  exitRecipeEditor(true);
}

function cancelRecipeEditor() { return requestExitRecipeEditor(); }

// Al salir del editor con Guardar o Cancelar se retira su entrada del historial,
// para que el siguiente "atrás" no aterrice otra vez en la misma ficha.
function dropEditorHistoryEntry() {
  if (history.state && history.state.view === 'editor') { _silentPop = true; history.back(); }
}

function exitRecipeEditor(goToDetail) {
  exitInnerView();
  dropEditorHistoryEntry();
  if (goToDetail && currentRecipeId) {
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    document.getElementById('detailPage').classList.add('active');
    document.getElementById('searchSection').style.display = 'none';
    recipesSubView = { id: currentRecipeId };
    setActiveNavBtn('recipes');
    renderRecipeDetail();
  } else {
    backTo('recipes');
    renderRecipes();
  }
  recipeEditorMode = null; recipeEditorData = null; recipeEditorBaseline = null; recipeEditorOrigin = null;
  const uploads = recipeEditorUploads; recipeEditorUploads = [];
  cleanupRecipePhotos(uploads); // fotos subidas en el editor que no se llegaron a guardar
}

async function deleteRecipe(id) {
  const ok = await showConfirm({
    title:       'Eliminar plato',
    message:     '¿Seguro que quieres eliminar este plato? Esta acción no se puede deshacer.',
    confirmText: 'Eliminar',
    danger:      true,
    icon:        'delete',
    onConfirm:   async () => {
      const { data, error } = await sb.from('recipes').delete().eq('id', id).select();
      if (error) throw error;
      if (!data || data.length === 0) throw new Error('No se ha borrado nada: revisa tu sesión de admin (row-level security).');
      const gone = recipes.find(r => r.id === id);
      recipes = recipes.filter(r => r.id !== id);
      await sb.from('recipe_productions').delete().eq('recipe_id', id);
      recipeProductions = recipeProductions.filter(rp => rp.recipe_id !== id);
      if (gone) cleanupRecipePhotos([photoPathFromUrl(gone.photo), photoPathFromUrl(gone.photo_thumb)]);
    },
  });
  if (!ok) return;
  showToast('Plato eliminado');
  backTo('recipes'); renderRecipes();
}

// ═══════════════════════════════════════
//   VINCULAR PRODUCCIONES
// ═══════════════════════════════════════
function openLinkModal(recipeId) {
  linkingRecipeId = recipeId;
  document.querySelector('#linkModal .modal-title').textContent = 'Vincular producciones';
  document.querySelector('#linkModal .btn-action').setAttribute('onclick', 'saveLinkProductions()');
  selectedProdIds = recipeProductions.filter(rp => rp.recipe_id === recipeId).map(rp => rp.production_id)
    .filter(pid => productions.some(p => p.id === pid)); // ignorar vínculos a producciones borradas
  // v208: primero las ya vinculadas, después el resto por nombre; con buscador arriba
  const byName = (a, b) => (a.name || '').trim().localeCompare((b.name || '').trim(), 'es', { sensitivity: 'base', numeric: true });
  const sortedProds = [...productions].sort((a, b) => (selectedProdIds.includes(b.id) - selectedProdIds.includes(a.id)) || byName(a, b));
  const searchBox = sortedProds.length > 8 ? `
    <div class="ped-search" style="margin-bottom:10px;">
      <span class="material-symbols-outlined">search</span>
      <input type="text" id="linkSearch" placeholder="Buscar producción…" autocomplete="off" oninput="filterLinkList(this.value)">
    </div>` : '';
  document.getElementById('linkProductionList').innerHTML = searchBox + (sortedProds.length === 0
    ? '<p style="color:var(--text2); font-size:13px;">No hay producciones creadas aún.</p>'
    : sortedProds.map(p => `
        <div class="link-prod-row" data-name="${escapeHtml(normalizeText(p.name))}" onclick="toggleProdLink('${jsStr(p.id)}', this)">
          <div>
            <div style="font-size:14px; font-weight:600;">${escapeHtml(p.name)}</div>
            <div style="display:flex; gap:4px; flex-wrap:wrap;">${tagChipsHtml(p, 10)}</div>
          </div>
          <span class="material-symbols-outlined check-icon" style="color:${selectedProdIds.includes(p.id) ? 'var(--primary)' : 'var(--outline-light)'};">
            ${selectedProdIds.includes(p.id) ? 'check_circle' : 'radio_button_unchecked'}
          </span>
        </div>`).join('')) + `<p id="linkNoResults" style="display:none; color:var(--text2); font-size:13px;">Ninguna producción coincide.</p>`;
  openModalNav('linkModal');
}
function filterLinkList(raw) {
  const rows = [...document.querySelectorAll('#linkProductionList .link-prod-row')];
  const words = normalizeText(raw).split(' ').filter(Boolean);
  let shown = 0;
  rows.forEach(r => {
    const ok = words.every(w => (r.dataset.name || '').includes(w)); // solo el nombre, no las etiquetas
    r.style.display = ok ? '' : 'none';
    if (ok) shown++;
  });
  const nr = document.getElementById('linkNoResults');
  if (nr) nr.style.display = shown ? 'none' : '';
}

function toggleProdLink(prodId, row) {
  if (selectedProdIds.includes(prodId)) {
    selectedProdIds = selectedProdIds.filter(id => id !== prodId);
  } else {
    selectedProdIds.push(prodId);
  }
  const icon = row.querySelector('.check-icon');
  icon.textContent = selectedProdIds.includes(prodId) ? 'check_circle' : 'radio_button_unchecked';
  icon.style.color = selectedProdIds.includes(prodId) ? 'var(--primary)' : 'var(--outline-light)';
}

async function saveLinkProductions() {
  const btn = document.querySelector('#linkModal .btn-action');
  const ok = await runWithLoading(btn, 'Guardando...', async () => {
    // Primero guardar los marcados y después quitar los desmarcados: si algo
    // falla a mitad, nunca se pierden los vínculos que ya existían.
    if (selectedProdIds.length > 0) {
      const rows = selectedProdIds.map((pid, i) => ({
        id: `${linkingRecipeId}_${pid}`,
        recipe_id: linkingRecipeId,
        production_id: pid,
        sort_order: i,
      }));
      const { error: upErr } = await sb.from('recipe_productions').upsert(rows);
      if (upErr) throw upErr;
    }
    const toRemove = recipeProductions
      .filter(rp => rp.recipe_id === linkingRecipeId && !selectedProdIds.includes(rp.production_id))
      .map(rp => rp.id);
    if (toRemove.length > 0) {
      const { error: delErr } = await sb.from('recipe_productions').delete().in('id', toRemove);
      if (delErr) throw delErr;
    }
    const prevRem = new Map(recipeProductions.filter(rp => rp.recipe_id === linkingRecipeId).map(rp => [rp.production_id, !!rp.removable]));
    recipeProductions = recipeProductions.filter(rp => rp.recipe_id !== linkingRecipeId);
    selectedProdIds.forEach((pid, i) => recipeProductions.push({ id: `${linkingRecipeId}_${pid}`, recipe_id: linkingRecipeId, production_id: pid, sort_order: i, removable: prevRem.get(pid) || false }));
    return true;
  }).catch(err => { console.error(err); if (!handleAuthError(err)) showToast('Error al guardar los vínculos'); return false; });
  if (!ok) return;
  closeModal('linkModal');
  showToast('Producciones vinculadas ✓');
  renderRecipeDetail();
}

async function moveLinkedProd(recipeId, idx, dir) {
  const rels = recipeProductions
    .filter(rp => rp.recipe_id === recipeId)
    .sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));
  const newIdx = idx + dir;
  if (newIdx < 0 || newIdx >= rels.length) return;
  // Intercambiar
  const tmp = rels[idx];
  rels[idx] = rels[newIdx];
  rels[newIdx] = tmp;
  // Reasignar sort_order y guardar
  const oldOrder = rels.map(r => r.sort_order);
  try {
    for (let i = 0; i < rels.length; i++) {
      rels[i].sort_order = i;
      const { error } = await sb.from('recipe_productions').update({ sort_order: i }).eq('id', rels[i].id);
      if (error) throw error;
    }
  } catch (err) {
    console.error(err);
    rels.forEach((r, i) => { r.sort_order = oldOrder[i]; });
    if (!handleAuthError(err)) showToast('No se pudo guardar el orden');
  }
  renderRecipeDetail();
}

// ─── Vincular platos desde una producción ───
let linkingProdId = null;
let selectedRecipeIds = [];

function openLinkRecipesModal(prodId) {
  linkingProdId = prodId;
  selectedRecipeIds = recipeProductions.filter(rp => rp.production_id === prodId).map(rp => rp.recipe_id);
  const sortedRecipes = [...recipes].sort((a, b) => (a.name || '').trim().localeCompare((b.name || '').trim(), 'es', { sensitivity: 'base', numeric: true }));
  document.getElementById('linkProductionList').innerHTML = sortedRecipes.length === 0
    ? '<p style="color:var(--text2); font-size:13px;">No hay platos creados aún.</p>'
    : sortedRecipes.map(r => `
        <div class="link-prod-row" onclick="toggleRecipeLink('${jsStr(r.id)}', this)">
          <div>
            <div style="font-size:14px; font-weight:600;">${escapeHtml(r.name)}</div>
            <div style="display:flex; gap:4px; flex-wrap:wrap;">${tagChipsHtml(r, 10)}</div>
          </div>
          <span class="material-symbols-outlined check-icon" style="color:${selectedRecipeIds.includes(r.id) ? 'var(--primary)' : 'var(--outline-light)'};">
            ${selectedRecipeIds.includes(r.id) ? 'check_circle' : 'radio_button_unchecked'}
          </span>
        </div>`).join('');
  // Cambiar título y acción del modal
  document.querySelector('#linkModal .modal-title').textContent = 'Vincular platos';
  document.querySelector('#linkModal .btn-action').setAttribute('onclick', 'saveLinkRecipes()');
  openModalNav('linkModal');
}

function toggleRecipeLink(recipeId, row) {
  if (selectedRecipeIds.includes(recipeId)) {
    selectedRecipeIds = selectedRecipeIds.filter(id => id !== recipeId);
  } else {
    selectedRecipeIds.push(recipeId);
  }
  const icon = row.querySelector('.check-icon');
  icon.textContent = selectedRecipeIds.includes(recipeId) ? 'check_circle' : 'radio_button_unchecked';
  icon.style.color = selectedRecipeIds.includes(recipeId) ? 'var(--primary)' : 'var(--outline-light)';
}

async function saveLinkRecipes() {
  const btn = document.querySelector('#linkModal .btn-action');
  const ok = await runWithLoading(btn, 'Guardando...', async () => {
    // Para cada plato seleccionado, añadir el vínculo si no existe.
    // Para los deseleccionados, quitarlo.
    const currentlyLinked = recipeProductions.filter(rp => rp.production_id === linkingProdId).map(rp => rp.recipe_id);

    // Añadir nuevos
    for (const rid of selectedRecipeIds) {
      if (!currentlyLinked.includes(rid)) {
        const order = recipeProductions.filter(rp => rp.recipe_id === rid).length;
        const row = { id: `${rid}_${linkingProdId}`, recipe_id: rid, production_id: linkingProdId, sort_order: order };
        const { error } = await sb.from('recipe_productions').insert(row);
        if (error) throw error;
        recipeProductions.push(row);
      }
    }
    // Quitar los deseleccionados
    for (const rid of currentlyLinked) {
      if (!selectedRecipeIds.includes(rid)) {
        const { error } = await sb.from('recipe_productions').delete().eq('id', `${rid}_${linkingProdId}`);
        if (error) throw error;
        recipeProductions = recipeProductions.filter(rp => rp.id !== `${rid}_${linkingProdId}`);
      }
    }
    return true;
  }).catch(err => { console.error(err); if (!handleAuthError(err)) showToast('Error al guardar los vínculos'); return false; });
  if (!ok) { renderProdDetail(currentPage); return; } // refleja lo que sí se llegó a guardar
  // Restaurar el modal a su estado original (vincular producciones)
  document.querySelector('#linkModal .modal-title').textContent = 'Vincular producciones';
  document.querySelector('#linkModal .btn-action').setAttribute('onclick', 'saveLinkProductions()');
  closeModal('linkModal');
  showToast('Platos vinculados ✓');
  renderProdDetail(currentPage);
}

// ═══════════════════════════════════════
//   PRODUCCIONES — LISTA
// ═══════════════════════════════════════
function renderProductions() {
  const si = document.getElementById('searchInput');
  const raw = (si ? (si.innerText || '') : '').trim();
  const hits = searchItems(productions, raw, prodSearchFields, p => p.allergens || []); // v206
  const byName = (a, b) => (a.name || '').trim().localeCompare((b.name || '').trim(), 'es', { sensitivity: 'base', numeric: true });
  const filtered = productions.filter(p =>
    (!hits || hits.has(p.id)) &&
    matchesTagFilter(p, tagFilter.productions)
  ).sort((a, b) => hits ? (hits.get(b.id).score - hits.get(a.id).score) || byName(a, b) : byName(a, b));

  const list = document.getElementById('productionList');
  if (!list) return;

  const filterRow = renderTagFilterRow('productions');
  if (filtered.length === 0) {
    const nTags = tagFilter.productions.length;
    const msg = productions.length === 0 ? 'Aún no hay producciones creadas'
      : !raw ? 'Ninguna producción tiene a la vez esas etiquetas'
      : nTags ? `Ninguna producción coincide con «${escapeHtml(raw)}» y las etiquetas marcadas`
      : `Ninguna producción coincide con «${escapeHtml(raw)}»`;
    const clearBtn = nTags ? `<button class="btn-pill ghost" style="margin-top:12px;" onclick="tagFilter.productions=[]; renderProductions()"><span class="material-symbols-outlined" style="font-size:16px;">filter_alt_off</span> Quitar etiquetas</button>` : '';
    list.innerHTML = filterRow + `<div class="empty-state"><span class="material-symbols-outlined">blender</span>${msg}${clearBtn}</div>`;
    return;
  }

  // Filas compactas (sin foto): ingredientes y en cuántos platos se usa (v209: sin raciones)
  const usedIn = id => recipeProductions.filter(rp => rp.production_id === id).length;
  list.innerHTML = filterRow + filtered.map(p => {
    const n = usedIn(p.id), ni = (p.ingredients || []).length;
    return `
    <div class="prod-row" onclick="showProdDetail('${jsStr(p.id)}')">
      <div class="prod-row-main">
        <h3>${escapeHtml(p.name)}</h3>
        <div class="prod-row-meta">
          <span><span class="material-symbols-outlined">grocery</span>${ni} ${ni === 1 ? 'ingrediente' : 'ingredientes'}</span>
          ${n > 0
            ? `<span><span class="material-symbols-outlined">restaurant</span>${n === 1 ? 'en 1 plato' : 'en ' + n + ' platos'}</span>`
            : `<span class="orphan"><span class="material-symbols-outlined">link_off</span>Sin plato</span>`}
        </div>
        <div class="recipe-card-meta">${tagChipsHtml(p) || '<span class="tag tag-sin-etiquetas">Sin etiquetas</span>'}</div>
      </div>
      <span class="material-symbols-outlined prod-row-go">chevron_right</span>
    </div>`;
  }).join('');
}

// ═══════════════════════════════════════
//   PRODUCCIONES — DETALLE
// ═══════════════════════════════════════
let prodFromRecipeId = null; // plato desde el que se abrió la producción (o null)
function showProdDetail(id) {
  savedScroll[currentPage] = window.scrollY;
  currentProdId = id;
  currentMultiplier = 1;
  const fromPage = currentPage;
  // Si se abre desde el detalle de un plato, "Volver" debe devolver a ese plato (no a la lista)
  const fromRecipe = document.getElementById('detailPage').classList.contains('active') ? currentRecipeId : null;
  prodFromRecipeId = fromRecipe;
  productionsSubView = { id, fromPage, fromRecipe };
  history.pushState({ view: 'prodDetail', id, fromPage, fromRecipe }, '');
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.getElementById('productionDetailPage').classList.add('active');
  document.getElementById('searchSection').style.display = 'none';
  document.getElementById('adminAddProductionRow').style.display = 'none';
  document.getElementById('adminAddRecipeRow').style.display = 'none';
  setActiveNavBtn('productions');
  window.scrollTo(0, 0);
  renderProdDetail(fromPage);
}

function renderProdDetail(fromPage) {
  const p = productions.find(x => x.id === currentProdId);
  if (!p) return;
  const m = currentMultiplier;

  const mBtns = [0.5, 1, 2, 3, 4].map(x =>
    `<button class="chip ${m === x ? 'active' : ''}" onclick="setProdMultiplier(${x}, '${fromPage || 'productions'}')">${x === 0.5 ? '½' : '×' + x}</button>`
  ).join('');

  const ings = p.ingredients.map(ing => {
    const v = ing.amount * m;
    return `<div class="ing-row">
      <span class="ing-name">${escapeHtml(ing.name)}</span>
      <span class="ing-amount">${formatAmount(v)} ${escapeHtml(ing.unit)}</span>
    </div>`;
  }).join('');

  const steps = p.steps.map((s, i) =>
    `<div class="step-row">
      <div class="step-num">${i + 1}</div>
      <div class="step-text">${escapeHtml(s)}</div>
    </div>`).join('');

  const adminBtns = isAdmin ? `
    <button class="btn-pill" onclick="openEditProduction()">
      <span class="material-symbols-outlined" style="font-size:16px;">edit</span> Editar
    </button>
    <button class="btn-pill" onclick="openLinkRecipesModal('${jsStr(p.id)}')">
      <span class="material-symbols-outlined" style="font-size:16px;">link</span> Vincular plato
    </button>
    <button class="btn-pill danger" onclick="deleteProduction('${jsStr(p.id)}')">
      <span class="material-symbols-outlined" style="font-size:16px;">delete</span>
    </button>` : '';

  const backPage = fromPage || 'productions';

  document.getElementById('productionDetailPage').innerHTML = `
    <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:16px; flex-wrap:wrap; gap:8px;">
      <button class="back-btn" onclick="detailBack('prodDetail', currentProdId, () => { ${prodFromRecipeId && backPage === 'recipes' ? 'backToRecipeFromProd()' : `backTo('${backPage}')`} })">
        <span class="material-symbols-outlined">arrow_back</span> Volver
      </button>
      <div style="display:flex; gap:6px; flex-wrap:wrap;">
        <button class="btn-pill ghost" onclick="openCommentModal(this.dataset.name,'production','${jsStr(p.id)}')" data-name="${escapeHtml(p.name)}">
          <span class="material-symbols-outlined" style="font-size:16px;">report</span> Reportar un error
        </button>
        ${adminBtns}
      </div>
    </div>
    <div class="card">
      <div class="kind-ribbon"><span class="material-symbols-outlined">blender</span> Producción</div>
      <div style="display:flex; gap:8px; flex-wrap:wrap; margin-bottom:10px;">
        ${tagChipsHtml(p) || '<span class="tag tag-sin-etiquetas">Sin etiquetas</span>'}
      </div>
      <h2 style="font-size:22px; margin-bottom:6px;">${escapeHtml(p.name)}</h2>
      ${p.description ? `<p style="font-size:14px; color:var(--text2); line-height:1.5;">${escapeHtml(p.description)}</p>` : ''}
    </div>
    <div class="multiplier-card">
      <div class="multiplier-label">
        <span class="material-symbols-outlined">scale</span> Ajustar cantidades <span style="font-weight:500; color:var(--text2); font-size:12px;">· elige o escribe otro número</span>
        ${m !== 1 ? `<span style="font-size:13px; color:var(--primary)">(×${m})</span>` : ''}
      </div>
      <div class="multiplier-row">
        ${mBtns}
        <input type="number" inputmode="decimal" min="0.1" step="0.5" value="${m}" aria-label="Otro multiplicador" title="Otro multiplicador" onchange="setProdMultiplier(parseFloat(this.value)||1,'${backPage}')">
      </div>
    </div>
    <div class="card">
      <div class="section-title"><span class="material-symbols-outlined">grocery</span> Ingredientes</div>
      ${ings}
    </div>
    <div class="card">
      <div class="section-title"><span class="material-symbols-outlined">format_list_numbered</span> Elaboración</div>
      ${steps}
    </div>
    <div class="card">
      <div class="section-title"><span class="material-symbols-outlined">warning</span> Alérgenos</div>
      ${renderAllergenBadges(p.allergens)}
    </div>
    ${(p.preg_risks || []).length ? `<div class="card">
      <div class="section-title"><span class="material-symbols-outlined">pregnant_woman</span> Embarazo</div>
      ${renderPregBlock(new Map(p.preg_risks.map(id => [id, []])))}
    </div>` : ''}
    ${p.cerdo ? `<div class="card">
      <div class="section-title"><span class="material-symbols-outlined">no_meals</span> Cerdo</div>
      ${renderPorkBlock([])}
    </div>` : ''}
    <div class="card">
      <div class="section-title"><span class="material-symbols-outlined">restaurant</span> Se usa en</div>
      ${(() => {
        const linkedRecipeIds = recipeProductions.filter(rp => rp.production_id === p.id).map(rp => rp.recipe_id);
        const linkedRecipes = recipes.filter(r => linkedRecipeIds.includes(r.id))
          .sort((a, b) => (a.name || '').trim().localeCompare((b.name || '').trim(), 'es', { sensitivity: 'base', numeric: true }));
        return linkedRecipes.length > 0
          ? linkedRecipes.map(r => `
              <div class="prod-link-row" onclick="goToRecipeFromProd('${jsStr(r.id)}')">
                <div>
                  <div class="prod-link-name">${escapeHtml(r.name)}</div>
                  <div style="display:flex; gap:4px; flex-wrap:wrap;">${tagChipsHtml(r, 10)}</div>
                </div>
                <span class="material-symbols-outlined" style="color:var(--outline);">chevron_right</span>
              </div>`).join('')
          : `<p style="font-size:13px; color:var(--text2); padding:8px 0;">No está vinculada a ningún plato</p>`;
      })()}
    </div>`;
}

function setProdMultiplier(m, fromPage) {
  // Blindaje: nada de multiplicadores negativos o cero (pondrían cantidades absurdas)
  currentMultiplier = Math.max(0.1, Number(m) || 1);
  renderProdDetail(fromPage);
}

function goToRecipeFromProd(recipeId) {
  savedScroll[currentPage] = window.scrollY;
  currentRecipeId = recipeId;
  currentMultiplier = 1;
  recipesSubView = { id: recipeId };
  history.pushState({ view: 'recipeDetail', id: recipeId, fromPage: 'productions' }, '');
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.getElementById('detailPage').classList.add('active');
  document.getElementById('searchSection').style.display = 'none';
  document.getElementById('adminAddRecipeRow').style.display = 'none';
  setActiveNavBtn('recipes');
  window.scrollTo(0, 0);
  renderRecipeDetail();
}

// ═══════════════════════════════════════
//   PRODUCCIONES — EDITOR
// ═══════════════════════════════════════
function openAddProduction() {
  prodEditorMode = 'add';
  prodEditorData = { id: Date.now().toString(), name: '', description: '', tags: [], ingredients: [], steps: [], cerdo: false };
  prodEditorBaseline = JSON.stringify(prodEditorData);
  renderProdEditor();
  enterEditor('productionEditorPage');
}

function openEditProduction() {
  prodEditorMode = 'edit';
  prodEditorData = JSON.parse(JSON.stringify(productions.find(p => p.id === currentProdId)));
  if (!prodEditorData.tags) prodEditorData.tags = []; // blindaje: producciones antiguas sin la columna aún cargada
  prodEditorBaseline = JSON.stringify(prodEditorData);
  prodEditorOrigin = prodEditorBaseline;
  renderProdEditor();
  enterEditor('productionEditorPage');
}

// v170 — ¿El plato/producción entra en el filtro de esa etiqueta? Lo vegano es también
// vegetariano: el filtro "Vegetariano" incluye lo que solo lleva la etiqueta "Vegano".
// v204: las etiquetas del mismo grupo suman (basta una) y los grupos se cruzan (hacen falta todos).
// Ej.: Vegano + Opción vegana = cualquiera de las dos; Vegano + Room service = veganos de room service.
// Una etiqueta que no esté en la lista forma un grupo ella sola.
const TAG_GROUPS = {
  vegetariano: 'dieta', vegano: 'dieta', 'opcion vegana': 'dieta', 'opcion vegetariana': 'dieta',
  'menu infantil': 'servicio', 'room service': 'servicio',
  'fuera de carta': 'estado'
};
function tagGroupOf(id) { const t = tags.find(x => x.id === id); return (t && TAG_GROUPS[normalizeText(t.name)]) || ('t:' + id); }
function matchesTagFilter(item, ids) {
  const groups = {};
  ids.forEach(id => { (groups[tagGroupOf(id)] = groups[tagGroupOf(id)] || []).push(id); });
  return Object.values(groups).every(g => g.some(id => itemHasTag(item, id)));
}

function itemHasTag(item, tagId) {
  if (tagId === TAG_NO_EMB) return isRecipe(item) && pregRisksOf(item).length > 0;
  if (tagId === TAG_CERDO) return isRecipe(item) && hasPork(item);
  const own = item.tags || [];
  if (own.includes(tagId)) return true;
  const t = tags.find(x => x.id === tagId);
  // v205: Vegetariano muestra también los veganos, las opciones veganas y las opciones vegetarianas
  if (t && normalizeText(t.name) === 'vegetariano') {
    return tags.some(x => ['vegano', 'opcion vegana', 'opcion vegetariana'].includes(normalizeText(x.name)) && own.includes(x.id));
  }
  // v203: filtrar por Vegano también muestra los platos con «Opción vegana»
  if (t && normalizeText(t.name) === 'vegano') {
    const opc = tags.find(x => normalizeText(x.name) === 'opcion vegana');
    return !!(opc && own.includes(opc.id));
  }
  return false;
}

// v172 — PRUEBA: franja de color a la izquierda de cada plato según su etiqueta de dieta.
// Con varias etiquetas la franja se parte en tramos. Para quitarla: borrar esta función,
// su llamada en renderRecipes y el bloque v172 de styles.css.
// v177 — Lazo negro en los platos de la etiqueta "Fuera de carta" (se quitan de la carta pero se conservan).
const TAG_FUERA_CARTA = 'tag-fuera-carta';
// v180 — Ajustes → Sistema: mostrar u ocultar los platos "Fuera de carta". Se guarda en Supabase
// (app_settings.show_fuera_carta), así que vale para todos los dispositivos. Oculto por defecto.
let fueraCartaVisible = false;
function showFueraCarta() { return fueraCartaVisible; }
async function toggleFueraCarta() {
  const next = !fueraCartaVisible;
  fueraCartaVisible = next;
  renderCartaAdmin();
  if (typeof renderRecipes === 'function') renderRecipes();
  try {
    const { error } = await sb.from('app_settings').upsert({ key: 'show_fuera_carta', value: next ? '1' : '0' });
    if (error) throw error;
    showToast(next ? 'Fuera de carta visible en todos los dispositivos ✓' : 'Fuera de carta oculto en todos los dispositivos ✓');
  } catch (e) {
    fueraCartaVisible = !next;
    renderCartaAdmin();
    if (typeof renderRecipes === 'function') renderRecipes();
    if (!handleAuthError(e)) showToast('No se pudo guardar el ajuste');
  }
}
// v230 — Admin → Sistema: carta de alérgenos impresa, mejorada o sencilla. Mejorada: aros naranja «se puede
// quitar», leyenda, avisos y columna Embarazo. Sencilla: solo puntos azules. Solo cambia la carta, no las fichas.
// Se guarda en app_settings.alerg_pdf_full (todos los dispositivos). Sencilla por defecto.
let cartaMejorada = false;
async function toggleCartaMejorada() {
  const next = !cartaMejorada;
  cartaMejorada = next;
  renderCartaAdmin();
  try {
    const { error } = await sb.from('app_settings').upsert({ key: 'alerg_pdf_full', value: next ? '1' : '0' });
    if (error) throw error;
    showToast(next ? 'Carta de alérgenos mejorada activada ✓' : 'Carta de alérgenos sencilla activada ✓');
  } catch (e) {
    cartaMejorada = !next;
    renderCartaAdmin();
    if (!handleAuthError(e)) showToast('No se pudo guardar el ajuste');
  }
}
// Cerrar del todo la sesión de este dispositivo (cocina + admin): vuelve a pedir la contraseña.
async function logoutDevice() {
  const ok = await showConfirm({
    title: 'Cerrar sesión en este dispositivo',
    message: 'Se cerrará la sesión de cocina y la de administrador en este dispositivo. Para volver a entrar hará falta la contraseña.',
    confirmText: 'Cerrar sesión', icon: 'logout',
  });
  if (!ok) return;
  _authBusy = true;
  // v234 — scope 'local': antes se cerraba la cuenta en TODOS los dispositivos. Si estaba el admin,
  // se cierra también la sesión de cocina guardada en este dispositivo (no solo se olvida).
  const wasAdmin = isAdmin;
  try { await sb.auth.signOut({ scope: 'local' }); } catch (e) {}
  if (wasAdmin && await restoreKitchenSession()) { try { await sb.auth.signOut({ scope: 'local' }); } catch (e) {} }
  try { localStorage.removeItem(KITCHEN_BACKUP_KEY); } catch (e) {}
  location.reload();
}
function renderSesionAdmin() {
  const box = document.getElementById('sesionSection');
  if (!box) return;
  box.innerHTML = `
    <div class="section-title"><span class="material-symbols-outlined">logout</span> Sesión de este dispositivo</div>
    <div class="card">
      <div style="font-size:13px; color:var(--text2); margin-bottom:10px;">Cierra la sesión de cocina y la de administrador en este dispositivo. Úsalo si vas a prestarlo o dejar de usarlo. Después pedirá la contraseña.</div>
      <button class="btn-pill ghost" onclick="logoutDevice()">
        <span class="material-symbols-outlined" style="font-size:16px;">logout</span> Cerrar sesión en este dispositivo
      </button>
    </div>`;
}
function renderCartaAdmin() {
  const box = document.getElementById('cartaSection');
  if (!box) return;
  const on = showFueraCarta();
  const n = recipes.filter(r => (r.tags || []).includes(TAG_FUERA_CARTA)).length;
  box.innerHTML = `
    <div class="section-title"><span class="material-symbols-outlined">menu_book</span> Platos fuera de carta</div>
    <div class="card">
      <div style="font-size:13px; color:var(--text2); margin-bottom:10px;">Hay <b>${n}</b> ${n === 1 ? 'plato' : 'platos'} con la etiqueta «Fuera de carta». Con esto desactivado no salen en la lista de Platos (no se borran). Vale para todos los dispositivos.</div>
      <button class="btn-pill ${on ? 'filled' : ''}" onclick="toggleFueraCarta()">
        <span class="material-symbols-outlined" style="font-size:16px;">${on ? 'visibility' : 'visibility_off'}</span> ${on ? 'Mostrando fuera de carta' : 'Fuera de carta oculto'}
      </button>
    </div>
    <div class="section-title" style="margin-top:16px;"><span class="material-symbols-outlined">print</span> Tabla de alérgenos</div>
    <div class="card">
      <div style="font-size:13px; color:var(--text2); margin-bottom:10px;"><b>Mejorada:</b> en naranja lo que se puede quitar, y columna Embarazo. <b>Sencilla:</b> solo puntos azules. Solo cambia la tabla que se imprime, no las fichas ni «Imprimir por plato». Vale para todos los dispositivos.</div>
      <button class="btn-pill ${cartaMejorada ? 'filled' : ''}" onclick="toggleCartaMejorada()">
        <span class="material-symbols-outlined" style="font-size:16px;">${cartaMejorada ? 'toggle_on' : 'toggle_off'}</span> ${cartaMejorada ? 'Carta mejorada activada' : 'Carta mejorada desactivada'}
      </button>
    </div>`;
}
// v216 — «No apto embarazo»: etiqueta automática. La app la pone y la quita según los riesgos en embarazo
// de las producciones y de «Y lleva»; no se marca a mano.
const TAG_NO_EMB = 'tag-no-apto-embarazo';
const TAG_CERDO = 'tag-lleva-cerdo'; // v226: automática, como «No apto embarazo»
const AUTO_TAGS = new Set([TAG_NO_EMB, TAG_CERDO]);
function isRecipe(it) { return recipes.includes(it) || (!!recipeEditorData && it === recipeEditorData); }
function itemTagIds(it) {
  const own = (it.tags || []).filter(id => !AUTO_TAGS.has(id));
  if (!isRecipe(it)) return own;
  return [...own, ...(pregRisksOf(it).length ? [TAG_NO_EMB] : []), ...(hasPork(it) ? [TAG_CERDO] : [])];
}
const DIET_STRIPES = { vegetariano: 'veget', vegano: 'vegano' }; // v218: solo quedan estas etiquetas de dieta
function dietStripeAttr(r) {
  const keys = (r.tags || []).map(id => tags.find(t => t.id === id)).filter(Boolean)
    .map(t => DIET_STRIPES[normalizeText(t.name)]).filter(Boolean);
  if (!keys.length) return '';
  const n = keys.length;
  const stops = keys.map((k, i) => `var(--stripe-${k}) ${(i * 100 / n).toFixed(2)}% ${((i + 1) * 100 / n).toFixed(2)}%`);
  return ` data-diet="1" style="--diet-stripe:linear-gradient(to bottom, ${stops.join(', ')})"`;
}

// Fila de chips para filtrar una lista (Platos o Producción). v203: se pueden
// activar varias a la vez (v204: ver matchesTagFilter); tocar una activa la quita. Si no hay
// ninguna etiqueta creada todavía, no pinta nada.
function renderTagFilterRow(page) {
  if (tags.length === 0) return '';
  const active = tagFilter[page];
  return `<div class="chips-row" style="margin-bottom:12px;">
    ${tagsForPage(page, active).map(t => `<button type="button" class="chip ${active.includes(t.id) ? 'active' : ''}" onclick="setTagFilter('${page}','${jsStr(t.id)}')">${escapeHtml(t.name)}</button>`).join('')}
  </div>`;
}
function setTagFilter(page, id) {
  const a = tagFilter[page];
  tagFilter[page] = a.includes(id) ? a.filter(x => x !== id) : [...a, id];
  if (page === 'recipes') renderRecipes(); else renderProductions();
}

// Chips de solo lectura para mostrar las etiquetas de un plato o una
// producción (las producciones ya no tienen categoría: esto la sustituye
// en todos los sitios donde se mostraba). Si no tiene ninguna, no pinta nada.
function tagChipsHtml(item, size) {
  const ids = itemTagIds(item);
  if (!ids.length) return '';
  const style = size ? ` style="font-size:${size}px;"` : '';
  return ids.map(id => {
    const t = tags.find(x => x.id === id);
    return t ? `<span class="tag tag-etiqueta"${style}>${escapeHtml(t.name)}</span>` : '';
  }).join('');
}

// Selector de etiquetas, compartido entre el editor de recetas y el de
// producciones: una fila de chips, tocar una la marca o la desmarca.
// v208: etiquetas que solo tienen sentido en platos (no se ofrecen en producciones salvo que ya estén puestas)
const DISH_ONLY_TAGS = new Set(['no apto embarazo', 'lleva cerdo', 'opcion vegana', 'opcion vegetariana', 'fuera de carta', 'room service', 'menu infantil']);
function tagsForPage(page, selected) {
  if (page !== 'productions') return tags;
  return tags.filter(t => !DISH_ONLY_TAGS.has(normalizeText(t.name)) || (selected || []).includes(t.id));
}
function renderTagPicker(selectedIds, toggleFnName) {
  if (tags.length === 0) {
    return `<p style="font-size:13px; color:var(--text2);">Aún no has creado ninguna etiqueta. Se crean desde <b>Admin → Etiquetas</b>.</p>`;
  }
  const sel = selectedIds || [];
  // v216: «No apto embarazo» no se elige a mano (es automática)
  const list = (toggleFnName === 'toggleProdEditorTag' ? tagsForPage('productions', sel) : tags).filter(t => !AUTO_TAGS.has(t.id));
  return `<div style="display:flex; flex-wrap:wrap; gap:8px;">
    ${list.map(t => `<button type="button" class="chip ${sel.includes(t.id) ? 'active' : ''}" onclick="${toggleFnName}('${jsStr(t.id)}')">${escapeHtml(t.name)}</button>`).join('')}
  </div>`;
}
function toggleProdEditorTag(id) {
  const i = prodEditorData.tags.indexOf(id);
  if (i === -1) prodEditorData.tags.push(id); else prodEditorData.tags.splice(i, 1);
  renderProdEditor();
}
function toggleRecipeEditorTag(id) {
  const i = recipeEditorData.tags.indexOf(id);
  if (i === -1) recipeEditorData.tags.push(id); else recipeEditorData.tags.splice(i, 1);
  renderRecipeEditor();
}

function renderProdEditor() {
  const p = prodEditorData;
  const isNew = prodEditorMode === 'add';

  const ings = p.ingredients.map((ing, i) => `
    <div class="ing-edit-row" data-index="${i}">
      <div class="drag-handle"><span class="material-symbols-outlined">drag_indicator</span></div>
      <div class="ing-edit-name ce-input" contenteditable="true" data-placeholder="Ingrediente" oninput="prodEditorData.ingredients[${i}].name=this.innerText.trim()">${escapeHtml(ing.name)}</div>
      <div class="ing-edit-amount ce-input" contenteditable="true" inputmode="decimal" data-placeholder="0" oninput="prodEditorData.ingredients[${i}].amount=parseFloat(this.innerText.replace(',','.'))||0">${ing.amount}</div>
      <div class="ing-edit-unit ce-input" contenteditable="true" data-placeholder="ud" oninput="prodEditorData.ingredients[${i}].unit=this.innerText.trim()">${escapeHtml(ing.unit)}</div>
      <button class="btn-remove" onclick="prodEditorData.ingredients.splice(${i},1); renderProdEditor();">
        <span class="material-symbols-outlined" style="font-size:20px;">close</span>
      </button>
    </div>`).join('');

  const stps = p.steps.map((s, i) => `
    <div class="step-edit-row" data-index="${i}">
      <div class="drag-handle"><span class="material-symbols-outlined">drag_indicator</span></div>
      <div class="step-edit-num">${i + 1}</div>
      <textarea rows="2" oninput="prodEditorData.steps[${i}]=this.value">${escapeHtml(s)}</textarea>
      <button class="btn-remove" onclick="prodEditorData.steps.splice(${i},1); renderProdEditor();">
        <span class="material-symbols-outlined" style="font-size:20px;">close</span>
      </button>
    </div>`).join('');

  document.getElementById('productionEditorPage').innerHTML = `
    <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:20px;">
      <button class="back-btn" onclick="cancelProdEditor()">
        <span class="material-symbols-outlined">close</span> Cancelar
      </button>
      <span style="font-size:17px; font-weight:800;">${isNew ? 'Nueva producción' : 'Editar producción'}</span>
      <button class="btn-pill filled" id="saveProdBtn" onclick="saveProduction()">Guardar</button>
    </div>
    <div class="card">
      <div class="form-group">
        <div class="form-label">Nombre</div>
        <div class="form-input contenteditable-input" contenteditable="true" data-placeholder="Nombre de la producción..." oninput="prodEditorData.name=this.innerText.trim()">${escapeHtml(p.name)}</div>
      </div>
      <div class="form-group">
        <div class="form-label">Descripción (opcional)</div>
        <textarea class="form-textarea" rows="2" oninput="prodEditorData.description=this.value">${escapeHtml(p.description || '')}</textarea>
      </div>
      <div class="form-group">
        <div class="form-label">Etiquetas</div>
        ${renderTagPicker(p.tags, 'toggleProdEditorTag')}
      </div>
    </div>
    <div class="card">
      <div class="section-title" style="margin-bottom:12px;"><span class="material-symbols-outlined">warning</span> Alérgenos</div>
      ${renderAllergenSelector(p.allergens || [], 'toggleProdAllergen')}
    </div>
    <div class="card">
      <div class="section-title" style="margin-bottom:12px;"><span class="material-symbols-outlined">pregnant_woman</span> Riesgos en embarazo</div>
      ${renderPregSelector(p.preg_risks || [], 'toggleProdPreg')}
    </div>
    <div class="card">
      <div class="section-title" style="margin-bottom:12px;"><span class="material-symbols-outlined">no_meals</span> Cerdo</div>
      <div class="allergen-selector"><div class="allergen-option ${p.cerdo ? 'selected' : ''}" onclick="toggleProdCerdo()">
        <span class="allergen-emoji">🐖</span><span class="allergen-label">Lleva cerdo o derivados</span></div></div>
      <p style="font-size:12px; color:var(--text2); margin-top:8px;">Para clientes que no comen cerdo. No es un alérgeno. En «Y lleva» del plato se marca terminando la línea con «(cerdo)».</p>
    </div>
    <div class="card">
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
        <div class="section-title" style="margin-bottom:0;"><span class="material-symbols-outlined">grocery</span> Ingredientes</div>
        <button class="btn-pill" onclick="prodEditorData.ingredients.push({id:Date.now().toString(),name:'',amount:0,unit:'g'}); renderProdEditor(); focusLast('#prodIngList .ing-edit-name');">
          <span class="material-symbols-outlined" style="font-size:16px;">add</span> Añadir
        </button>
      </div>
      <div id="prodIngList">${ings}</div>
    </div>
    <div class="card">
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
        <div class="section-title" style="margin-bottom:0;"><span class="material-symbols-outlined">format_list_numbered</span> Elaboración</div>
        <button class="btn-pill" onclick="prodEditorData.steps.push(''); renderProdEditor(); focusLast('#prodStepList textarea');">
          <span class="material-symbols-outlined" style="font-size:16px;">add</span> Añadir paso
        </button>
      </div>
      <div id="prodStepList">${stps}</div>
    </div>`;

  initSortable('prodIngList', prodEditorData.ingredients, renderProdEditor);
  initSortable('prodStepList', prodEditorData.steps, renderProdEditor);
}

async function saveProduction() {
  prodEditorData.name = (prodEditorData.name || '').trim();
  if (!prodEditorData.name) { showToast('El nombre es obligatorio'); return; }
  prodEditorData.ingredients = (prodEditorData.ingredients || []).filter(i => (i.name || '').trim());
  prodEditorData.steps       = (prodEditorData.steps || []).map(x => (x || '').trim()).filter(Boolean);
  if (prodEditorMode === 'edit' && prodEditorOrigin) {
    const merged = await mergeBeforeSave('productions', JSON.parse(prodEditorOrigin), prodEditorData, 'Producción');
    if (!merged) return;
    prodEditorData = merged;
  }
  const btn = document.getElementById('saveProdBtn');
  const ok = await runWithLoading(btn, 'Guardando...', async () => {
    const { error } = await sb.from('productions').upsert(prodEditorData);
    if (error) { console.error(error); if (!handleAuthError(error)) showToast('Error al guardar: ' + (error.message || 'desconocido')); return false; }
    return true;
  });
  if (!ok) return;
  if (prodEditorMode === 'add') productions.push(prodEditorData);
  else productions = productions.map(p => p.id === prodEditorData.id ? prodEditorData : p);
  currentProdId = prodEditorData.id;
  prodEditorBaseline = JSON.stringify(prodEditorData);
  showToast('Producción guardada ✓');
  exitProdEditor(true);
}

function cancelProdEditor() { return requestExitProdEditor(); }

function exitProdEditor(goToDetail) {
  exitInnerView();
  dropEditorHistoryEntry();
  if (goToDetail && currentProdId) {
    // Editando: se vuelve a la ficha con el mismo "Volver" que tenía (lista o plato de origen).
    // Recién creada: su "Volver" lleva a la lista de producciones.
    const sv = prodEditorMode === 'edit' && productionsSubView && productionsSubView.id === currentProdId ? productionsSubView : null;
    const fromPage = sv ? (sv.fromPage || 'productions') : 'productions';
    prodFromRecipeId = sv ? (sv.fromRecipe || null) : null;
    productionsSubView = { id: currentProdId, fromPage, fromRecipe: prodFromRecipeId };
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    document.getElementById('productionDetailPage').classList.add('active');
    document.getElementById('searchSection').style.display = 'none';
    setActiveNavBtn('productions');
    renderProdDetail(fromPage);
  } else {
    backTo('productions');
    renderProductions();
  }
  prodEditorMode = null; prodEditorData = null; prodEditorBaseline = null; prodEditorOrigin = null;
}

async function deleteProduction(id) {
  const ok = await showConfirm({
    title:       'Eliminar producción',
    message:     '¿Seguro que quieres eliminar esta producción? Esta acción no se puede deshacer.',
    confirmText: 'Eliminar',
    danger:      true,
    icon:        'delete',
    onConfirm:   async () => {
      const { data, error } = await sb.from('productions').delete().eq('id', id).select();
      if (error) throw error;
      if (!data || data.length === 0) throw new Error('No se ha borrado nada: revisa tu sesión de admin (row-level security).');
      productions = productions.filter(p => p.id !== id);
      // Vínculos con platos: si no se quitan, los platos seguían contando esa
      // producción y al volver a vincular fallaba el guardado.
      await sb.from('recipe_productions').delete().eq('production_id', id);
      recipeProductions = recipeProductions.filter(rp => rp.production_id !== id);
    },
  });
  if (!ok) return;
  showToast('Producción eliminada');
  backTo('productions'); renderProductions();
}

// ═══════════════════════════════════════
//   COMENTARIOS
// ═══════════════════════════════════════
function openCommentModal(name, section, id) {
  clearTimeout(_commentCloseTimer); _commentCloseTimer = null; // no cerrar este por el temporizador del anterior
  commentContext = { name, section, id };
  document.getElementById('commentSectionName').textContent = name;
  document.getElementById('commentInput').value = '';
  document.getElementById('commentFormArea').style.display = '';
  document.getElementById('commentSuccess').style.display  = 'none';
  openModalNav('commentModal');
}

let _commentCloseTimer = null;
async function sendComment() {
  const text = document.getElementById('commentInput').value.trim();
  if (!text) { showToast('Escribe el comentario antes de enviarlo'); document.getElementById('commentInput').focus(); return; }
  const newComment = {
    id:           Date.now().toString(),
    section:      commentContext.section,
    section_id:   commentContext.id,
    section_name: commentContext.name,
    text,
    date:         new Date().toLocaleDateString('es-ES'),
    resolved:     false,
  };
  const btn = document.querySelector('#commentModal .btn-action');
  const ok = await runWithLoading(btn, 'Enviando...', async () => {
    const { error } = await sb.from('comments').insert(newComment);
    if (error) { console.error(error); if (!handleAuthError(error)) showToast(error.code === 'P0001' ? error.message : 'Error al enviar'); return false; }
    return true;
  });
  if (!ok) return;
  comments.unshift(newComment);
  updateBadges();
  document.getElementById('commentFormArea').style.display = 'none';
  document.getElementById('commentSuccess').style.display  = '';
  clearTimeout(_commentCloseTimer);
  _commentCloseTimer = setTimeout(() => { _commentCloseTimer = null; closeModal('commentModal'); }, 2200);
}

// ═══════════════════════════════════════
//   ADMIN / LOGIN
// ═══════════════════════════════════════
// Botón "Admin" de arriba: con sesión abre el panel de administración; sin
// sesión pide la contraseña y, al entrar, abre el panel.
let _openAdminAfterLogin = false;
function openAdminPanel(tab) {
  if (tab) adminTab = tab;
  if (!isAdmin) { toggleAdmin(); return; }
  if (currentPage === 'admin' && document.getElementById('adminPage').classList.contains('active')) { renderAdmin(); return; }
  showPage('admin', null);
  window.scrollTo(0, 0);
}

async function adminLogout() {
  radioPreviewStop();
  const ok = await showConfirm({
    title: 'Salir de admin', message: '¿Salir del modo administrador? La tablet sigue con la sesión de cocina.',
    confirmText: 'Salir de admin', icon: 'logout',
  });
  if (!ok) return;
  await dropAdminSession(); // cierra la de admin y vuelve a la de cocina (o pide la contraseña si no se puede)
  isAdmin = false;
  lastBackupAt = null; _backupStampLoaded = false; _historyRows = null; renderBackupBanner();
  comments = []; orderItems = []; rebuildOrderState(); // datos solo de admin: no dejarlos en memoria
  setAdminIndicator(false);
  updateBadges();
  document.getElementById('adminAddRecipeRow').style.display    = 'none';
  document.getElementById('adminAddProductionRow').style.display = 'none';
  document.getElementById('addWeightBtn').style.display = 'none';
  document.getElementById('addBrineBtn').style.display  = 'none';
  renderEventsButton();
  showPage('recipes', document.getElementById('nav-recipes'));
  showToast('Sesión cerrada');
}

async function toggleAdmin() {
  if (isAdmin) {
    openAdminPanel();
  } else {
    _openAdminAfterLogin = true;
    // Crear modal dinámicamente — el campo password no existe en el DOM
    // hasta que se necesita, evitando que Android lo asocie con otros campos
    const existing = document.getElementById('loginModal');
    if (existing) existing.remove();

    const modal = document.createElement('div');
    modal.id = 'loginModal';
    modal.className = 'modal-overlay';
    modal.style.display = 'flex';
    modal.innerHTML = `
      <div class="modal-sheet" onclick="event.stopPropagation()">
        <div class="modal-header">
          <span class="modal-title">Acceso Administrador</span>
          <button class="modal-close" onclick="closeLoginModal()">✕</button>
        </div>
        <div style="text-align:center; padding:12px 0 20px;">
          <span class="material-symbols-outlined" style="font-size:52px; color:var(--primary);">lock</span>
        </div>
        <div class="form-group">
          <div class="form-label">Contraseña</div>
          <input type="password" class="form-input" id="loginInput"
            placeholder="Contraseña de administrador"
            onkeydown="if(event.key==='Enter') doLogin()">
        </div>
        <p id="loginError" style="color:var(--danger); font-size:13px; display:none; margin-bottom:12px;">Contraseña incorrecta</p>
        <button class="btn-action" onclick="doLogin()">Entrar</button>
      </div>`;
    modal.addEventListener('click', e => { if (e.target === modal) closeLoginModal(); });
    document.body.appendChild(modal);
    setTimeout(() => document.getElementById('loginInput')?.focus(), 150);
  }
}

function closeLoginModal() {
  const modal = document.getElementById('loginModal');
  if (modal) modal.remove();
}

async function doLogin() {
  const input = document.getElementById('loginInput');
  const err   = document.getElementById('loginError');
  const btn   = document.querySelector('#loginModal .btn-action');
  if (err) err.style.display = 'none';
  const password = input ? input.value : '';
  if (!password) { if (err) { err.textContent = 'Introduce la contraseña'; err.style.display = ''; } return; }
  if (btn) { btn.disabled = true; btn.textContent = 'Entrando…'; }
  try {
    // Se guarda la sesión de cocina para volver a ella al cerrar la de admin
    try { saveKitchenBackup((await sb.auth.getSession()).data.session); } catch (e2) {}
    _authBusy = true;
    let error;
    try { ({ error } = await sb.auth.signInWithPassword({ email: ADMIN_EMAIL, password })); }
    finally { _authBusy = false; }
    if (error) throw error;
    isAdmin = true;
    closeLoginModal();
    activateAdminUI();
    await reloadAdminData();
    showToast('Bienvenido, Chef 👨‍🍳');
    renderEventsButton();
    if (_openAdminAfterLogin) { _openAdminAfterLogin = false; openAdminPanel(); return; }
    if (currentRecipeId && document.getElementById('detailPage').classList.contains('active')) renderRecipeDetail();
    if (currentProdId   && document.getElementById('productionDetailPage').classList.contains('active')) renderProdDetail(currentPage);
  } catch (e) {
    if (btn) { btn.disabled = false; btn.textContent = 'Entrar'; }
    if (err) { err.textContent = 'Contraseña incorrecta'; err.style.display = ''; }
  }
}

// v111 — Datos que solo puede leer el admin. Con la seguridad de Supabase,
// la sesión de cocina recibe pedidos y comentarios VACÍOS (sin error). Como
// la app arranca con la sesión de cocina, al entrar luego como admin la lista
// de Pedidos y los comentarios salían vacíos hasta el siguiente refresco
// automático (hasta 15 min después). Ahora se piden en cuanto entras.
async function reloadAdminData() {
  try {
    const [cRes, oRes] = await Promise.all([
      sb.from('comments').select('*').order('created_at', { ascending: false }),
      sb.from('order_items').select('*'),
    ]);
    if (!cRes.error) comments = cRes.data || [];
    if (!oRes.error) { orderItems = oRes.data || []; rebuildOrderState(); }
    updateBadges();
    if (currentPage === 'fichas' && utilTab === 'pedidos') renderPedidosList();
  } catch (e) { console.warn('No se pudieron cargar los datos de admin:', e?.message || e); }
}

function activateAdminUI() {
  setAdminIndicator(true);
  loadBackupStamp();
  updateBadges();
  if (currentPage === 'recipes')     document.getElementById('adminAddRecipeRow').style.display    = '';
  if (currentPage === 'productions') document.getElementById('adminAddProductionRow').style.display = '';
  if (currentPage === 'fichas') renderFichas();
}

// ─── Acceso de la cocina ─────────
// La app no carga ningún dato hasta que hay sesión iniciada. El equipo de cocina
// entra con una contraseña común (cuenta KITCHEN_EMAIL); la sesión se queda
// guardada en ese dispositivo, así que en el monitor fijo se escribe una vez.
// El admin tiene su propia cuenta; al cerrar la de admin se vuelve a la de cocina.
let _authBusy = false; // true mientras se cambia de usuario, para no confundirlo con una sesión caducada
const KITCHEN_BACKUP_KEY = 'rubencechef-kitchen-session';

function saveKitchenBackup(session) {
  try {
    // v235: los dispositivos con la sesión ya abierta pueden tener guardado aún el nombre de cuenta anterior
    if (session && session.user && session.user.email && session.user.email !== ADMIN_EMAIL) {
      localStorage.setItem(KITCHEN_BACKUP_KEY, JSON.stringify({ access_token: session.access_token, refresh_token: session.refresh_token }));
    }
  } catch (e) {}
}

async function restoreKitchenSession() {
  try {
    const raw = localStorage.getItem(KITCHEN_BACKUP_KEY);
    if (!raw) return false;
    const { access_token, refresh_token } = JSON.parse(raw);
    const { data, error } = await sb.auth.setSession({ access_token, refresh_token });
    if (error || !data || !data.session) { localStorage.removeItem(KITCHEN_BACKUP_KEY); return false; }
    saveKitchenBackup(data.session); // los tokens se han renovado
    return true;
  } catch (e) { return false; }
}

// Cierra la sesión de admin y vuelve a la de cocina; si no se puede, pide la contraseña.
async function dropAdminSession() {
  _authBusy = true;
  try {
    try { await sb.auth.signOut({ scope: 'local' }); } catch (e) {}
    const ok = await restoreKitchenSession();
    if (!ok) showAuthGate();
  } finally { _authBusy = false; }
}

function initAuthListener() {
  // Si la sesión se pierde (contraseña cambiada, cuenta borrada, sesión revocada): pantalla de acceso
  try {
    sb.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT' && !_authBusy) showAuthGate('La sesión ha caducado. Introduce la contraseña.');
    });
  } catch (e) {}
}

// Si suena una alarma justo cuando se pierde la sesión, la pantalla de acceso
// espera a que se pare (con el botón Detener, sin necesitar contraseña) antes
// de taparlo todo: si no, el timer quedaría sonando sin forma de pararlo.
function showAuthGate(msg) {
  if (typeof timerIsRinging === 'function' && timerIsRinging()) {
    setTimeout(() => showAuthGate(msg), 1000);
    return;
  }
  const g = document.getElementById('authGate');
  if (!g) return;
  g.style.display = 'flex';
  document.body.classList.add('gated');
  const u = document.getElementById('gateUser'); if (u) u.value = KITCHEN_EMAIL;
  const err = document.getElementById('gateError');
  if (err) { err.textContent = msg || ''; err.style.display = msg ? '' : 'none'; }
  const btn = document.getElementById('gateBtn'); if (btn) { btn.disabled = false; btn.textContent = 'Entrar'; }
  // Sin datos de la sesión anterior detrás de la pantalla
  recipes = []; productions = []; recipeProductions = []; comments = []; weights = []; brines = [];
  tags = []; tagFilter = { recipes: [], productions: [] }; importantDates = []; orderItems = []; customStations = []; isAdmin = false;
  melodies = []; melodyDefaultId = '1'; melodyTonesLoaded = new Set(); midiEdit = null; midiStopPreview(); applyMelodyOptions();
  setAdminIndicator(false);
  ['adminAddRecipeRow', 'adminAddProductionRow', 'addWeightBtn', 'addBrineBtn'].forEach(id => { const el = document.getElementById(id); if (el) el.style.display = 'none'; });
  const fb = document.getElementById('floatBackBtn'); if (fb) fb.classList.remove('show'); // no dejar la flecha suelta sobre la pantalla de acceso
  setTimeout(() => { const i = document.getElementById('gateInput'); if (i) { i.value = ''; i.focus(); } }, 120);
}

function hideAuthGate() {
  const g = document.getElementById('authGate');
  if (g) g.style.display = 'none';
  document.body.classList.remove('gated');
  if (typeof updateFloatBack === 'function') updateFloatBack(); // recalcula si la flecha debe verse, según por dónde va la página
}

function toggleGatePw() {
  const i = document.getElementById('gateInput'), ic = document.getElementById('gateEyeIcon');
  if (!i) return;
  const show = i.type === 'password';
  i.type = show ? 'text' : 'password';
  if (ic) ic.textContent = show ? 'visibility_off' : 'visibility';
}

async function gateLogin() {
  const input = document.getElementById('gateInput'), err = document.getElementById('gateError'), btn = document.getElementById('gateBtn');
  const password = input ? input.value : '';
  const fail = (t) => { if (err) { err.textContent = t; err.style.display = ''; } if (btn) { btn.disabled = false; btn.textContent = 'Entrar'; } if (input) { input.select(); } };
  if (!password) { fail('Introduce la contraseña'); return; }
  if (err) err.style.display = 'none';
  if (btn) { btn.disabled = true; btn.textContent = 'Entrando…'; }
  try {
    _authBusy = true;
    // Primero la cuenta de cocina; si la contraseña no es esa, se prueba como admin
    // (así el admin también puede entrar directamente desde esta pantalla)
    let { data, error } = await sb.auth.signInWithPassword({ email: KITCHEN_EMAIL, password });
    if (error && /invalid login credentials/i.test(error.message || '')) {
      ({ data, error } = await sb.auth.signInWithPassword({ email: ADMIN_EMAIL, password }));
    }
    if (error) {
      if (error.status === 429 || /rate limit|too many/i.test(error.message || '')) fail('Demasiados intentos. Espera un minuto.');
      else if (/invalid login credentials/i.test(error.message || '')) fail('Contraseña incorrecta');
      else fail('No se pudo conectar. Comprueba la conexión.');
      return;
    }
    saveKitchenBackup(data && data.session);
    hideAuthGate();
    if (currentPage === 'admin') showPage('recipes', document.getElementById('nav-recipes'));
    loadData();
  } catch (e) {
    fail('No se pudo conectar. Comprueba la conexión.');
  } finally { _authBusy = false; }
}

// Arranque: sin sesión no se carga nada; con sesión (o sin red pero con sesión guardada), se cargan los datos
async function startApp() {
  let session = null, err = null;
  try { const r = await sb.auth.getSession(); session = r.data && r.data.session; err = r.error; } catch (e) { err = e; }
  if (session) { hideAuthGate(); loadData(); return; }
  let hasStored = false;
  try { hasStored = Object.keys(localStorage).some(k => /^sb-.+-auth-token$/.test(k)); } catch (e) {}
  if (err && hasStored && navigator.onLine === false) { hideAuthGate(); loadData(); return; } // sin conexión: saldrá el aviso con "Reintentar"
  showAuthGate();
}

async function restoreAdminSession() {
  try {
    const { data: { session } } = await sb.auth.getSession();
    // Ahora también existe la sesión de cocina: solo es admin quien entró con la cuenta de admin
    if (session && session.user && session.user.email === ADMIN_EMAIL) {
      isAdmin = true;
      activateAdminUI();
    }
  } catch(e) {}
}

// Marca/desmarca un evento como de alto riesgo (mucho trabajo previsto).
// Solo tiene efecto real con sesión de admin (RLS lo exige); optimista en
// pantalla, se revierte si el guardado falla.
async function toggleHighRisk(id) {
  const item = importantDates.find(d => d.id === id);
  if (!item) return;
  const newValue = !item.high_risk;

  const applyLocally = val => {
    importantDates = importantDates.map(d => d.id === id ? { ...d, high_risk: val } : d);
    renderImportantDatesAdmin();
    renderEventsButton();
    const modal = document.getElementById('eventsModal');
    if (modal && modal.style.display === 'flex') renderEventsModalBody();
  };

  applyLocally(newValue);
  try {
    const { data, error } = await sb.from('important_dates').update({ high_risk: newValue }).eq('id', id).select();
    if (error || !data || data.length === 0) {
      const effectiveError = error || new Error('No se ha guardado nada: revisa tu sesión de admin (row-level security).');
      if (!handleAuthError(effectiveError)) showToast('Error al guardar');
      applyLocally(!newValue); // revertir
    }
  } catch (e) {
    showToast('Error al guardar');
    applyLocally(!newValue);
  }
}

// ─── Avisos: reconocer el mismo evento aunque se escriba distinto ───
// v113 — Antes solo se reconocían repetidos si el título coincidía casi
// palabra por palabra. Ahora se comparan las palabras que identifican el
// evento (artista, equipos, recinto), ignorando relleno ("concierto",
// "de", "en"…), con alias de recintos y equipos, y en el mismo día.
const EVENT_ALIASES = [
  [/\bwizink( center)?\b/g, 'movistar arena'],
  [/\bbarclaycard center\b/g, 'movistar arena'],
  [/\bpalacio de los? deportes\b/g, 'movistar arena'],
  [/\b(riyadh air )?metropolitano\b/g, 'metropolitano'],
  [/\bcivitas metropolitano\b/g, 'metropolitano'],
  [/\bsantiago bernabeu\b/g, 'bernabeu'],
  [/\breal madrid( c\.?f\.?)?\b/g, 'realmadrid'],
  [/\b(club )?atletico( de)? madrid\b|\bat\.? madrid\b|\batm\b/g, 'atletico'],
  [/\brayo vallecano\b/g, 'rayo'],
  [/\bfc barcelona\b|\bbarça\b|\bbarca\b/g, 'barcelona'],
];
const EVENT_NOISE = new Set(['concierto','conciertos','partido','futbol','liga','copa','champions','league','tour','gira','directo','live',
  'en','de','del','la','el','los','las','con','y','e','a','al','vs','v','the','fc','cf','cd','ud','club','madrid','estadio','jornada']);
function eventTokens(title) {
  let t = normalizeText(title);
  EVENT_ALIASES.forEach(([re, to]) => { t = t.replace(re, to); });
  return new Set(t.replace(/[^a-z0-9ñ]+/g, ' ').split(' ')
    .filter(w => w && !EVENT_NOISE.has(w) && !(/^\d{1,2}$/.test(w))));
}
// 0..1: qué parte de las palabras del título más corto aparece en el otro
function eventSimilarity(a, b) {
  const A = eventTokens(a), B = eventTokens(b);
  if (A.size === 0 || B.size === 0) return normalizeText(a) === normalizeText(b) ? 1 : 0;
  let shared = 0;
  A.forEach(w => { if (B.has(w)) shared++; });
  return shared / Math.min(A.size, B.size);
}
const _evMinutes = t => { const m = String(t || '').match(/^(\d{1,2}):(\d{2})/); return m ? (+m[1]) * 60 + (+m[2]) : null; };
// ¿Es el mismo evento? Mismo día, título muy parecido y (si ambos tienen hora) horas cercanas
function sameEvent(a, b, minSim) {
  if (!a || !b || a.event_date !== b.event_date) return false;
  const ta = _evMinutes(a.event_time), tb = _evMinutes(b.event_time);
  if (ta !== null && tb !== null && Math.abs(ta - tb) >= 180) return false;
  return eventSimilarity(a.title, b.title) >= (minSim || 0.75);
}
// Quita repetidos de una lista (solo al mostrar; no borra nada): se queda con el que más datos tiene
function dedupeEvents(list) {
  const kept = [];
  list.forEach(ev => {
    const i = kept.findIndex(k => sameEvent(k, ev));
    if (i === -1) { kept.push(ev); return; }
    const score = e => (e.event_time ? 2 : 0) + (e.note ? 1 : 0) + (e.high_risk ? 1 : 0);
    if (score(ev) > score(kept[i])) kept[i] = ev;
  });
  return kept;
}

const EVENT_ICONS = { futbol: '⚽', concierto: '🎤', evento: '📅' };

function renderImportantDatesAdmin() {
  const el = document.getElementById('importantDatesSection');
  if (!el) return;
  if (!isAdmin) { el.innerHTML = ''; return; }

  if (currentPage === 'admin') renderAdminTabs(); // número de pendientes en la pestaña
  const pending = importantDates.filter(d => d.status === 'pendiente')
    .sort((a, b) => a.event_date.localeCompare(b.event_date));
  const today = todayKey();
  const active = importantDates.filter(d => d.status === 'aprobado' && d.event_date >= today)
    .sort((a, b) => a.event_date.localeCompare(b.event_date));

  const fmtDate = iso => new Date(iso + 'T00:00:00')
    .toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' });

  const highRiskBtn = d => `
        <button class="btn-icon" onclick="toggleHighRisk('${jsStr(d.id)}')" aria-label="${d.high_risk ? 'Quitar alto riesgo' : 'Marcar alto riesgo'}">
          <span class="material-symbols-outlined" style="font-size:18px; color:${d.high_risk ? 'var(--danger)' : 'var(--outline)'};">warning</span>
        </button>`;

  // Posibles repetidos: pendientes que se parecen a un aviso aprobado o a otro pendiente anterior
  const dupInfo = d => {
    const i = importantDates.indexOf(d);
    const other = importantDates.find((o, j) => o !== d && o.status !== 'descartado' &&
      (o.status === 'aprobado' || j < i) && sameEvent(o, d, 0.5));
    if (!other) return null;
    return { other, strict: sameEvent(other, d, 0.75) };
  };
  const dupCount = pending.filter(d => dupInfo(d)?.strict).length;

  const row = (d, actions) => `
    <div class="comment-card ${d.high_risk ? 'high-risk' : ''}">
      <div style="flex:1;">
        <div class="comment-recipe">${EVENT_ICONS[d.category] || '📅'} ${escapeHtml(fmtDate(d.event_date))}${d.event_time ? ' · ' + escapeHtml(String(d.event_time).slice(0, 5)) : ''}</div>
        <div class="comment-text">${escapeHtml(d.title)}</div>
        ${d.note ? `<div class="comment-date">${escapeHtml(d.note)}</div>` : ''}
        ${d.status === 'pendiente' && dupInfo(d) ? `<div class="comment-date" style="color:var(--danger);">⚠ Posible repetido de «${escapeHtml(dupInfo(d).other.title)}»</div>` : ''}
      </div>
      <div style="display:flex; gap:6px; flex-shrink:0;">${highRiskBtn(d)}${actions}</div>
    </div>`;

  const pendingHtml = pending.length === 0
    ? `<div class="card" style="text-align:center; padding:20px; color:var(--text2); font-size:13px;">Sin sugerencias pendientes</div>`
    : pending.map(d => row(d, `
        <button class="btn-pill" onclick="approveImportantDate('${jsStr(d.id)}', this)">
          <span class="material-symbols-outlined" style="font-size:15px;">check</span> Aprobar
        </button>
        <button class="btn-icon" onclick="discardImportantDate('${jsStr(d.id)}', this)" aria-label="Descartar sugerencia">
          <span class="material-symbols-outlined" style="font-size:18px; color:var(--danger);">close</span>
        </button>`)).join('');

  const activeHtml = active.length === 0 ? '' : `
    <div class="section-title" style="margin-top:14px;">
      <span class="material-symbols-outlined">event_available</span> Avisos activos
    </div>
    ${active.map(d => row(d, `
        <button class="btn-icon" onclick="deleteImportantDate('${jsStr(d.id)}')" aria-label="Eliminar aviso">
          <span class="material-symbols-outlined" style="font-size:18px; color:var(--danger);">delete</span>
        </button>`)).join('')}`;

  el.innerHTML = `
    <div class="section-title">
      <span class="material-symbols-outlined">stadium</span> Partidos y conciertos
      ${pending.length > 0 ? '<span class="badge">' + pending.length + '</span>' : ''}
    </div>
      <div style="display:flex; align-items:center; gap:10px; margin-bottom:10px; flex-wrap:wrap;">
        <button class="btn-pill" onclick="openImportCsvModal()">
          <span class="material-symbols-outlined" style="font-size:16px;">upload_file</span> Importar CSV
        </button>
        <label style="display:flex; align-items:center; gap:6px; font-size:13px; color:var(--text2);">
          Días de antelación
          <input type="number" class="form-input" min="1" max="90" value="${eventsWindowDays}"
                 onchange="this.value = updateEventsWindowDays(this.value)" style="width:64px; padding:6px 8px;">
        </label>
      </div>
      <div class="section-title" style="margin-top:18px;">
        <span class="material-symbols-outlined">pending_actions</span> Pendientes de aprobar
      </div>
      ${dupCount > 0 ? `
      <button class="btn-pill" style="margin-bottom:10px;" onclick="discardDuplicatePending(this)">
        <span class="material-symbols-outlined" style="font-size:16px;">content_copy</span> Descartar ${dupCount} repetido${dupCount === 1 ? '' : 's'}
      </button>` : ''}
      ${pendingHtml}
      ${activeHtml}`;
}

// Descarta de golpe las sugerencias pendientes que repiten un aviso ya aprobado
// o una sugerencia anterior (mismo día, mismo evento aunque el nombre cambie).
async function discardDuplicatePending(btn) {
  const ids = importantDates.filter((d, i) => d.status === 'pendiente' &&
    importantDates.some((o, j) => o !== d && o.status !== 'descartado' && (o.status === 'aprobado' || j < i) && sameEvent(o, d)))
    .map(d => d.id);
  if (ids.length === 0) { showToast('No hay repetidos'); return; }
  const ok = await showConfirm({
    title: 'Descartar repetidos',
    message: `Se descartarán ${ids.length} sugerencia${ids.length === 1 ? '' : 's'} pendiente${ids.length === 1 ? '' : 's'} que repite${ids.length === 1 ? '' : 'n'} un aviso que ya tienes. ¿Continuar?`,
    confirmText: 'Descartar', icon: 'content_copy',
  });
  if (!ok) return;
  await runWithLoading(btn, 'Descartando...', async () => {
    const { data, error } = await sb.from('important_dates').update({ status: 'descartado' }).in('id', ids).select();
    if (error || !data || data.length === 0) {
      if (!handleAuthError(error || new Error('sin cambios'))) showToast('Error al descartar');
      return;
    }
    importantDates = importantDates.map(d => ids.includes(d.id) ? { ...d, status: 'descartado' } : d);
    renderImportantDatesAdmin();
    showToast(`${data.length} repetido${data.length === 1 ? '' : 's'} descartado${data.length === 1 ? '' : 's'} ✓`);
  });
}

async function approveImportantDate(id, btn) {
  await runWithLoading(btn, '', async () => {
    const { data, error } = await sb.from('important_dates').update({ status: 'aprobado' }).eq('id', id).select();
    if (error || !data || data.length === 0) {
      const effectiveError = error || new Error('No se ha guardado nada: revisa tu sesión de admin (row-level security).');
      if (!handleAuthError(effectiveError)) showToast('Error al aprobar');
      throw effectiveError;
    }
    importantDates = importantDates.map(d => d.id === id ? { ...d, status: 'aprobado' } : d);
  }).catch(() => {});
  renderImportantDatesAdmin();
  renderEventsButton();
}

async function discardImportantDate(id, btn) {
  await runWithLoading(btn, '', async () => {
    const { data, error } = await sb.from('important_dates').update({ status: 'descartado' }).eq('id', id).select();
    if (error || !data || data.length === 0) {
      const effectiveError = error || new Error('No se ha guardado nada: revisa tu sesión de admin (row-level security).');
      if (!handleAuthError(effectiveError)) showToast('Error al descartar');
      throw effectiveError;
    }
    importantDates = importantDates.map(d => d.id === id ? { ...d, status: 'descartado' } : d);
  }).catch(() => {});
  renderImportantDatesAdmin();
}

async function deleteImportantDate(id) {
  const ok = await showConfirm({
    title:       'Eliminar aviso',
    message:     '¿Seguro que quieres eliminar este aviso? No se puede deshacer.',
    confirmText: 'Eliminar',
    danger:      true,
    icon:        'delete',
    onConfirm:   async () => {
      const { data, error } = await sb.from('important_dates').delete().eq('id', id).select();
      if (error) throw error;
      if (!data || data.length === 0) throw new Error('No se ha borrado nada: revisa tu sesión de admin (row-level security).');
      importantDates = importantDates.filter(d => d.id !== id);
    },
  });
  if (!ok) return;
  showToast('Aviso eliminado');
  renderImportantDatesAdmin();
  renderEventsButton();
  const modal = document.getElementById('eventsModal');
  if (modal && modal.style.display === 'flex') renderEventsModalBody();
}

// Devuelve el valor aplicado (1-90) para que la casilla muestre lo que de verdad
// se guarda (antes se podía escribir 50 y se guardaba el máximo sin que se viera)
function updateEventsWindowDays(value) {
  const days = Math.max(1, Math.min(90, parseInt(value, 10) || 5));
  eventsWindowDays = days;
  renderEventsButton(); // se aplica al instante, sin esperar a guardar
  (async () => {
    try {
      const { error } = await sb.from('app_settings').upsert({ key: 'events_window_days', value: String(days) });
      if (error) { if (!handleAuthError(error)) showToast('Error al guardar el ajuste'); }
      else showToast(`Avisos con ${days} día${days === 1 ? '' : 's'} de antelación ✓`);
    } catch (e) { showToast('Error al guardar el ajuste'); }
  })();
  return days;
}

function openImportCsvModal() {
  document.getElementById('csvImportInput').value = '';
  document.getElementById('csvImportResult').textContent = '';
  openModalNav('importCsvModal');
}

// Pega el CSV separado por ";" (fecha;hora;titulo;categoria;nota), venga de donde venga,
// filtra las filas que no cumplan el formato mínimo, descarta las que ya
// existan (en cualquier estado) o se repitan dentro del propio CSV (ver
// sameEvent) y guarda el resto como sugerencias pendientes de aprobar.
async function importCsvEvents(btn) {
  const input    = document.getElementById('csvImportInput');
  const resultEl = document.getElementById('csvImportResult');
  const raw = (input.value || '').trim();
  if (!raw) { resultEl.textContent = 'Pega el CSV primero.'; return; }

  const lines = raw.replace(/^\uFEFF/, '').split('\n').map(l => l.trim()).filter(l => l);
  const rows = [];
  let pastCount = 0;
  const todayIso = todayKey();
  // Categorías tal como las suele escribir una IA ("Fútbol", "CONCIERTO", "partido"...)
  const CAT = { futbol: 'futbol', partido: 'futbol', concierto: 'concierto', evento: 'evento' };
  for (const line of lines) {
    // Cada campo sin espacios ni comillas alrededor ("…" que añaden algunas IA)
    const parts = line.split(';').map(p => p.trim().replace(/^"(.*)"$/, '$1').trim());
    if (parts.length < 4) continue;
    let [fecha, hora, titulo, categoria, nota] = parts;
    // También se acepta DD/MM/AAAA
    const dmy = String(fecha).match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    if (dmy) fecha = `${dmy[3]}-${dmy[2].padStart(2, '0')}-${dmy[1].padStart(2, '0')}`;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) continue; // descarta la cabecera y líneas raras
    if (!titulo) continue;
    if (fecha < todayIso) { pastCount++; continue; }   // eventos ya pasados: no sirven como aviso
    rows.push({
      event_date: fecha,
      event_time: (() => { const m = String(hora || '').match(/^(\d{1,2}):(\d{2})/); return m && +m[1] < 24 && +m[2] < 60 ? `${m[1].padStart(2, '0')}:${m[2]}` : null; })(), // "null", "21:00h"… → válido o vacío
      title:      titulo,
      category:   CAT[normalizeText(categoria)] || 'evento',
      note:       nota || null,
      status:     'pendiente',
      source:     'ia',
    });
  }

  if (rows.length === 0) {
    resultEl.textContent = pastCount > 0
      ? `⚠️ Todas las filas (${pastCount}) tienen fechas ya pasadas: no se ha importado nada.`
      : '⚠️ No se ha reconocido ninguna fila válida. Revisa que las fechas estén en formato AAAA-MM-DD (o DD/MM/AAAA) y separadas por ";".';
    return;
  }

  // Repetidos: mismo día y mismo evento aunque el nombre esté escrito distinto
  // (ver sameEvent). Se compara con todo lo guardado, en cualquier estado.
  const isDuplicate = ev => importantDates.some(d => sameEvent(d, ev));
  const newRows = rows.filter(r => !isDuplicate(r));
  const skipped = rows.length - newRows.length;

  // Además de comparar con lo que ya había guardado, evita meter dos veces
  // el mismo evento si el propio CSV pegado lo repite por error.
  const dedupedRows = [];
  newRows.forEach(r => { if (!dedupedRows.some(x => sameEvent(x, r))) dedupedRows.push(r); });
  const skippedInBatch = newRows.length - dedupedRows.length;

  if (dedupedRows.length === 0) {
    resultEl.textContent = `Las ${rows.length} fila(s) ya estaban guardadas. Nada nuevo que importar.`;
    return;
  }

  const ok = await runWithLoading(btn, 'Importando...', async () => {
    const { data, error } = await sb.from('important_dates').insert(dedupedRows).select();
    if (error) { if (!handleAuthError(error)) resultEl.textContent = 'Error al guardar en la base de datos.'; throw error; }
    importantDates = importantDates.concat(data || []);
  }).then(() => true).catch(() => false);

  if (!ok) return;

  const omitted = skipped + skippedInBatch;
  resultEl.textContent = `✅ ${dedupedRows.length} evento(s) nuevo(s) importado(s) como pendiente(s).` +
    (omitted > 0 ? ` (${omitted} repetido(s) y se han omitido.)` : '') +
    (pastCount > 0 ? ` (${pastCount} con fecha ya pasada, omitido(s).)` : '');
  input.value = '';
  renderImportantDatesAdmin();
  showToast('Eventos importados ✓');
}

// ─── Biblioteca de melodías del timer/alarma ─────────
// El admin sube archivos MIDI ya recortados (con la herramienta aparte
// recortar-midi.html) y les pone un nombre; se guardan en la tabla
// timer_melodies y el archivo en un almacén PRIVADO de Supabase Storage
// (bucket "timer-sounds": solo se lee con sesión iniciada). Al crear un
// timer o una alarma, se elige una en el propio panel; siempre hay una
// predeterminada (de serie, si no se ha marcado ninguna subida).
const MEL_BUCKET = 'timer-sounds';
let melodies = [];          // filas de timer_melodies ya cargadas: [{id,name,file,tracks,start,end_s}]
let melodyDefaultId = '1';  // id predeterminado: '1' (tono clásico), 'jingle', 'diesirae', o el id de una subida
let melodyTonesLoaded = new Set(); // ids cuyas notas ya se han descargado y pasado al timer en este dispositivo
let midiEdit = null;        // lo que se está subiendo ahora mismo: { name, buffer, parsed, sel, start, end }
const newIdStr = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

function applyMelodyOptions(_retries) {
  if (typeof setMelodyOptions === 'function') {
    setMelodyOptions(melodies.map(m => ({ id: m.id, name: m.name })), melodyDefaultId);
  } else if ((_retries || 0) < 20) {
    // timer.js puede tardar un instante más en cargar que app.js: se reintenta
    // un par de segundos, en vez de perder esta llamada para siempre.
    setTimeout(() => applyMelodyOptions((_retries || 0) + 1), 100);
  }
}

// Descarga y prepara las notas de una melodía subida (para que el timer pueda tocarla).
// Se hace bajo demanda: al cargar la app y cada vez que cambia la lista, no en cada timer.
async function loadMelodyTone(m) {
  if (!m || melodyTonesLoaded.has(m.id) || typeof setMelodyTone !== 'function') return;
  try {
    const { data: blob, error } = await sb.storage.from(MEL_BUCKET).download(m.file);
    if (error || !blob) throw error || new Error('sin archivo');
    const parsed = RCMidi.parse(await blob.arrayBuffer());
    const notes = RCMidi.toTone(parsed, m.tracks || [], m.start || 0, m.end_s || 0).notes;
    if (!notes.length) throw new Error('sin notas');
    setMelodyTone(m.id, notes);
    melodyTonesLoaded.add(m.id);
  } catch (e) {
    console.warn(`Melodía "${m.name}" no disponible en este dispositivo (se usará el tono clásico si se elige):`, e && e.message || e);
  }
}

async function loadAllMelodyTones() {
  await Promise.all(melodies.map(loadMelodyTone));
}

function renderMelodyAdmin() {
  const box = document.getElementById('adminTabMelody');
  if (!box) return;
  const e = midiEdit;
  const BUILTIN = [{ id: '1', name: 'Tono clásico' }, { id: 'jingle', name: 'Villancico (Jingle Bells)' }, { id: 'diesirae', name: 'Dies Irae' }];
  const rows = BUILTIN.concat(melodies).map(m => {
    const isDefault = m.id === melodyDefaultId;
    const isCustom = melodies.some(x => x.id === m.id);
    return `
      <div class="mel-row${isDefault ? ' default' : ''}">
        <button class="mel-star" onclick="melodySetDefault('${jsStr(m.id)}')" aria-label="Predeterminada" title="Predeterminada">
          <span class="material-symbols-outlined">${isDefault ? 'star' : 'star_outline'}</span>
        </button>
        <span class="mel-name">${escapeHtml(m.name)}</span>
        <button class="mel-icon-btn" onclick="melodyPlaySaved('${jsStr(m.id)}', this)" aria-label="Escuchar"><span class="material-symbols-outlined">play_arrow</span></button>
        ${isCustom ? `<button class="mel-icon-btn danger" onclick="melodyDelete('${jsStr(m.id)}')" aria-label="Borrar"><span class="material-symbols-outlined">delete</span></button>` : ''}
      </div>`;
  }).join('');

  const editHtml = e ? `
      <div class="section-title" style="margin-top:14px;"><span class="material-symbols-outlined">audio_file</span> ${escapeHtml(e.name)}</div>
      <div class="form-input ce-input" id="melNameInput" contenteditable="true" data-placeholder="Nombre de la melodía (ej. Mi canción)"></div>
      <div class="midi-summary" id="midiSummary"></div>
      <div class="midi-actions">
        <button class="btn-pill" id="midiPlayBtn" onclick="midiPlayPreview(this)"><span class="material-symbols-outlined" style="font-size:16px;">play_arrow</span> Escuchar</button>
        <button class="btn-pill filled" id="midiSaveBtn" onclick="midiSave()"><span class="material-symbols-outlined" style="font-size:16px;">save</span> Añadir a la lista</button>
      </div>` : '';

  box.innerHTML = `
    <div class="section-title"><span class="material-symbols-outlined">music_note</span> Melodías del timer y la alarma</div>
    <div class="card">
      <div class="midi-none" style="margin-bottom:12px;">Elige con la ⭐ cuál suena por defecto. Al crear un timer o una alarma se puede elegir otra distinta, en el propio panel.</div>
      <div class="mel-list">${rows}</div>
      <div style="margin-top:14px;">
        <label class="btn-pill filled midi-pick" for="midiFile"><span class="material-symbols-outlined" style="font-size:16px;">upload_file</span> Añadir melodía (archivo MIDI)</label>
        <input type="file" id="midiFile" accept=".mid,.midi,audio/midi,audio/x-midi" onchange="midiPickFile(this)" style="display:none;">
      </div>
      ${editHtml}
      <div class="midi-note">El archivo debe estar ya recortado (máximo ${RCMidi.MAX_LOOP_S} s): usa la herramienta aparte <b>recortar-midi.html</b>.<br><br>
      Se guarda en un almacén <b>privado</b> (solo lo ve quien haya iniciado sesión). Usa únicamente música que tengas derecho a usar. Suena con un sintetizador sencillo, sin instrumentos reales ni batería.</div>
    </div>`;
  if (e) midiUpdateSummary();
}

function midiCurrentTone() {
  return midiEdit ? RCMidi.toTone(midiEdit.parsed, [...midiEdit.sel], midiEdit.start, midiEdit.end) : { notes: [], dropped: 0 };
}

function midiUpdateSummary() {
  const e = midiEdit; if (!e) return;
  const el = document.getElementById('midiSummary'), sv = document.getElementById('midiSaveBtn'), pl = document.getElementById('midiPlayBtn');
  const tone = midiCurrentTone();
  let warn = '';
  if (!tone.notes.length) warn = 'Este archivo no tiene notas que puedan sonar.';
  else if (tone.dropped > 0) warn = `Se quitan ${tone.dropped} notas para que suene limpio (demasiadas a la vez). Recórtalo con menos pistas en la herramienta de recorte.`;
  if (el) el.innerHTML = `${fmtSec(e.end - e.start)} de melodía · ${tone.notes.length} notas${warn ? `<div class="midi-warn">${warn}</div>` : ''}`;
  const bad = !tone.notes.length;
  if (sv) sv.disabled = bad; if (pl) pl.disabled = bad;
}
const fmtSec = x => (Math.round(x * 10) / 10).toLocaleString('es-ES', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' s';

async function midiPickFile(input) {
  const f = input.files && input.files[0];
  if (!f) return;
  midiStopPreview();
  try {
    if (f.size > 2 * 1024 * 1024) throw new Error('El archivo es demasiado grande para ser un MIDI');
    const buffer = await f.arrayBuffer();
    const parsed = RCMidi.parse(buffer);
    const playable = parsed.tracks.filter(t => !t.drums);
    if (!playable.length) throw new Error('El MIDI solo tiene percusión: no hay notas que puedan sonar');
    const dur = Math.max.apply(null, playable.map(t => Math.max.apply(null, t.notes.map(n => n.t + n.d))));
    if (dur > RCMidi.MAX_LOOP_S + 0.05) throw new Error(`Este MIDI dura ${Math.round(dur)} s y el máximo son ${RCMidi.MAX_LOOP_S} s. Recórtalo antes con la herramienta de recorte.`);
    midiEdit = { name: f.name, buffer, parsed, sel: new Set(playable.map(t => t.index)), start: 0, end: dur + 0.05 };
    renderMelodyAdmin();
    setTimeout(() => { const el = document.getElementById('melNameInput'); if (el) el.innerText = f.name.replace(/\.(mid|midi)$/i, '').replace(/[-_]+/g, ' ').trim(); }, 0);
  } catch (err) {
    showToast(err && err.message ? err.message : 'No se pudo leer el archivo');
  } finally { input.value = ''; }
}

function midiStopPreview() {
  if (typeof timerStopPreview === 'function') timerStopPreview();
  document.querySelectorAll('[data-mel-playing]').forEach(b => {
    b.removeAttribute('data-mel-playing');
    b.innerHTML = `<span class="material-symbols-outlined" style="font-size:16px;">play_arrow</span>${b.id === 'midiPlayBtn' ? ' Escuchar' : ''}`;
  });
}

function midiPlayNotes(notes, btn) {
  if (btn && btn.hasAttribute('data-mel-playing')) { midiStopPreview(); return; }
  if (!notes || !notes.length || typeof timerPlayNotes !== 'function') return;
  midiStopPreview();
  const secs = timerPlayNotes(notes);
  if (btn) { btn.setAttribute('data-mel-playing', '1'); btn.innerHTML = `<span class="material-symbols-outlined" style="font-size:16px;">stop</span>${btn.id === 'midiPlayBtn' ? ' Parar' : ''}`; }
  setTimeout(() => { if (btn && btn.hasAttribute('data-mel-playing')) midiStopPreview(); }, (secs + 0.4) * 1000);
}
function midiPlayPreview(btn) { midiPlayNotes(midiCurrentTone().notes, btn); }
function melodyPlaySaved(id, btn) {
  if (btn && btn.hasAttribute('data-mel-playing')) { midiStopPreview(); return; }
  const BUILTIN_TONES = { 1: true, jingle: true, diesirae: true }; // ya están cargadas siempre en el timer
  if ((BUILTIN_TONES[id] || melodyTonesLoaded.has(id)) && typeof timerPreviewSaved === 'function') {
    midiStopPreview();
    timerPreviewSaved(id, btn);
    return;
  }
  showToast('Aún no se ha cargado en este dispositivo. Prueba otra vez en unos segundos.');
}

async function midiSave() {
  const e = midiEdit; if (!e) return;
  const tone = midiCurrentTone();
  if (!tone.notes.length) { showToast('En ese trozo no hay notas'); return; }
  const nameEl = document.getElementById('melNameInput');
  const name = (nameEl ? nameEl.innerText : '').trim().slice(0, 60) || 'Melodía sin nombre';
  midiStopPreview();
  const btn = document.getElementById('midiSaveBtn');
  const ok = await runWithLoading(btn, 'Guardando…', async () => {
    const file = `m${Date.now()}${Math.floor(Math.random() * 1000)}.mid`;
    const up = await sb.storage.from(MEL_BUCKET).upload(file, new Blob([e.buffer], { type: 'audio/midi' }));
    if (up.error) throw up.error;
    const row = { id: newIdStr(), name, file, tracks: [...e.sel].sort((a, b) => a - b), start: 0, end_s: Math.round(e.end * 10) / 10 + 0.1, sort_order: melodies.length };
    const r = await sb.from('timer_melodies').insert(row);
    if (r.error) throw r.error;
    melodies.push(row);
    if (typeof setMelodyTone === 'function') setMelodyTone(row.id, tone.notes);
    melodyTonesLoaded.add(row.id);
    return true;
  }).catch(err => {
    console.error('Error guardando la melodía:', err);
    if (!handleAuthError(err)) showToast(/bucket|not found/i.test(String(err && err.message)) ? 'Falta crear el almacén "timer-sounds" en Supabase' : 'No se pudo guardar la melodía');
    return false;
  });
  if (!ok) return;
  midiEdit = null;
  applyMelodyOptions();
  showToast('Melodía añadida ✓');
  renderMelodyAdmin();
}

async function melodySetDefault(id) {
  const prev = melodyDefaultId;
  melodyDefaultId = id; // se ve al momento
  applyMelodyOptions(); renderMelodyAdmin();
  try {
    const r = await sb.from('app_settings').upsert({ key: 'default_melody', value: id });
    if (r.error) throw r.error;
  } catch (e) {
    melodyDefaultId = prev; applyMelodyOptions(); renderMelodyAdmin();
    if (!handleAuthError(e)) showToast('No se pudo guardar la melodía predeterminada');
  }
}

async function melodyDelete(id) {
  const m = melodies.find(x => x.id === id);
  if (!m) return;
  const ok = await showConfirm({
    title: 'Borrar melodía', message: `Se borrará "${m.name}" y su archivo. Los timers que ya la tengan elegida sonarán con el tono clásico.`,
    confirmText: 'Borrar', danger: true, icon: 'delete',
    onConfirm: async () => {
      const r = await sb.from('timer_melodies').delete().eq('id', id);
      if (r.error) throw r.error;
      try { await sb.storage.from(MEL_BUCKET).remove([m.file]); } catch (e) {}
    },
  });
  if (!ok) return;
  melodies = melodies.filter(x => x.id !== id);
  melodyTonesLoaded.delete(id);
  if (typeof setMelodyTone === 'function') setMelodyTone(id, null);
  if (melodyDefaultId === id) { melodyDefaultId = '1'; try { await sb.from('app_settings').upsert({ key: 'default_melody', value: '1' }); } catch (e) {} }
  applyMelodyOptions();
  showToast('Melodía borrada');
  renderMelodyAdmin();
}

// ─── Panel de administración: pestañas ─────────
const ADMIN_TABS = [
  { key: 'comments', label: 'Comentarios',   icon: 'forum' },
  { key: 'events',   label: 'Avisos',        icon: 'stadium' },
  { key: 'tags',     label: 'Etiquetas',     icon: 'label' },
  { key: 'sound',    label: 'Sonido',        icon: 'music_note' },   // emisoras de radio + melodías del timer
  { key: 'maint',    label: 'Sistema',       icon: 'build' },        // copia de seguridad, fotos, changelog, actualizar dispositivos
];
const ADMIN_PANEL_IDS = { comments: 'adminTabComments', events: 'adminTabEvents', tags: 'adminTabTags', sound: 'adminTabSound', maint: 'adminTabMaint' };

function setAdminTab(tab) {
  if (tab !== 'sound') { radioPreviewStop(); midiStopPreview(); }
  adminTab = tab;
  renderAdmin();
  window.scrollTo(0, 0);
}

function renderAdminTabs() {
  const el = document.getElementById('adminTabs');
  if (!el) return;
  const counts = {
    comments: comments.filter(c => !c.resolved).length,
    events:   importantDates.filter(d => d.status === 'pendiente').length,
    maint:    recipes.filter(recipeNeedsPhotoOptimize).length + (isBackupDue() ? 1 : 0),
  };
  el.innerHTML = ADMIN_TABS.map(t => `
    <button class="admin-tab${adminTab === t.key ? ' active' : ''}" role="tab" aria-selected="${adminTab === t.key}" onclick="setAdminTab('${jsStr(t.key)}')">
      <span class="material-symbols-outlined">${t.icon}</span>${t.label}${counts[t.key] ? `<span class="admin-tab-badge">${counts[t.key]}</span>` : ''}
    </button>`).join('');
  const act = el.querySelector('.admin-tab.active');
  if (act && act.scrollIntoView && el.dataset.last !== adminTab) { act.scrollIntoView({ block: 'nearest', inline: 'center' }); el.dataset.last = adminTab; }
}

function renderAdmin() {
  if (!ADMIN_PANEL_IDS[adminTab]) adminTab = 'comments';
  Object.entries(ADMIN_PANEL_IDS).forEach(([k, id]) => {
    const p = document.getElementById(id);
    if (p) p.style.display = (k === adminTab) ? '' : 'none';
  });
  const pending  = comments.filter(c => !c.resolved);
  const resolved = comments.filter(c =>  c.resolved);

  document.getElementById('adminStats').innerHTML = `
    <div class="stat-card"><span class="material-symbols-outlined">menu_book</span><div class="stat-card-num">${recipes.filter(r => !(r.tags || []).includes(TAG_FUERA_CARTA)).length}</div><div class="stat-card-lbl">Platos en carta${recipes.some(r => (r.tags || []).includes(TAG_FUERA_CARTA)) ? ` <span style="opacity:.75;">· ${recipes.filter(r => (r.tags || []).includes(TAG_FUERA_CARTA)).length} fuera</span>` : ''}</div></div>
    <div class="stat-card"><span class="material-symbols-outlined">blender</span><div class="stat-card-num">${productions.length}</div><div class="stat-card-lbl">Producciones</div></div>
    <div class="stat-card"><span class="material-symbols-outlined">mark_chat_unread</span><div class="stat-card-num">${isAdmin ? pending.length : '—'}</div><div class="stat-card-lbl">Pendientes</div></div>`;

  document.getElementById('forceReloadAllBtn').style.display = isAdmin ? '' : 'none';

  if (!isAdmin) {
    document.getElementById('adminTabs').innerHTML = '';
    Object.values(ADMIN_PANEL_IDS).forEach(id => { const p = document.getElementById(id); if (p) p.style.display = 'none'; });
    document.getElementById('adminTabComments').style.display = '';
    document.getElementById('pendingTitle').innerHTML = '';
    document.getElementById('commentsList').innerHTML = `
      <div class="card" style="text-align:center; padding:32px; color:var(--text2);">
        <span class="material-symbols-outlined" style="font-size:48px; color:var(--outline); display:block; margin-bottom:12px;">lock</span>
        <p style="font-weight:700;">Acceso restringido</p>
        <p style="font-size:13px; margin-top:4px;">Inicia sesión como admin para ver el panel.</p>
        <button class="btn-pill filled" style="margin-top:16px;" onclick="toggleAdmin()">Iniciar sesión</button>
      </div>`;
    document.getElementById('resolvedSection').innerHTML = '';
    return;
  }

  renderAdminTabs();
  if (adminTab === 'events') { renderImportantDatesAdmin(); return; }
  if (adminTab === 'tags')   { renderTagsAdmin(); return; }
  if (adminTab === 'sound')  { renderRadioAdmin(); renderMelodyAdmin(); return; }
  if (adminTab === 'maint')  { renderCartaAdmin(); renderBackupAdmin(); renderHistoryAdmin(); renderSesionAdmin(); renderPhotoAdmin(); renderChangelogAdmin(); return; }

  document.getElementById('pendingTitle').innerHTML =
    `<span class="material-symbols-outlined">inbox</span> Comentarios pendientes
     ${pending.length > 0 ? '<span class="badge">' + pending.length + '</span>' : ''}`;

  document.getElementById('commentsList').innerHTML = pending.length === 0
    ? `<div class="card" style="text-align:center; padding:24px; color:var(--text2);">
        <span class="material-symbols-outlined" style="font-size:40px; color:var(--primary); display:block; margin-bottom:8px;">check_circle</span>
        Sin comentarios pendientes
       </div>`
    : pending.map(c => `
        <div class="comment-card">
          <div style="flex:1;">
            <div class="comment-recipe">${escapeHtml(c.section_name)}</div>
            <div class="comment-text">${escapeHtml(c.text)}</div>
            <div class="comment-date">${escapeHtml(c.date)}</div>
          </div>
          <div style="display:flex; gap:6px; flex-shrink:0;">
            <button class="btn-pill" onclick="resolveComment('${jsStr(c.id)}', this)">
              <span class="material-symbols-outlined" style="font-size:15px;">check</span> Resolver
            </button>
            <button class="btn-icon" onclick="deleteComment('${jsStr(c.id)}')" aria-label="Eliminar comentario">
              <span class="material-symbols-outlined" style="font-size:18px; color:var(--danger);">delete</span>
            </button>
          </div>
        </div>`).join('');

  document.getElementById('resolvedSection').innerHTML = resolved.length === 0 ? '' : `
    <div class="section-title" style="margin-top:8px;"><span class="material-symbols-outlined">task_alt</span> Resueltos</div>
    ${resolved.map(c => `
      <div class="comment-card" style="opacity:0.7;">
        <div style="flex:1;"><div class="comment-recipe">${escapeHtml(c.section_name)} ✓</div><div class="comment-text" style="font-size:13px;">${escapeHtml(c.text)}</div></div>
        <button class="btn-icon" onclick="deleteComment('${jsStr(c.id)}')" aria-label="Eliminar comentario">
          <span class="material-symbols-outlined" style="font-size:18px; color:var(--danger);">delete</span>
        </button>
      </div>`).join('')}`;

}

// Sube o baja una etiqueta (dir = -1 sube, 1 baja). Se renumeran todas (1..n) y solo se
// guardan las que cambian de posición; si falla, se deshace.
let _movingTag = false;
async function moveTag(id, dir) {
  if (_movingTag) return;
  const i = tags.findIndex(t => t.id === id), j = i + dir;
  if (i < 0 || j < 0 || j >= tags.length) return;
  _movingTag = true;
  const before = tags;
  const next = tags.slice();
  [next[i], next[j]] = [next[j], next[i]];
  const renum = next.map((t, k) => ({ ...t, sort_order: k + 1 }));
  const changed = renum.filter((t, k) => t.sort_order !== before.find(b => b.id === t.id)?.sort_order);
  tags = renum;
  renderTagsAdmin();
  try {
    const { error } = await sb.from('tags').upsert(changed.map(t => ({ id: t.id, name: t.name, sort_order: t.sort_order })));
    if (error) throw error;
  } catch (e) {
    tags = before;
    renderTagsAdmin();
    if (!handleAuthError(e)) showToast('No se ha podido guardar el orden');
  } finally { _movingTag = false; }
}

function renderTagsAdmin() {
  const box = document.getElementById('adminTabTags');
  if (!box) return;
  const tagHtml = tags.map((t, i) => `
    <div class="ficha-row">
      <div class="ficha-name">${escapeHtml(t.name)}</div>
      <div style="display:flex; gap:6px;">
        <button class="btn-icon" onclick="moveTag('${jsStr(t.id)}', -1)" aria-label="Subir ${escapeAttr(t.name)}" title="Subir" ${i === 0 ? 'disabled style="opacity:0.3;"' : ''}>
          <span class="material-symbols-outlined" style="font-size:20px;">arrow_upward</span>
        </button>
        <button class="btn-icon" onclick="moveTag('${jsStr(t.id)}', 1)" aria-label="Bajar ${escapeAttr(t.name)}" title="Bajar" ${i === tags.length - 1 ? 'disabled style="opacity:0.3;"' : ''}>
          <span class="material-symbols-outlined" style="font-size:20px;">arrow_downward</span>
        </button>
        <button class="btn-icon" onclick="renameTag('${jsStr(t.id)}')" aria-label="Renombrar ${escapeAttr(t.name)}">
          <span class="material-symbols-outlined" style="font-size:18px; color:var(--primary);">edit</span>
        </button>
        <button class="btn-icon" onclick="deleteTag('${jsStr(t.id)}')" aria-label="Eliminar ${escapeAttr(t.name)}">
          <span class="material-symbols-outlined" style="font-size:18px; color:var(--danger);">delete</span>
        </button>
      </div>
    </div>`).join('');

  box.innerHTML = `
    <div class="section-title">
      <span class="material-symbols-outlined">label</span> Etiquetas
    </div>
    <div class="note" style="font-size:12.5px; color:var(--text2); margin:-6px 0 10px;">
      Las usan tanto los platos como las producciones; cada uno puede llevar varias a la vez. Se añaden o se quitan desde su propio editor. Con las flechas ordenas cómo salen en los filtros y en los editores.
    </div>
    <div class="card">
      ${tagHtml}
      <div style="margin-top:12px; display:flex; gap:8px;">
        <div class="form-input ce-input" id="newTagInput" contenteditable="true" data-placeholder="Nueva etiqueta..." style="flex:1;"></div>
        <button class="btn-pill filled" id="addTagBtn" onclick="addTag()" aria-label="Añadir etiqueta">
          <span class="material-symbols-outlined" style="font-size:16px;">add</span>
        </button>
      </div>
    </div>`;
}

// ─── Fotos de platos (Admin): optimizar las ya subidas ─────────
// Las fotos subidas antes de v62 van a tamaño completo (varios MB). Este
// botón las reduce una vez, crea su miniatura y borra la original pesada.
function recipeNeedsPhotoOptimize(r) {
  if (!r.photo) return false;
  if (!/_opt\.jpg(\?|#|$)/.test(r.photo)) return true;   // aún es la original
  return recipeThumbCol && !r.photo_thumb;                 // reducida pero sin miniatura
}

function renderPhotoAdmin() {
  const box = document.getElementById('adminTabPhotos');
  if (!box) return;
  const pending = recipes.filter(recipeNeedsPhotoOptimize).length;
  const withPhoto = recipes.filter(r => r.photo).length;
  box.innerHTML = `
    <div class="section-title">
      <span class="material-symbols-outlined">photo_library</span> Fotos de platos
    </div>
    <div class="card">
      <div style="font-size:13px; color:var(--text2); margin-bottom:10px;">
        ${pending > 0
          ? `${pending} de ${withPhoto} foto(s) sin optimizar. Se reducen para que la lista cargue más rápido y gaste menos datos.`
          : `Todas las fotos (${withPhoto}) están optimizadas ✓`}
        ${recipeThumbCol ? '' : '<br><span style="color:var(--danger);">Falta la columna <b>photo_thumb</b> en Supabase: sin ella no se crean miniaturas.</span>'}
      </div>
      <button class="btn-pill filled" id="optimizePhotosBtn" onclick="optimizeRecipePhotos()" ${pending > 0 ? '' : 'disabled'}>
        <span class="material-symbols-outlined" style="font-size:16px;">auto_fix_high</span> Optimizar fotos${pending > 0 ? ` (${pending})` : ''}
      </button>
    </div>
`;
}

// ─── Changelog de la app (Admin → Sistema) ─────────
// Lee CHANGELOG.md del propio sitio y lo enseña por versiones plegables
// (la más reciente abierta). Se descarga solo al pulsar el botón.
let _changelogHtml = null, _changelogOpen = false;
function changelogInline(t) {
  return escapeHtml(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/`([^`]+)`/g, '<code>$1</code>');
}
function changelogToHtml(md) {
  const out = []; let open = false, list = 0, first = true;
  const closeList = () => { while (list > 0) { out.push('</ul>'); list--; } };
  for (const raw of md.split('\n')) {
    const line = raw.replace(/\s+$/, '');
    let m;
    if ((m = line.match(/^## (.+)/))) {
      closeList(); if (open) out.push('</div></details>');
      out.push(`<details class="cl-ver"${first ? ' open' : ''}><summary>${changelogInline(m[1])}</summary><div class="cl-body">`);
      open = true; first = false;
    } else if (!open) { continue; }
    else if ((m = line.match(/^### (.+)/))) { closeList(); out.push(`<div class="cl-sub">${changelogInline(m[1])}</div>`); }
    else if ((m = line.match(/^(\s*)- (.+)/))) {
      const lvl = m[1].length >= 2 ? 2 : 1;
      while (list < lvl) { out.push('<ul>'); list++; }
      while (list > lvl) { out.push('</ul>'); list--; }
      out.push(`<li>${changelogInline(m[2])}</li>`);
    } else if (line === '---' || line === '') { if (line === '---') closeList(); }
    else { closeList(); out.push(`<p>${changelogInline(line)}</p>`); }
  }
  closeList(); if (open) out.push('</div></details>');
  return out.join('');
}
async function toggleChangelog() {
  _changelogOpen = !_changelogOpen;
  if (_changelogOpen && _changelogHtml === null) {
    const box = document.getElementById('changelogBody'); if (box) box.innerHTML = '<div style="color:var(--text2); font-size:13px;">Cargando…</div>';
    try {
      const r = await fetch('CHANGELOG.md?v=' + encodeURIComponent(APP_VERSION), { cache: 'no-cache' });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      _changelogHtml = changelogToHtml(await r.text());
    } catch (e) {
      _changelogOpen = false;
      showToast('No se ha podido cargar el changelog (¿sin conexión?)');
    }
  }
  renderChangelogAdmin();
}
function renderChangelogAdmin() {
  const box = document.getElementById('changelogSection');
  if (!box) return;
  box.innerHTML = `
    <div class="section-title"><span class="material-symbols-outlined">history</span> Changelog de la app</div>
    <div class="card">
      <div style="font-size:13px; color:var(--text2); margin-bottom:10px;">Versión instalada: <b>${escapeHtml(APP_VERSION)}</b>. Lista de todos los cambios, de más reciente a más antigua.</div>
      <button class="btn-pill" onclick="toggleChangelog()">
        <span class="material-symbols-outlined" style="font-size:16px;">${_changelogOpen ? 'expand_less' : 'expand_more'}</span> ${_changelogOpen ? 'Ocultar changelog' : 'Ver changelog'}
      </button>
      <div id="changelogBody" class="cl-wrap" style="${_changelogOpen && _changelogHtml ? '' : 'display:none;'}">${_changelogOpen && _changelogHtml ? _changelogHtml : ''}</div>
    </div>`;
}

// ─── Copia de seguridad de las recetas (Admin → Sistema) ─────────
// Es el recetario en PDF (ver más abajo). El aviso semanal de los lunes a las
// 08:30 lleva aquí. La copia cuenta como hecha cuando se guarda o se comparte
// el archivo (no solo al generarlo).
function renderBackupAdmin() {
  const box = document.getElementById('backupSection');
  if (!box) return;
  const when = lastBackupAt ? new Date(lastBackupAt) : null;
  const whenTxt = when && !isNaN(when)
    ? when.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' }) + ' a las ' + when.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })
    : 'todavía no se ha hecho ninguna';
  box.innerHTML = `
    <div class="section-title">
      <span class="material-symbols-outlined">shield</span> Copia de seguridad de las recetas
    </div>
    <div class="card${isBackupDue() ? ' backup-due' : ''}">
      <div style="font-size:13px; color:var(--text2); margin-bottom:10px;">
        Un archivo con todos los datos de la app, las fotos de los platos y las melodías. Con él se puede recuperar todo si algo se borra. Guárdalo fuera de este dispositivo (Drive, por ejemplo).
      </div>
      <div style="font-size:13px; margin-bottom:12px;">
        <b>Última copia:</b> ${escapeHtml(whenTxt)}
        ${isBackupDue() ? '<div style="color:var(--danger); font-weight:700; margin-top:4px;">⚠ Pendiente esta semana</div>' : '<div style="color:var(--primary); font-weight:700; margin-top:4px;">✓ Al día esta semana</div>'}
      </div>
      <button class="btn-pill filled" id="fullBackupBtn" onclick="exportFullBackup()" ${_fullBackupBusy ? 'disabled' : ''}>
        <span class="material-symbols-outlined" style="font-size:16px;">download</span> Guardar copia completa
      </button>
      <div id="fullBackupStatus" style="font-size:12.5px; color:var(--text2); margin-top:8px;">${escapeHtml(_fullBackupMsg)}</div>
      <div style="font-size:13px; color:var(--text2); margin:16px 0 10px; padding-top:12px; border-top:1px solid var(--outline);">
        <b>Recetario en PDF</b> con los platos (${recipes.length}) y producciones (${productions.length}), para leer o imprimir. No sirve para recuperar los datos.
      </div>
      <div style="display:flex; flex-wrap:wrap; gap:8px; align-items:center;">
        <button class="btn-pill" id="exportPdfBtn" onclick="exportRecetarioPDF()">
          <span class="material-symbols-outlined" style="font-size:16px;">picture_as_pdf</span> Generar recetario
        </button>
        <button class="btn-pill" id="exportPdfSaveBtn" onclick="saveRecetarioPDF()" style="${_recetarioPdf ? '' : 'display:none;'}">
          <span class="material-symbols-outlined" style="font-size:16px;">download</span> Guardar / compartir
        </button>
      </div>
      <div id="exportPdfStatus" style="font-size:12.5px; color:var(--text2); margin-top:8px;">${_recetarioPdf ? '✓ Listo. Pulsa "Guardar / compartir".' : ''}</div>
    </div>`;
  if (_exportingPdf) { const b = document.getElementById('exportPdfBtn'); if (b) b.disabled = true; }
}

// ─── Recetario completo en PDF (Admin → Sistema → Copia de seguridad) ─────────
// Un plato o producción por página (con su foto reducida al vuelo), portada,
// índice con número de página y numeración "Página X de Y". Al terminar se
// pulsa "Guardar / compartir": compartir un archivo exige un toque reciente
// y la generación puede tardar, por eso va en un segundo botón.
let _recetarioPdf = null; // { blob, name }
let _exportingPdf = false;

async function photoToDataUrl(url) {
  try {
    const res = await fetch(url, { mode: 'cors' });
    if (!res.ok) return null;
    const img = await decodeImage(await res.blob());
    const jpg = await imageToJpeg(img, 1000, 0.72);
    if (img.close) img.close();
    const dataUrl = await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(jpg); });
    const probe = await decodeImage(jpg);
    const out = { dataUrl, w: probe.width, h: probe.height };
    if (probe.close) probe.close();
    return out;
  } catch (e) { return null; } // foto de otra web sin permiso, sin conexión…: se omite
}

async function exportRecetarioPDF() {
  if (_exportingPdf) return;
  if (!(await ensureJsPDF())) { showToast('No se pudo cargar el generador de PDF (¿sin conexión?)'); return; }
  const btn = document.getElementById('exportPdfBtn');
  const saveBtn = document.getElementById('exportPdfSaveBtn');
  const setStatus = t => { const el = document.getElementById('exportPdfStatus'); if (el) el.textContent = t; };
  const byName = (a, b) => (a.name || '').localeCompare(b.name || '', 'es', { sensitivity: 'base', numeric: true });
  const items = [
    ...recipes.slice().sort(byName).map(r => ({ kind: 'recipe', it: r })),
    ...productions.slice().sort(byName).map(p => ({ kind: 'production', it: p })),
  ];
  if (!items.length) { showToast('No hay platos ni producciones que exportar'); return; }

  _exportingPdf = true;
  _recetarioPdf = null;
  if (saveBtn) saveBtn.style.display = 'none';
  if (btn) btn.disabled = true;
  try {
    const { jsPDF } = window.jspdf;
    const doc = pdfSafeDoc(new jsPDF({ unit: 'mm', format: 'a4' }));
    const W = 210, H = 297, M = 16, CW = W - 2 * M;
    const TEAL = [0, 106, 106], GREY = [95, 105, 105], TEXT = [25, 30, 30];
    let y = M;
    const newPage = () => { doc.addPage(); y = M; };
    const need = h => { if (y + h > H - M - 8) newPage(); };
    const para = (text, size, style, color, gap) => {
      doc.setFont('helvetica', style || 'normal'); doc.setFontSize(size); doc.setTextColor(...(color || TEXT));
      const lines = doc.splitTextToSize(String(text), CW);
      const lh = size * 0.42;
      lines.forEach(l => { need(lh); doc.text(l, M, y); y += lh; });
      y += gap || 0;
    };
    const heading = t => {
      need(12); y += 3;
      doc.setFont('helvetica', 'bold'); doc.setFontSize(11); doc.setTextColor(...TEAL);
      doc.text(t.toUpperCase(), M, y); y += 2;
      doc.setDrawColor(...TEAL); doc.setLineWidth(0.3); doc.line(M, y, M + CW, y); y += 5;
    };
    const allergenNames = ids => (ids || []).map(id => (ALLERGENS.find(a => a.id === id) || {}).label).filter(Boolean);

    // Portada
    const fecha = new Date().toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' });
    doc.setFont('helvetica', 'bold'); doc.setFontSize(30); doc.setTextColor(...TEAL);
    doc.text('Recetario', W / 2, 110, { align: 'center' });
    doc.setFontSize(18); doc.setTextColor(...TEXT);
    doc.text('RubenceChef · Hotel Kitchen Pro', W / 2, 124, { align: 'center' });
    doc.setFont('helvetica', 'normal'); doc.setFontSize(12); doc.setTextColor(...GREY);
    doc.text(`${recipes.length} platos · ${productions.length} producciones`, W / 2, 138, { align: 'center' });
    doc.text(`Generado el ${fecha}`, W / 2, 146, { align: 'center' });

    // Páginas reservadas para el índice (se rellenan al final, cuando ya se
    // sabe en qué página empieza cada receta)
    const tocPages = Math.max(1, Math.ceil((items.length + 6) / 38));
    for (let i = 0; i < tocPages; i++) doc.addPage();
    const tocFirst = 2;

    const toc = []; // { title, kind, page }
    let done = 0;
    for (const { kind, it } of items) {
      done++;
      setStatus(`Generando ${done} de ${items.length}…`);
      if (btn) btn.innerHTML = `<span class="material-symbols-outlined spin" style="font-size:16px;">progress_activity</span> ${done}/${items.length}`;
      newPage();
      toc.push({ title: it.name || '(sin nombre)', kind, page: doc.getNumberOfPages() });

      // Cabecera: platos y producciones muestran sus etiquetas (pueden ser varias)
      const itTagNames = (it.tags || []).map(id => tags.find(t => t.id === id)?.name).filter(Boolean);
      const headerSuffix = itTagNames.join(' · ');
      doc.setFont('helvetica', 'bold'); doc.setFontSize(9); doc.setTextColor(...TEAL);
      doc.text(`${kind === 'recipe' ? 'PLATO' : 'PRODUCCIÓN'}${headerSuffix ? ' · ' + String(headerSuffix).toUpperCase() : ''}`, M, y); y += 7;
      para(it.name || '(sin nombre)', 20, 'bold', TEXT, 2);
      if (kind !== 'recipe' && it.description) para(it.description, 10.5, 'normal', GREY, 3);

      // Foto
      if (it.photo) {
        const ph = await photoToDataUrl(it.photo);
        if (ph) {
          const maxW = CW, maxH = 95;
          const sc = Math.min(maxW / ph.w, maxH / ph.h);
          const w = ph.w * sc, h = ph.h * sc;
          need(h + 4);
          doc.addImage(ph.dataUrl, 'JPEG', M + (CW - w) / 2, y, w, h, undefined, 'FAST');
          y += h + 5;
        }
      }

      // Datos
      const meta = [];
      // v209: sin «Raciones» (era un dato antiguo, 4 en todos los platos)
      if (kind === 'recipe' && fmtPrice(it.price)) meta.push('Precio: ' + fmtPrice(it.price)); // v210
      const itAllergens = kind === 'recipe'
        ? recipeAllergens(it)
        : it.allergens;
      const al = allergenNames(itAllergens);
      if (meta.length) para(meta.join('   '), 10.5, 'normal', TEXT, 1);
      para(`Alérgenos: ${al.length ? al.join(', ') : 'ninguno indicado'}`, 10.5, al.length ? 'bold' : 'normal', al.length ? [150, 30, 20] : GREY, 2);

      // Ingredientes (nombre a la izquierda, cantidad a la derecha)
      if (kind !== 'recipe' && (it.ingredients || []).length) {
        heading('Ingredientes');
        doc.setFontSize(10.5);
        it.ingredients.forEach(ing => {
          const qty = `${formatAmount(ing.amount)} ${ing.unit || ''}`.trim();
          doc.setFont('helvetica', 'normal'); doc.setTextColor(...TEXT);
          const lines = doc.splitTextToSize(String(ing.name || ''), CW - 35);
          need(lines.length * 4.6 + 1);
          lines.forEach((l, i) => { doc.text(l, M, y + i * 4.6); });
          doc.setFont('helvetica', 'bold');
          doc.text(qty, M + CW, y, { align: 'right' });
          y += lines.length * 4.6 + 1.4;
        });
      }

      // Producciones vinculadas (platos)
      if (kind === 'recipe') {
        const prods = recipeProductions.filter(rp => rp.recipe_id === it.id)
          .sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0))
          .map(rp => productions.find(p => p.id === rp.production_id)).filter(Boolean);
        if (prods.length) { heading('Producciones'); prods.forEach(p => para('• ' + p.name, 10.5, 'normal', TEXT, 0.6)); }
      }

      // Elaboración
      if (kind !== 'recipe' && (it.steps || []).length) {
        heading('Elaboración');
        it.steps.forEach((st, i) => {
          doc.setFont('helvetica', 'normal'); doc.setFontSize(10.5); doc.setTextColor(...TEXT);
          const lines = doc.splitTextToSize(String(st), CW - 8);
          need(lines.length * 4.6 + 2);
          doc.setFont('helvetica', 'bold'); doc.setTextColor(...TEAL); doc.text(`${i + 1}.`, M, y);
          doc.setFont('helvetica', 'normal'); doc.setTextColor(...TEXT);
          lines.forEach((l, j) => doc.text(l, M + 8, y + j * 4.6));
          y += lines.length * 4.6 + 2;
        });
      }

      if (kind === 'recipe' && (it.extra_text || '').trim()) { heading('Y lleva'); para(llevaDisplay(it), 10.5, 'normal', TEXT, 1); }
      // Emplatado
      if (kind === 'recipe' && it.plating) { heading('Descripción'); para(it.plating, 10.5, 'normal', TEXT, 1); }

      await new Promise(r => setTimeout(r, 0)); // deja respirar a la pantalla
    }

    // Índice, en las páginas reservadas tras la portada
    setStatus('Preparando el índice…');
    let tp = tocFirst;
    doc.setPage(tp); y = M;
    doc.setFont('helvetica', 'bold'); doc.setFontSize(18); doc.setTextColor(...TEAL);
    doc.text('Índice', M, y + 4); y += 14;
    const tocLine = (label, page, bold) => {
      if (y > H - M - 12 && tp < tocFirst + tocPages - 1) { tp++; doc.setPage(tp); y = M + 4; }
      doc.setFont('helvetica', bold ? 'bold' : 'normal'); doc.setFontSize(bold ? 12 : 10.5); doc.setTextColor(...(bold ? TEAL : TEXT));
      doc.text(doc.splitTextToSize(label, CW - 20)[0], M, y);
      if (page) doc.text(String(page), M + CW, y, { align: 'right' });
      y += bold ? 8 : 5.6;
    };
    tocLine('Platos', null, true);
    toc.filter(t => t.kind === 'recipe').forEach(t => tocLine(t.title, t.page));
    y += 3;
    tocLine('Producciones', null, true);
    toc.filter(t => t.kind === 'production').forEach(t => tocLine(t.title, t.page));

    // Numeración
    const total = doc.getNumberOfPages();
    for (let p = 2; p <= total; p++) {
      doc.setPage(p);
      doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5); doc.setTextColor(...GREY);
      doc.text(`RubenceChef · Recetario`, M, H - 8);
      doc.text(`Página ${p} de ${total}`, W - M, H - 8, { align: 'right' });
    }

    const name = `Recetario RubenceChef ${todayKey()}.pdf`;
    _recetarioPdf = { blob: doc.output('blob'), name };
    const sizeMb = (_recetarioPdf.blob.size / 1048576).toFixed(1).replace('.', ',');
    setStatus(`✓ Listo: ${total} páginas, ${sizeMb} MB. Pulsa "Guardar / compartir" para completar la copia.`);
    const sb2 = document.getElementById('exportPdfSaveBtn');
    if (sb2) sb2.style.display = '';
    showToast('Recetario generado ✓');
  } catch (e) {
    console.error('Error generando el recetario:', e);
    setStatus('No se pudo generar el PDF. Inténtalo de nuevo.');
    showToast('Error al generar el PDF');
  } finally {
    _exportingPdf = false;
    const b = document.getElementById('exportPdfBtn');
    if (b) { b.disabled = false; b.innerHTML = `<span class="material-symbols-outlined" style="font-size:16px;">picture_as_pdf</span> Generar recetario`; }
  }
}

async function saveRecetarioPDF() {
  if (!_recetarioPdf) return;
  const { blob, name } = _recetarioPdf;
  const file = new File([blob], name, { type: 'application/pdf' });
  const download = () => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  };
  try {
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], title: 'Recetario RubenceChef' });
    } else { download(); showToast('PDF descargado'); }
  } catch (err) {
    if (err && err.name === 'AbortError') return;
    download(); showToast('PDF descargado');
  }
}

// ═══════════════════════════════════════
//   v234 — COPIA COMPLETA (Admin → Sistema)
// ═══════════════════════════════════════
// Un .zip con datos.json (todas las tablas), las fotos en uso y las melodías. Si falla la lectura de una tabla
// no se crea nada: una copia a medias es peor que ninguna. Cómo se recupera: SEGURIDAD.md.
const FULL_BACKUP_TABLES = {
  recipes: 'id', productions: 'id', recipe_productions: 'id', comments: 'id', weights: 'id', brines: 'id', order_items: 'key',
  important_dates: 'id', app_settings: 'key', radio_stations: 'id', radio_hidden_builtin: 'id', timer_melodies: 'id', tags: 'id',
};
let _fullBackupBusy = false, _fullBackupMsg = '';
function setFullBackupMsg(t) { _fullBackupMsg = t; const el = document.getElementById('fullBackupStatus'); if (el) el.textContent = t; }
async function fetchWholeTable(table, key) {
  const rows = [], STEP = 1000;
  for (let from = 0; ; from += STEP) {
    const { data, error } = await sb.from(table).select('*').order(key).range(from, from + STEP - 1);
    if (error) throw error;
    rows.push(...(data || []));
    if (!data || data.length < STEP) return rows;
  }
}
const _crcTable = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
function crc32(u8) { let c = 0xFFFFFFFF; for (let i = 0; i < u8.length; i++) c = _crcTable[(c ^ u8[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
// Zip sin comprimir (las fotos ya son JPG). files: [{ name, data: Uint8Array }]
function buildZip(files) {
  const enc = new TextEncoder(), parts = [], central = [], d = new Date();
  const time = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1);
  const date = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
  let offset = 0, centralSize = 0;
  files.forEach(f => {
    const name = enc.encode(f.name), crc = crc32(f.data), size = f.data.length;
    const fields = v => { v(20, 2); v(0x0800, 2); v(0, 2); v(time, 2); v(date, 2); v(crc, 4); v(size, 4); v(size, 4); v(name.length, 2); v(0, 2); };
    const make = (len, fill) => { const b = new DataView(new ArrayBuffer(len)); let o = 0; fill((x, n) => { n === 2 ? b.setUint16(o, x, true) : b.setUint32(o, x, true); o += n; }); return new Uint8Array(b.buffer); };
    const local = make(30, v => { v(0x04034b50, 4); fields(v); });
    const cen = make(46, v => { v(0x02014b50, 4); v(20, 2); fields(v); v(0, 2); v(0, 2); v(0, 2); v(0, 4); v(offset, 4); });
    parts.push(local, name, f.data); central.push(cen, name);
    offset += 30 + name.length + size; centralSize += 46 + name.length;
  });
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true);
  end.setUint32(12, centralSize, true); end.setUint32(16, offset, true);
  return new Blob([...parts, ...central, new Uint8Array(end.buffer)], { type: 'application/zip' });
}
async function exportFullBackup() {
  if (_fullBackupBusy || !isAdmin) return;
  _fullBackupBusy = true;
  const btn = document.getElementById('fullBackupBtn'); if (btn) btn.disabled = true;
  try {
    setFullBackupMsg('Leyendo los datos…');
    const { data: { session } } = await sb.auth.getSession();
    if (!session || !session.user || session.user.email !== ADMIN_EMAIL) throw { code: '42501' }; // con otra sesión faltarían datos sin avisar
    const tables = {};
    for (const [t, key] of Object.entries(FULL_BACKUP_TABLES)) tables[t] = await fetchWholeTable(t, key);
    if (!tables.recipes.length || !tables.productions.length) throw new Error('La base de datos ha devuelto las recetas vacías');
    const files = [{ name: 'datos.json', data: new TextEncoder().encode(JSON.stringify({ app: 'RubenceChef', version: APP_VERSION, fecha: new Date().toISOString(), tablas: tables }, null, 1)) }];
    const photos = [...new Set(tables.recipes.flatMap(r => [r.photo, r.photo_thumb]).map(photoPathFromUrl).filter(Boolean))];
    const items = photos.map(p => ({ bucket: PHOTO_BUCKET, path: p, dir: 'fotos/' })).concat(tables.timer_melodies.filter(m => m.file).map(m => ({ bucket: MEL_BUCKET, path: m.file, dir: 'melodias/' })));
    const missing = [];
    for (let i = 0; i < items.length; i++) {
      setFullBackupMsg(`Descargando fotos y melodías: ${i + 1} de ${items.length}…`);
      const it = items[i];
      let blob = null;
      for (let tries = 0; tries < 2 && !blob; tries++) { try { const r = await sb.storage.from(it.bucket).download(it.path); if (!r.error) blob = r.data; } catch (e) {} }
      if (blob) files.push({ name: it.dir + it.path, data: new Uint8Array(await blob.arrayBuffer()) });
      else missing.push(it.path);
    }
    const url = URL.createObjectURL(buildZip(files));
    const a = document.createElement('a');
    a.href = url; a.download = 'RubenceChef-copia-' + todayKey() + '.zip';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    if (missing.length) { setFullBackupMsg(`Copia guardada en Descargas, pero faltan ${missing.length} archivos. Repítela con mejor conexión.`); return; }
    setFullBackupMsg(`✓ Copia completa en Descargas: ${tables.recipes.length} platos, ${tables.productions.length} producciones y ${items.length} archivos.`);
    markBackupDone();
  } catch (e) {
    console.error('Error en la copia completa:', e);
    setFullBackupMsg('No se ha podido hacer la copia. No se ha guardado nada.');
    if (!handleAuthError(e)) showToast('Error al hacer la copia');
  } finally {
    _fullBackupBusy = false;
    const b = document.getElementById('fullBackupBtn'); if (b) b.disabled = false;
  }
}

// ─── Historial de cambios (Admin → Sistema) ─────────
// Lo escribe la base de datos sola (tabla change_log); desde la app solo se puede leer.
let _historyRows = null;
const HISTORY_TABLES = { recipes: 'Plato', productions: 'Producción', recipe_productions: 'Producción de un plato', tags: 'Etiqueta', weights: 'Peso', brines: 'Salmuera' };
function historyItemHtml(h) {
  const row = h.after || h.before || {};
  const nameOf = (list, id) => (list.find(x => x.id === id) || {}).name || '';
  const name = h.table_name === 'recipe_productions'
    ? [nameOf(recipes, row.recipe_id), nameOf(productions, row.production_id)].filter(Boolean).join(' → ')
    : (row.name || row.product || '');
  const verb = { INSERT: 'Creado', UPDATE: 'Cambiado', DELETE: 'Borrado' }[h.op] || h.op;
  const fields = h.op === 'UPDATE' && h.before && h.after
    ? [...new Set(Object.keys(h.after).filter(k => !_same(h.before[k], h.after[k])).map(k => FIELD_LABELS[k] || k))].join(', ') : '';
  const who = { admin: 'Administrador', cocina: 'Cocina', sistema: 'Base de datos' }[h.actor] || h.actor;
  const when = new Date(h.at).toLocaleString('es-ES', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  return `<div style="padding:8px 0; border-bottom:1px solid var(--outline); font-size:13px;">
    <b>${escapeHtml(HISTORY_TABLES[h.table_name] || h.table_name)}: ${escapeHtml(name)}</b>
    <div style="color:var(--text2);">${escapeHtml(verb)}${fields ? ' (' + escapeHtml(fields) + ')' : ''} · ${escapeHtml(who)} · ${escapeHtml(when)}</div></div>`;
}
function renderHistoryAdmin() {
  const box = document.getElementById('historySection');
  if (!box) return;
  box.innerHTML = `
    <div class="section-title"><span class="material-symbols-outlined">history</span> Historial de cambios</div>
    <div class="card">
      <div style="font-size:13px; color:var(--text2); margin-bottom:10px;">Qué se ha creado, cambiado o borrado en platos, producciones, etiquetas, pesos y salmueras. Se guarda 12 meses.</div>
      <button class="btn-pill ghost" onclick="loadHistory(this)"><span class="material-symbols-outlined" style="font-size:16px;">history</span> Ver los últimos cambios</button>
      ${_historyRows ? `<div style="margin-top:10px;">${_historyRows.map(historyItemHtml).join('') || '<p style="font-size:13px;">Todavía no hay cambios.</p>'}</div>` : ''}
    </div>`;
}
async function loadHistory(btn) {
  if (btn) btn.disabled = true;
  const { data, error } = await sb.from('change_log').select('*').order('id', { ascending: false }).limit(50);
  if (error) { if (btn) btn.disabled = false; if (!handleAuthError(error)) showToast('No se pudo cargar el historial'); return; }
  _historyRows = data || [];
  renderHistoryAdmin();
}

let _optimizingPhotos = false;
async function optimizeRecipePhotos() {
  if (_optimizingPhotos) return;
  const todo = recipes.filter(recipeNeedsPhotoOptimize);
  if (!todo.length) return;
  const ok = await showConfirm({
    title:       'Optimizar fotos',
    message:     `Se reducirán ${todo.length} foto(s). Tarda unos segundos por foto: no cierres la app mientras tanto.`,
    confirmText: 'Optimizar',
    icon:        'auto_fix_high',
  });
  if (!ok) return;
  _optimizingPhotos = true;
  let done = 0, failed = 0;
  const setBtn = txt => { const b = document.getElementById('optimizePhotosBtn'); if (b) { b.disabled = true; b.innerHTML = `<span class="material-symbols-outlined spin" style="font-size:16px;">progress_activity</span> ${txt}`; } };
  for (const r of todo) {
    setBtn(`Optimizando ${done + failed + 1}/${todo.length}…`);
    try {
      const res = await fetch(r.photo, { mode: 'cors', cache: 'no-store' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const blob = await res.blob();
      recipeEditorUploads = [];
      const { photo, thumb } = await uploadRecipeImages(blob, 'foto.jpg');
      const newUploads = recipeEditorUploads; recipeEditorUploads = [];
      if (!/_opt\.jpg$/.test(photo)) { cleanupRecipePhotos(newUploads); throw new Error('No se pudo reducir'); }
      const patch = { photo };
      if (recipeThumbCol) patch.photo_thumb = thumb;
      const oldPaths = [photoPathFromUrl(r.photo), photoPathFromUrl(r.photo_thumb)];
      const { data, error } = await sb.from('recipes').update(patch).eq('id', r.id).select();
      if (error || !data || !data.length) {
        cleanupRecipePhotos(newUploads);
        throw error || new Error('No se ha guardado: revisa tu sesión de admin');
      }
      Object.assign(r, patch);
      cleanupRecipePhotos(oldPaths); // borra la original pesada
      done++;
    } catch (e) {
      console.warn('No se pudo optimizar la foto de', r.name, e);
      failed++;
      if (handleAuthError(e)) break;
    }
  }
  _optimizingPhotos = false;
  showToast(`${done} foto(s) optimizada(s)` + (failed ? ` · ${failed} no se pudieron (p. ej. fotos de otras webs)` : ' ✓'));
  if (currentPage === 'admin') renderAdmin();
}

// ─── Emisoras de radio (Admin) ─────────
let radioEditingId = null; // id de la emisora que se está editando, o null si es un alta nueva

function radioAdminStationType(url) {
  return /\.m3u8(\?|$)/i.test(url || '') ? 'hls' : 'audio';
}

function renderRadioAdmin() {
  const box = document.getElementById('adminTabRadio');
  if (!box) return;
  const builtin = (window.RADIO_BUILTIN || []).filter(s => !hiddenBuiltinStations.includes(s.id));
  const builtinRowsHtml = builtin.length === 0
    ? `<div style="padding:10px 2px; color:var(--text2); font-size:13px;">No quedan emisoras de serie.</div>`
    : builtin.map(s => `
      <div class="ficha-row">
        <div class="ficha-name" style="min-width:0;">
          <div style="font-weight:800;">${escapeHtml(s.name)}</div>
          <div style="font-size:11.5px; color:var(--text2);">${s.flag || ''} ${escapeHtml(s.desc || '')}</div>
        </div>
        <button class="btn-icon" onclick="radioAdminDeleteBuiltin('${jsStr(s.id)}')" aria-label="Eliminar ${escapeAttr(s.name)}">
          <span class="material-symbols-outlined" style="font-size:18px; color:var(--danger);">delete</span>
        </button>
      </div>`).join('');

  const rowsHtml = customStations.length === 0
    ? `<div style="padding:10px 2px; color:var(--text2); font-size:13px;">Aún no has añadido ninguna emisora.</div>`
    : customStations.map(s => `
      <div class="ficha-row">
        <div class="ficha-name" style="min-width:0;">
          <div style="font-weight:800;">${escapeHtml(s.name)}</div>
          ${(s.style || s.comment) ? `<div style="font-size:12px; color:var(--text2);">${escapeHtml([s.style, s.comment].filter(Boolean).join(' · '))}</div>` : ''}
          <div style="font-size:11px; color:var(--outline); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${escapeHtml(s.url)}</div>
        </div>
        <div style="display:flex; gap:6px; flex-shrink:0;">
          <button class="btn-icon" onclick="radioAdminEdit('${jsStr(s.id)}')" aria-label="Editar ${escapeAttr(s.name)}">
            <span class="material-symbols-outlined" style="font-size:18px; color:var(--primary);">edit</span>
          </button>
          <button class="btn-icon" onclick="radioAdminDelete('${jsStr(s.id)}')" aria-label="Eliminar ${escapeAttr(s.name)}">
            <span class="material-symbols-outlined" style="font-size:18px; color:var(--danger);">delete</span>
          </button>
        </div>
      </div>`).join('');

  const editing = radioEditingId != null;
  box.innerHTML = `
    <div class="section-title">
      <span class="material-symbols-outlined">radio</span> Emisoras de radio
    </div>
    <div class="card">
      <div style="font-size:11.5px; font-weight:800; color:var(--text2); text-transform:uppercase; letter-spacing:0.5px; margin-bottom:8px;">De serie</div>
      ${builtinRowsHtml}
      <div style="height:1px; background:var(--outline-light); margin:14px 0;"></div>
      <div style="font-size:11.5px; font-weight:800; color:var(--text2); text-transform:uppercase; letter-spacing:0.5px; margin-bottom:8px;">Añadidas por ti</div>
      ${rowsHtml}
      <div style="margin-top:12px; display:flex; flex-direction:column; gap:8px;">
        <div class="form-input ce-input" id="radioNameInput" contenteditable="true" data-placeholder="Nombre de la emisora..."></div>
        <div class="form-input ce-input" id="radioUrlInput" contenteditable="true" data-placeholder="Enlace directo (.mp3, .aac o .m3u8)..."></div>
        <div style="display:flex; align-items:center; gap:10px;">
          <button class="btn-pill" id="radioPreviewBtn" onclick="radioAdminPreview()" type="button">
            <span class="material-symbols-outlined" style="font-size:16px;">play_circle</span> Probar
          </button>
          <span id="radioPreviewStatus" class="radio-preview-status"></span>
        </div>
        <div class="form-input ce-input" id="radioStyleInput" contenteditable="true" data-placeholder="Estilo (ej. Rock, Jazz, Pop español)..."></div>
        <div class="form-input ce-input" id="radioCommentInput" contenteditable="true" data-placeholder="Comentario breve (opcional)..."></div>
        ${radioStyleCols ? '' : `<div style="font-size:12px; color:var(--danger);">Para guardar el estilo y el comentario falta crear sus columnas en Supabase (tabla radio_stations: <b>style</b> y <b>comment</b>).</div>`}
        <div style="display:flex; gap:8px;">
          <button class="btn-pill filled" id="radioSaveBtn" style="flex:1;" onclick="radioAdminSave()">
            <span class="material-symbols-outlined" style="font-size:16px;">${editing ? 'check' : 'add'}</span> ${editing ? 'Guardar cambios' : 'Añadir emisora'}
          </button>
          ${editing ? `<button class="btn-pill" onclick="radioAdminCancelEdit()">Cancelar</button>` : ''}
        </div>
      </div>
    </div>`;

  if (editing) {
    const st = customStations.find(s => s.id === radioEditingId);
    if (st) {
      document.getElementById('radioNameInput').innerText    = st.name;
      document.getElementById('radioUrlInput').innerText     = st.url;
      document.getElementById('radioStyleInput').innerText   = st.style || '';
      document.getElementById('radioCommentInput').innerText = st.comment || '';
    }
  }
}

function radioAdminEdit(id) {
  radioPreviewStop();
  radioEditingId = id;
  renderAdmin();
}

function radioAdminCancelEdit() {
  radioPreviewStop();
  radioEditingId = null;
  renderAdmin();
}

// ─── Probar una emisora antes de guardarla (usa su propio <audio>, no
// interfiere con la radio real si estuviera sonando) ───
let radioPreviewStatus = 'idle'; // 'idle' | 'loading' | 'ok' | 'error'
let radioPreviewHls = null;
let radioPreviewTimer = null;

function radioPreviewStop() {
  const a = document.getElementById('radioPreviewAudio');
  if (a) { try { a.pause(); } catch (e) {} a.removeAttribute('src'); try { a.load(); } catch (e) {} }
  if (radioPreviewHls) { try { radioPreviewHls.destroy(); } catch (e) {} radioPreviewHls = null; }
  if (radioPreviewTimer) { clearTimeout(radioPreviewTimer); radioPreviewTimer = null; }
  radioPreviewStatus = 'idle';
  renderRadioPreviewStatus();
}

function renderRadioPreviewStatus() {
  const el = document.getElementById('radioPreviewStatus');
  const btn = document.getElementById('radioPreviewBtn');
  if (!el || !btn) return;
  const MAP = {
    idle:    { text: '', cls: '' },
    loading: { text: 'Probando…', cls: '' },
    ok:      { text: '✓ Suena aquí', cls: 'ok' },
    error:   { text: '✕ No se pudo reproducir aquí', cls: 'error' },
  };
  const st = MAP[radioPreviewStatus] || MAP.idle;
  el.textContent = st.text;
  el.className = 'radio-preview-status' + (st.cls ? ' ' + st.cls : '');
  const testing = radioPreviewStatus === 'loading' || radioPreviewStatus === 'ok';
  btn.innerHTML = testing
    ? `<span class="material-symbols-outlined" style="font-size:16px;">stop_circle</span> Parar prueba`
    : `<span class="material-symbols-outlined" style="font-size:16px;">play_circle</span> Probar`;
}

function radioAdminPreview() {
  if (radioPreviewStatus === 'loading' || radioPreviewStatus === 'ok') { radioPreviewStop(); return; }

  let url = (document.getElementById('radioUrlInput')?.innerText || '').trim();
  if (!url) { showToast('Pon un enlace primero'); return; }
  if (!/^https?:\/\//i.test(url)) { showToast('El enlace debe empezar por http:// o https://'); return; }
  if (/^http:\/\//i.test(url)) url = 'https://' + url.slice(7); // se prueba tal cual se guardaría
  if (/\.(pls|m3u)(\?|$)/i.test(url)) { showToast('Ese enlace es una lista (.pls/.m3u), no un flujo directo'); return; }

  radioPreviewStatus = 'loading';
  renderRadioPreviewStatus();

  const a = document.getElementById('radioPreviewAudio');
  a.onerror = () => { radioPreviewStatus = 'error'; renderRadioPreviewStatus(); };
  a.onplaying = () => {
    radioPreviewStatus = 'ok'; renderRadioPreviewStatus();
    if (radioPreviewTimer) { clearTimeout(radioPreviewTimer); radioPreviewTimer = null; }
  };

  // Si en 12 s no ha empezado a sonar ni ha dado error, se da por fallida
  radioPreviewTimer = setTimeout(() => {
    if (radioPreviewStatus === 'loading') { radioPreviewStatus = 'error'; renderRadioPreviewStatus(); }
  }, 12000);

  const type = radioAdminStationType(url);
  if (type === 'hls' && !a.canPlayType('application/vnd.apple.mpegurl')) {
    if (typeof Hls !== 'undefined' && Hls.isSupported()) {
      radioPreviewHls = new Hls();
      radioPreviewHls.on(Hls.Events.ERROR, (evt, data) => { if (data && data.fatal) { radioPreviewStatus = 'error'; renderRadioPreviewStatus(); } });
      radioPreviewHls.loadSource(url);
      radioPreviewHls.attachMedia(a);
      a.play().catch(() => {});
    } else {
      radioPreviewStatus = 'error'; renderRadioPreviewStatus();
    }
  } else {
    a.src = url;
    a.play().catch(() => { radioPreviewStatus = 'error'; renderRadioPreviewStatus(); });
  }
}

async function radioAdminSave() {
  const nameEl = document.getElementById('radioNameInput');
  const urlEl  = document.getElementById('radioUrlInput');
  const name = (nameEl?.innerText || '').trim();
  let url    = (urlEl?.innerText  || '').trim();
  if (!name || !url) { showToast('Pon un nombre y un enlace'); return; }
  if (!/^https?:\/\//i.test(url)) { showToast('El enlace debe empezar por http:// o https://'); return; }
  // La app va por https: un enlace http:// no sonaría nunca (el navegador lo bloquea).
  // Se prueba la versión https del mismo servidor, que casi todas las emisoras tienen.
  let upgraded = false;
  if (/^http:\/\//i.test(url)) { url = 'https://' + url.slice(7); upgraded = true; }
  // .pls / .m3u son listas que apuntan al stream, no el stream en sí: no se pueden reproducir directamente
  if (/\.(pls|m3u)(\?|$)/i.test(url)) { showToast('Ese enlace es una lista (.pls/.m3u): abre el archivo y copia el enlace de dentro'); return; }

  const type = radioAdminStationType(url);
  const btn = document.getElementById('radioSaveBtn');
  // Estilo y comentario (se ven debajo del nombre, como en las emisoras de serie)
  const style   = (document.getElementById('radioStyleInput')?.innerText   || '').trim().replace(/\s+/g, ' ').slice(0, 40);
  const comment = (document.getElementById('radioCommentInput')?.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 80);
  const extra = radioStyleCols ? { style: style || null, comment: comment || null } : {};

  radioPreviewStop();
  if (radioEditingId) {
    const ok = await runWithLoading(btn, '', async () => {
      const { data, error } = await sb.from('radio_stations').update({ name, url, type, ...extra }).eq('id', radioEditingId).select();
      if (error || !data || data.length === 0) {
        const effectiveError = error || new Error('No se ha guardado nada: revisa tu sesión de admin (row-level security).');
        if (!handleAuthError(effectiveError)) showToast('Error al guardar');
        throw effectiveError;
      }
      return true;
    }).catch(() => false);
    if (!ok) return;
    customStations = customStations.map(s => s.id === radioEditingId ? { ...s, name, url, type, ...extra } : s);
    radioEditingId = null;
    showToast('Emisora actualizada ✓' + (upgraded ? ' · enlace cambiado a https://' : ''));
  } else {
    const newStation = { id: Date.now().toString(), name, url, type, ...extra, sort_order: customStations.length + 1 };
    const ok = await runWithLoading(btn, '', async () => {
      const { error } = await sb.from('radio_stations').insert(newStation);
      if (error) {
        if (!handleAuthError(error)) showToast('Error al añadir (¿existe la tabla radio_stations?)');
        throw error;
      }
      return true;
    }).catch(() => false);
    if (!ok) return;
    customStations.push(newStation);
    showToast('Emisora añadida ✓' + (upgraded ? ' · enlace cambiado a https://' : ''));
  }
  renderAdmin();
  if (typeof renderRadio === 'function') renderRadio();
}

async function radioAdminDeleteBuiltin(id) {
  const st = (window.RADIO_BUILTIN || []).find(s => s.id === id);
  if (!st) return;
  const ok = await showConfirm({
    title:       'Eliminar emisora',
    message:     `¿Seguro que quieres eliminar "${st.name}"? Es una emisora de serie; se puede volver a añadir a mano desde aquí si cambias de opinión.`,
    confirmText: 'Eliminar',
    danger:      true,
    icon:        'delete',
    onConfirm:   async () => {
      const { error } = await sb.from('radio_hidden_builtin').insert({ id });
      if (error) throw error;
      hiddenBuiltinStations.push(id);
    },
  });
  if (!ok) return;
  showToast('Emisora eliminada');
  renderAdmin();
  if (typeof renderRadio === 'function') renderRadio();
}

async function radioAdminDelete(id) {
  const st = customStations.find(s => s.id === id);
  if (!st) return;
  const ok = await showConfirm({
    title:       'Eliminar emisora',
    message:     `¿Seguro que quieres eliminar "${st.name}"?`,
    confirmText: 'Eliminar',
    danger:      true,
    icon:        'delete',
    onConfirm:   async () => {
      const { data, error } = await sb.from('radio_stations').delete().eq('id', id).select();
      if (error) throw error;
      if (!data || data.length === 0) throw new Error('No se ha borrado nada: revisa tu sesión de admin (row-level security).');
      customStations = customStations.filter(s => s.id !== id);
      if (radioEditingId === id) radioEditingId = null;
    },
  });
  if (!ok) return;
  showToast('Emisora eliminada');
  renderAdmin();
  if (typeof renderRadio === 'function') renderRadio();
}

async function resolveComment(id, btn) {
  await runWithLoading(btn, '', async () => {
    const { data, error } = await sb.from('comments').update({ resolved: true }).eq('id', id).select();
    if (error || !data || data.length === 0) {
      const effectiveError = error || new Error('No se ha guardado nada: revisa tu sesión de admin (row-level security).');
      if (!handleAuthError(effectiveError)) showToast('Error al resolver');
      throw effectiveError;
    }
    comments = comments.map(c => c.id === id ? { ...c, resolved: true } : c);
  }).catch(() => {});
  updateBadges(); renderAdmin();
}

async function deleteComment(id) {
  const ok = await showConfirm({
    title:       'Eliminar comentario',
    message:     '¿Seguro que quieres eliminar este comentario? No se puede deshacer.',
    confirmText: 'Eliminar',
    danger:      true,
    icon:        'delete',
    onConfirm:   async () => {
      const { data, error } = await sb.from('comments').delete().eq('id', id).select();
      if (error) throw error;
      if (!data || data.length === 0) throw new Error('No se ha borrado nada: revisa tu sesión de admin (row-level security).');
      comments = comments.filter(c => c.id !== id);
    },
  });
  if (!ok) return;
  showToast('Comentario eliminado');
  updateBadges(); renderAdmin();
}

// ─── Etiquetas (Admin) ─────────
async function addTag() {
  const input = document.getElementById('newTagInput');
  const name = (input?.innerText || '').trim().replace(/\s+/g, ' ');
  if (!name) return;
  if (tags.some(t => normalizeText(t.name) === normalizeText(name))) { showToast(`Ya existe la etiqueta "${name}"`); return; }
  const newTag = { id: Date.now().toString(), name, sort_order: tags.reduce((m, t) => Math.max(m, t.sort_order || 0), 0) + 1 };
  const btn = document.getElementById('addTagBtn');
  const ok = await runWithLoading(btn, '', async () => {
    const { error } = await sb.from('tags').insert(newTag);
    if (error) { if (!handleAuthError(error)) showToast('Error al añadir'); return false; }
    return true;
  });
  if (!ok) return;
  tags.push(newTag);
  showToast('Etiqueta añadida ✓');
  renderAdmin();
}

async function renameTag(id) {
  const tag = tags.find(t => t.id === id);
  if (!tag) return;
  const currentName = tag.name;
  const newName = await showPrompt({
    title:       'Renombrar etiqueta',
    label:       'Nuevo nombre',
    value:       currentName,
    placeholder: 'Nombre de la etiqueta',
    confirmText: 'Guardar',
    onConfirm:   async (name) => {
      if (name === currentName) return;
      const { data, error } = await sb.from('tags').update({ name }).eq('id', id).select();
      if (error) throw error;
      if (!data || data.length === 0) throw new Error('No se ha guardado nada: revisa tu sesión de admin (row-level security).');
      // Los platos y las producciones guardan el ID de la etiqueta, no el nombre,
      // así que renombrarla aquí ya vale para todos los sitios donde se use.
      tags = tags.map(t => t.id === id ? { ...t, name } : t);
    },
  });
  if (!newName || newName === currentName) return;
  showToast('Etiqueta renombrada ✓');
  renderAdmin();
}

async function deleteTag(id) {
  const tag = tags.find(t => t.id === id);
  if (!tag) return;
  if (id === TAG_NO_EMB) { showToast('«No apto embarazo» es automática y no se puede borrar'); return; }
  if (id === TAG_CERDO) { showToast('«Lleva cerdo» es automática y no se puede borrar'); return; }
  const usedByRecipes     = recipes.filter(r => (r.tags || []).includes(id));
  const usedByProductions = productions.filter(p => (p.tags || []).includes(id));
  const n = usedByRecipes.length + usedByProductions.length;
  const ok = await showConfirm({
    title:       'Eliminar etiqueta',
    message:     `¿Seguro que quieres eliminar la etiqueta "${tag.name}"?` + (n ? ` La llevan puesta ${n} elemento${n === 1 ? '' : 's'}, y se les quitará.` : ''),
    confirmText: 'Eliminar',
    danger:      true,
    icon:        'delete',
    onConfirm:   async () => {
      const { data, error } = await sb.from('tags').delete().eq('id', id).select();
      if (error) throw error;
      if (!data || data.length === 0) throw new Error('No se ha borrado nada: revisa tu sesión de admin (row-level security).');
      // Quitarla también de cada plato/producción que la llevara puesta.
      for (const r of usedByRecipes) {
        const newTags = r.tags.filter(t => t !== id);
        const { error: rErr } = await sb.from('recipes').update({ tags: newTags }).eq('id', r.id);
        if (rErr) throw rErr;
        r.tags = newTags;
      }
      for (const p of usedByProductions) {
        const newTags = p.tags.filter(t => t !== id);
        const { error: pErr } = await sb.from('productions').update({ tags: newTags }).eq('id', p.id);
        if (pErr) throw pErr;
        p.tags = newTags;
      }
      tags = tags.filter(t => t.id !== id);
    },
  });
  if (!ok) return;
  showToast('Etiqueta eliminada');
  renderAdmin();
}

// ═══════════════════════════════════════
//   AVISO DE EVENTOS (partidos/conciertos importantes)
// ═══════════════════════════════════════
// Un icono discreto en la cabecera (visible sin login) avisa de los
// eventos aprobados dentro de los próximos días. Si hay algo que NADIE
// del equipo ha visto todavía, el icono se pone llamativo y parpadea.
// Al tocarlo se abre un modal con el detalle, y se marca como visto para
// TODO el equipo (columna "seen" en Supabase, no localStorage — un toque
// en cualquier dispositivo lo apaga para todos). Borrar un evento desde
// aquí solo está disponible con sesión de admin.

function getUpcomingBannerEvents() {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const limit = new Date(today); limit.setDate(limit.getDate() + eventsWindowDays);
  return dedupeEvents(importantDates
    .filter(d => d.status === 'aprobado')
    .filter(d => {
      const ed = new Date(d.event_date + 'T00:00:00');
      return ed >= today && ed <= limit;
    }))
    .sort((a, b) => a.event_date.localeCompare(b.event_date));
}

function renderEventsButton() {
  const btn   = document.getElementById('eventsBtn');
  const badge = document.getElementById('eventsBadge');
  if (!btn || !badge) return;

  const upcoming = getUpcomingBannerEvents();
  if (upcoming.length === 0) { btn.style.display = 'none'; return; }

  // v208: el número avisa de algo, no es el total: los nuevos (sin ver) o, si no hay, los de hoy.
  // El total de próximos eventos se ve dentro de la ventana.
  const nNew = upcoming.filter(d => !d.seen).length;
  const nToday = upcoming.filter(d => d.event_date === todayKey()).length;
  btn.style.display = '';
  btn.classList.toggle('alert', nNew > 0);
  const n = nNew || nToday;
  badge.style.display = n ? '' : 'none';
  badge.textContent = n;
  btn.title = nNew ? `${nNew} evento${nNew === 1 ? '' : 's'} nuevo${nNew === 1 ? '' : 's'}` : nToday ? `${nToday} evento${nToday === 1 ? '' : 's'} hoy` : `${upcoming.length} próximos eventos`;
}

function eventBannerFmtDate(iso) {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const d = new Date(iso + 'T00:00:00');
  const diffDays = Math.round((d - today) / 86400000);
  const dayLabel = d.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'short' });
  if (diffDays === 0) return `Hoy, ${dayLabel}`;
  if (diffDays === 1) return `Mañana, ${dayLabel}`;
  return dayLabel;
}

function renderEventsModalBody() {
  const body = document.getElementById('eventsModalBody');
  if (!body) return;
  const upcoming = getUpcomingBannerEvents();
  if (!upcoming.length) {
    body.innerHTML = `<div class="empty-state" style="padding:24px 0;"><span class="material-symbols-outlined">event_available</span>No hay días con más trabajo previstos</div>`;
    return;
  }

  body.innerHTML = upcoming.map(d => `
    <div class="event-banner-row ${d.high_risk ? 'high-risk' : ''}">
      <span class="event-banner-icon">${EVENT_ICONS[d.category] || '📅'}</span>
      <div class="event-banner-info">
        <div class="event-banner-name">${escapeHtml(eventBannerFmtDate(d.event_date))}${d.event_time ? ' · ' + escapeHtml(String(d.event_time).slice(0, 5)) : ''} — ${escapeHtml(d.title)}</div>
        ${d.note ? `<div class="event-banner-note">${escapeHtml(d.note)}</div>` : ''}
      </div>
      ${isAdmin ? `
      <button class="btn-icon" onclick="toggleHighRisk('${jsStr(d.id)}')" aria-label="${d.high_risk ? 'Quitar alto riesgo' : 'Marcar alto riesgo'}">
        <span class="material-symbols-outlined" style="font-size:18px; color:${d.high_risk ? 'var(--danger)' : 'var(--outline)'};">warning</span>
      </button>
      <button class="btn-icon" onclick="deleteImportantDate('${jsStr(d.id)}')" aria-label="Eliminar aviso">
        <span class="material-symbols-outlined" style="font-size:18px; color:var(--outline);">delete</span>
      </button>` : ''}
    </div>`).join('');
}

async function openEventsModal() {
  const upcoming = getUpcomingBannerEvents();
  renderEventsModalBody();
  openModalNav('eventsModal');

  const unseenIds = upcoming.filter(d => !d.seen).map(d => d.id);
  if (unseenIds.length > 0) {
    // Actualización optimista: el icono deja de parpadear al instante,
    // aunque el guardado en Supabase (compartido para todo el equipo)
    // tarde un pelín más en confirmarse.
    importantDates = importantDates.map(d => unseenIds.includes(d.id) ? { ...d, seen: true } : d);
    renderEventsButton();
    try {
      // El personal no puede editar la tabla: lo marca una función de la base de datos.
      // Si esa función aún no existe (no se ha ejecutado el SQL de seguridad), se usa el método anterior.
      let { error } = await sb.rpc('mark_events_seen', { ids: unseenIds.map(String) });
      if (error) {
        const r2 = await sb.from('important_dates').update({ seen: true }).in('id', unseenIds).select();
        if (r2.error) console.warn('No se pudo marcar como visto:', r2.error.message);
      }
    } catch (e) { console.warn('No se pudo marcar como visto:', e); }
  }
}

function updateBadges() {
  const n = comments.filter(c => !c.resolved).length;
  const tb = document.getElementById('commentBadgeTop');
  if (n > 0 && isAdmin) { tb.innerHTML = `<span class="badge">${n}</span>`; tb.style.display = ''; }
  else       { tb.style.display = 'none'; }
  if (currentPage === 'admin') renderAdminTabs();
}

// ─── Resumen diario: tiempo de Madrid + eventos de hoy ───
const WEATHER_LABELS = {
  0: ['Despejado', '☀️'], 1: ['Mayormente despejado', '🌤️'], 2: ['Parcialmente nublado', '⛅'], 3: ['Nublado', '☁️'],
  45: ['Niebla', '🌫️'], 48: ['Niebla con escarcha', '🌫️'],
  51: ['Llovizna ligera', '🌦️'], 53: ['Llovizna moderada', '🌦️'], 55: ['Llovizna densa', '🌧️'],
  56: ['Llovizna helada', '🥶'], 57: ['Llovizna helada densa', '🥶'],
  61: ['Lluvia ligera', '🌧️'], 63: ['Lluvia moderada', '🌧️'], 65: ['Lluvia fuerte', '🌧️'],
  66: ['Lluvia helada', '🧊'], 67: ['Lluvia helada fuerte', '🧊'],
  71: ['Nevada ligera', '🌨️'], 73: ['Nevada moderada', '🌨️'], 75: ['Nevada fuerte', '❄️'], 77: ['Granos de nieve', '🌨️'],
  80: ['Chubascos ligeros', '🌦️'], 81: ['Chubascos moderados', '🌧️'], 82: ['Chubascos violentos', '⛈️'],
  85: ['Chubascos de nieve', '🌨️'], 86: ['Chubascos de nieve fuertes', '❄️'],
  95: ['Tormenta', '⛈️'], 96: ['Tormenta con granizo', '⛈️'], 97: ['Tormenta fuerte', '⛈️'], 99: ['Tormenta con granizo fuerte', '⛈️'],
};

// Sin clave, sin registro (Open-Meteo). Se guarda en caché un día entero:
// si se abre varias veces la misma pantalla no hace falta volver a pedirlo.
async function fetchMadridWeather() {
  const cacheKey = 'rubencechef-weather-cache';
  try {
    const cached = JSON.parse(localStorage.getItem(cacheKey) || 'null');
    if (cached && cached.date === todayKey()) return cached.data;
  } catch (e) {}
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${MADRID_LAT}&longitude=${MADRID_LON}`
    + `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max`
    + `&timezone=Europe%2FMadrid&forecast_days=1`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('No se pudo obtener el tiempo (' + res.status + ')');
  const json = await res.json();
  const data = {
    code: json.daily.weather_code[0],
    tMax: Math.round(json.daily.temperature_2m_max[0]),
    tMin: Math.round(json.daily.temperature_2m_min[0]),
    rain: (json.daily.precipitation_probability_max || [])[0],
  };
  try { localStorage.setItem(cacheKey, JSON.stringify({ date: todayKey(), data })); } catch (e) {}
  return data;
}

function getTodaysApprovedEvents() {
  const key = todayKey();
  return dedupeEvents(importantDates
    .filter(d => d.status === 'aprobado' && d.event_date === key))
    .sort((a, b) => (a.event_time || '').localeCompare(b.event_time || ''));
}

function renderDailyBriefBody(weather, weatherError) {
  const body = document.getElementById('dailyBriefBody');
  if (!body) return;

  const dateLabel = new Date().toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });
  const dateCap = dateLabel.charAt(0).toUpperCase() + dateLabel.slice(1);

  let weatherHtml;
  if (weatherError) {
    weatherHtml = `
      <div class="daily-brief-weather">
        <span class="daily-brief-weather-icon">🌡️</span>
        <div class="daily-brief-weather-label">No se ha podido cargar el tiempo</div>
      </div>`;
  } else if (!weather) {
    weatherHtml = `
      <div class="daily-brief-weather">
        <span class="daily-brief-weather-icon skeleton" style="border-radius:8px;">&nbsp;&nbsp;&nbsp;&nbsp;</span>
        <div class="daily-brief-weather-label">Cargando el tiempo…</div>
      </div>`;
  } else {
    const [label, icon] = WEATHER_LABELS[weather.code] || ['', '🌡️'];
    weatherHtml = `
      <div class="daily-brief-weather">
        <span class="daily-brief-weather-icon">${icon}</span>
        <div>
          <div class="daily-brief-weather-temps">${weather.tMin}° / ${weather.tMax}°</div>
          <div class="daily-brief-weather-label">${escapeHtml(label)}${weather.rain != null ? ` · ${weather.rain}% prob. lluvia` : ''}</div>
        </div>
      </div>`;
  }

  const events = getTodaysApprovedEvents();
  const eventsHtml = events.length
    ? events.map(d => `
      <div class="event-banner-row">
        <span class="event-banner-icon">${EVENT_ICONS[d.category] || '📅'}</span>
        <div class="event-banner-info">
          <div class="event-banner-name">${d.event_time ? escapeHtml(String(d.event_time).slice(0, 5)) + ' — ' : ''}${escapeHtml(d.title)}</div>
          ${d.note ? `<div class="event-banner-note">${escapeHtml(d.note)}</div>` : ''}
        </div>
      </div>`).join('')
    : `<div style="font-size:13px; color:var(--text2); padding:4px 0 2px;">Sin eventos previstos para hoy.</div>`;

  body.innerHTML = `
    <div class="daily-brief-date">${escapeHtml(dateCap)}</div>
    ${weatherHtml}
    <div class="daily-brief-section-title">Eventos de hoy</div>
    ${eventsHtml}
  `;
}

async function showDailyBriefModal() {
  renderDailyBriefBody(null, false); // fecha y eventos ya, el tiempo en cuanto llegue
  openModalNav('dailyBriefModal');
  try {
    const weather = await fetchMadridWeather();
    renderDailyBriefBody(weather, false);
  } catch (e) {
    console.warn('No se pudo obtener el tiempo de Madrid:', e?.message || e);
    renderDailyBriefBody(null, true);
  }
}

// Se llama al final de cada carga completa de datos (loadData): tanto en la
// primera vez que se abre la app ese día como después de la recarga de las
// 07:30 en la pantalla fija.
// ═══════════════════════════════════════
//   INSTALAR LA APP (v191)
//   Tras iniciar sesión, si el navegador permite instalarla y aún no lo está,
//   se ofrece una vez. "Ahora no" lo oculta 7 días.
// ═══════════════════════════════════════
let installEvent = null;
const INSTALL_DISMISS_KEY = 'rubencechef-install-dismissed';
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvent = e; updateInstallBtn(); });
window.addEventListener('appinstalled', () => { installEvent = null; hideInstallPrompt(); updateInstallBtn(); });
// Botón de instalar arriba a la derecha: solo si el navegador permite instalar y la app no lo está
function updateInstallBtn() {
  const b = document.getElementById('installBtn');
  if (b) b.style.display = (installEvent && !isStandaloneApp()) ? '' : 'none';
}
function isStandaloneApp() {
  return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;
}
function hideInstallPrompt() { const el = document.getElementById('installPrompt'); if (el) el.remove(); }
function maybeShowInstallPrompt() {
  if (isStandaloneApp()) return;
  try {
    const t = parseInt(localStorage.getItem(INSTALL_DISMISS_KEY) || '0', 10);
    if (t && Date.now() - t < 7 * 24 * 3600 * 1000) return;
  } catch (e) {}
  // El navegador puede tardar unos segundos en avisar de que se puede instalar
  let tries = 0;
  const attempt = () => {
    if (isStandaloneApp() || document.getElementById('installPrompt')) return;
    if (!installEvent) { if (++tries < 8) setTimeout(attempt, 1000); return; }
    const el = document.createElement('div');
    el.id = 'installPrompt'; el.className = 'install-prompt';
    el.innerHTML = `
      <div class="install-title"><span class="material-symbols-outlined">install_mobile</span> Instala RubenceChef en tu dispositivo</div>
      <p>Se abre más rápido, ocupa toda la pantalla y la tienes siempre a un toque desde tu pantalla de inicio, como cualquier otra app.</p>
      <p>También puedes seguir usándola desde el navegador, pero instalada es más cómoda.</p>
      <div class="install-actions">
        <button class="btn-pill ghost" onclick="dismissInstallPrompt()">Ahora no</button>
        <button class="btn-pill" onclick="doInstallApp()">Instalar</button>
      </div>`;
    document.body.appendChild(el);
  };
  setTimeout(attempt, 2000);
}
function dismissInstallPrompt() {
  try { localStorage.setItem(INSTALL_DISMISS_KEY, String(Date.now())); } catch (e) {}
  hideInstallPrompt();
}
async function doInstallApp() {
  const ev = installEvent; hideInstallPrompt();
  if (!ev) return;
  try {
    ev.prompt();
    const choice = await ev.userChoice;
    if (choice && choice.outcome !== 'accepted') dismissInstallPrompt();
  } catch (e) { console.warn('No se pudo mostrar la instalación:', e); }
  installEvent = null;
  updateInstallBtn();
}

function maybeShowDailyBrief() {
  if (!isPastDailyBriefTime() || dailyBriefAlreadyShownToday()) return;
  try { localStorage.setItem('rubencechef-daily-brief-date', todayKey()); } catch (e) {}
  showDailyBriefModal();
}

// ═══════════════════════════════════════
//   UTILIDADES (Pesos · Conversión · Pedidos)
// ═══════════════════════════════════════
function renderFichas() {
  const segPed = document.getElementById('seg-pedidos');
  if (segPed) segPed.style.display = isAdmin ? '' : 'none';
  if (utilTab === 'pedidos' && !isAdmin) utilTab = 'pesos';

  document.getElementById('seg-pesos').classList.toggle('active', utilTab === 'pesos');
  document.getElementById('seg-conv').classList.toggle('active', utilTab === 'conv');
  if (segPed) segPed.classList.toggle('active', utilTab === 'pedidos');

  document.getElementById('utilPesos').style.display   = utilTab === 'pesos'   ? '' : 'none';
  document.getElementById('utilConv').style.display    = utilTab === 'conv'    ? '' : 'none';
  document.getElementById('utilPedidos').style.display = utilTab === 'pedidos' ? '' : 'none';
  document.getElementById('seg-alerg').classList.toggle('active', utilTab === 'alerg');
  document.getElementById('utilAlerg').style.display   = utilTab === 'alerg'   ? '' : 'none';

  if (utilTab === 'pesos')   renderPesos();
  if (utilTab === 'conv')    renderConvTab();
  if (utilTab === 'pedidos') renderPedidos();
  if (utilTab === 'alerg')   renderAlergTab();
  syncGlobalSearchForUtil();
}
function setUtilTab(tab) { utilTab = tab; renderFichas(); }
// En Pedidos hay buscador propio: se oculta el global para no tener dos
function syncGlobalSearchForUtil() {
  const el = document.getElementById('searchSection');
  // v210: en Utilidades el buscador de platos no filtra nada de la pestaña: se oculta en todas
  if (el && currentPage === 'fichas') el.style.display = 'none';
}

// ═══════════════════════════════════════
//   ALÉRGENOS POR PLATO (Utilidades)
//   Lista de platos con sus alérgenos (producciones + marcados a mano).
//   Pantalla SOLO INFORMATIVA (v187): no se edita desde aquí, ni como admin.
// ═══════════════════════════════════════
// Alérgenos efectivos de un plato = producciones + marcados a mano − los quitados a propósito en este plato
function recipeAllergens(r) {
  const fromProd = recipeProductions.filter(rp => rp.recipe_id === r.id)
    .flatMap(rp => (productions.find(p => p.id === rp.production_id) || {}).allergens || []);
  const excl = r.allergens_excluded || [];
  return [...new Set([...fromProd, ...(r.allergens || []), ...(r.extra_allergens || [])])].filter(a => !excl.includes(a));
}
function alergInfo(r) {
  const links = recipeProductions.filter(rp => rp.recipe_id === r.id);
  const fromProd = new Set();
  links.forEach(rp => { const p = productions.find(x => x.id === rp.production_id); if (p) (p.allergens || []).forEach(a => fromProd.add(a)); });
  const manual = [...new Set([...(r.allergens || []), ...(r.extra_allergens || [])])];
  const excl = r.allergens_excluded || [];
  return { fromProd, manual, excl, nLinks: links.length };
}
// ═══════════════════════════════════════
//   v212 — CARTA DE ALÉRGENOS (para imprimir)
// ═══════════════════════════════════════
// Tabla de platos × 14 alérgenos con los datos actuales de la app. Sin los «fuera de carta».
let alergScope = 'all';
function alergScopeOptions() {
  const opts = [{ id: 'all', label: 'Toda la carta' }];
  ['room service', 'menu infantil'].forEach(n => {
    const t = tags.find(x => normalizeText(x.name) === n);
    if (t) opts.push({ id: t.id, label: t.name });
  });
  return opts;
}
function alergCartaItems(scope) {
  return recipes
    .filter(r => !(r.tags || []).includes(TAG_FUERA_CARTA))
    .filter(r => scope === 'all' || (r.tags || []).includes(scope))
    .sort((a, b) => (a.name || '').localeCompare(b.name || '', 'es', { sensitivity: 'base', numeric: true }))
    .map(r => {
      const st = recipeAllergenStatus(r), pork = porkStatus(r);
      if (cartaMejorada) return { name: r.name, al: st.fixed, ev: st.ev, preg: recipePregStatus(r), pork };
      return { name: r.name, al: new Set([...st.fixed, ...st.ev]), ev: new Set(), preg: null, pork: pork ? 'fixed' : '' }; // v230: sencilla, todo en azul
    });
}
function alergScopeLabel(scope) { return (alergScopeOptions().find(o => o.id === scope) || {}).label || 'Toda la carta'; }
function fechaLarga(d = new Date()) { return d.toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' }); }
const ALERG_PDF_NOTE = 'Si tiene alguna alergia o intolerancia alimentaria, consulte al personal antes de pedir.';
// v219: leyenda de colores. Azul = lo lleva; aro naranja = se puede preparar sin él (siempre preguntando a cocina);
// Embarazo: Apto / Sin … (apto quitando eso) / No apto.
const ALERG_PDF_WARN = 'IMPORTANTE: aunque un alérgeno figure como que se puede quitar, pregunte siempre antes al personal de cocina. Al retirar un ingrediente puede quedar contacto cruzado y no se garantiza que el plato quede libre de ese alérgeno.';
const PREG_PDF_NOTE = 'Cerdo: no es un alérgeno; indica los platos con cerdo o derivados. Embarazo: «No apto» = lleva algo que no se recomienda en el embarazo (huevo crudo, queso blando o sin pasteurizar, embutido curado, pescado crudo, ahumado o con mucho mercurio, o alcohol). «Sin …» = apto quitando lo indicado. Carnes y pescados se pueden pedir bien hechos.';
const PORK_PDF_NOTE = 'Cerdo: no es un alérgeno; indica los platos con cerdo o derivados.'; // v230: pie de la carta sencilla
const PREG_PILL = { apto: { css: 'background:#dcfce7;color:#15803d' }, sin: { css: 'background:#fef3c7;color:#92400e' }, no: { css: 'background:#fee2e2;color:#b91c1c' } };

// v232 — Alérgenos por plato: cada plato con sus producciones y su «Y lleva», y los alérgenos de cada línea.
// No depende del ajuste mejorada/sencilla. Sin «se puede quitar» ni embarazo.
function alergPorPlato(r) {
  const excl = r.allergens_excluded || [];
  const labels = ids => ALLERGENS.filter(a => ids.includes(a.id) && !excl.includes(a.id)).map(a => a.label);
  const rows = recipeProductions.filter(rp => rp.recipe_id === r.id).sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0))
    .map(rp => productions.find(p => p.id === rp.production_id)).filter(Boolean)
    .map(p => ({ text: p.name, ids: p.allergens || [], pork: !!p.cerdo }));
  llevaLines(r).forEach(x => rows.push({ text: x.text.replace(/\.\s*$/, ''), ids: x.al, pork: !!x.pork }));
  // Marcado en el plato sin una línea que lo explique: nunca se pierde un alérgeno
  const seen = new Set(rows.flatMap(x => x.ids));
  const rest = [...new Set([...(r.allergens || []), ...(r.extra_allergens || [])])].filter(a => !seen.has(a) && !excl.includes(a));
  if (rest.length) rows.push({ text: 'Otros ingredientes del plato', ids: rest, pork: false });
  return rows.map(x => ({ text: x.text, al: labels(x.ids), pork: x.pork }));
}
// v233: solo imprimir (sin compartir). Página HTML vertical con un bloque por plato; ningún plato se parte entre dos hojas
function printAlergPlatos() {
  const scope = (document.getElementById('alergScope') || {}).value || alergScope;
  const items = recipes
    .filter(r => !(r.tags || []).includes(TAG_FUERA_CARTA))
    .filter(r => scope === 'all' || (r.tags || []).includes(scope))
    .sort((a, b) => (a.name || '').localeCompare(b.name || '', 'es', { sensitivity: 'base', numeric: true }));
  if (!items.length) { showToast('No hay platos en esa selección'); return; }
  const title = 'Alérgenos por plato' + (scope === 'all' ? '' : ' · ' + alergScopeLabel(scope));
  const row = x => {
    const al = [...x.al, ...(x.pork ? ['Cerdo'] : [])];
    return `<div class="r"><span>${escapeHtml(x.text)}</span>${al.length ? `<b>${escapeHtml(al.join(', '))}</b>` : '<i>Sin alérgenos</i>'}</div>`;
  };
  const html = `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>${escapeHtml(title)}</title>
<style>
  @page { size: A4 portrait; margin: 11mm 12mm; }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  body { font-family: Inter, Arial, sans-serif; color: #1e1e28; margin: 0; }
  header { display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 8px; }
  h1 { font-size: 20px; color: #1e3a8a; margin: 0; }
  .date { font-size: 11px; color: #6e6e78; }
  section { break-inside: avoid; page-break-inside: avoid; margin-bottom: 11px; }
  h2 { font-size: 13.5px; color: #1e3a8a; background: #e8edf9; margin: 0; padding: 4px 10px; }
  .r { display: flex; font-size: 12px; line-height: 1.3; padding: 3px 10px; border-bottom: 1px solid #d7dae4; }
  .r > :first-child { flex: 0 0 52%; padding-right: 10px; }
  .r b { color: #1e3a8a; } .r i { color: #6e6e78; font-style: normal; }
  footer { font-size: 10.5px; color: #6e6e78; }
</style></head><body>
<header><h1>${escapeHtml(title)}</h1><div class="date">Actualizada el ${escapeHtml(fechaLarga())}</div></header>
${items.map(r => { const rows = alergPorPlato(r); return `<section><h2>${escapeHtml(r.name)}</h2>${(rows.length ? rows : [{ text: '', al: [], pork: false }]).map(row).join('')}</section>`; }).join('\n')}
<footer><div>${escapeHtml(PORK_PDF_NOTE)}</div>${escapeHtml(ALERG_PDF_NOTE)}</footer>
<script>window.onload = () => setTimeout(() => window.print(), 300);<\/script>
</body></html>`;
  openPrintWindow(html);
}
function openPrintWindow(html) {
  const w = window.open('', '_blank');
  if (!w) { showToast('El navegador ha bloqueado la ventana de impresión'); return; }
  w.document.open(); w.document.write(html); w.document.close();
}

// Imprimir: una página HTML con la misma tabla y el diálogo de impresión del sistema (impresora o «Guardar como PDF»)
function printAlergCarta() {
  const scope = (document.getElementById('alergScope') || {}).value || alergScope;
  const items = alergCartaItems(scope);
  if (!items.length) { showToast('No hay platos en esa selección'); return; }
  const title = 'Carta de alérgenos' + (scope === 'all' ? '' : ' · ' + alergScopeLabel(scope));
  const full = cartaMejorada; // v230
  const pill = (k, t) => `<span class="pill" style="${PREG_PILL[k].css}">${escapeHtml(t)}</span>`;
  const html = `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>${escapeHtml(title)}</title>
<style>
  @page { size: A4 landscape; margin: 10mm; }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  body { font-family: Inter, Arial, sans-serif; color: #1e1e28; margin: 0; }
  header { display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 4px; }
  h1 { font-size: 20px; color: #1e3a8a; margin: 0; }
  .date { font-size: 11px; color: #6e6e78; }
  .legend { display: flex; flex-wrap: wrap; gap: 6px 18px; align-items: center; font-size: 11px; margin: 4px 0; }
  .legend span.i { display: inline-flex; align-items: center; gap: 6px; }
  .warn { font-size: 11px; font-weight: 700; color: #b91c1c; margin: 2px 0 6px; }
  table { width: 100%; border-collapse: collapse; table-layout: fixed; }
  thead { display: table-header-group; }
  th { background: #1e3a8a; color: #fff; font-size: 10px; font-weight: 700; padding: 4px 2px; }
  th.al { height: 92px; vertical-align: bottom; }
  th.al span { writing-mode: vertical-rl; transform: rotate(180deg); white-space: nowrap; }
  th.dish { width: 36%; text-align: left; padding-left: 8px; vertical-align: bottom; }
  th.preg { width: 13%; vertical-align: bottom; }
  td { border-bottom: 1px solid #d7dae4; font-size: 10.5px; line-height: 1.2; padding: 1.5px 2px; text-align: center; }
  td.dish { text-align: left; padding-left: 8px; }
  tr:nth-child(even) td { background: #f4f6fb; }
  tr { page-break-inside: avoid; }
  .dot { display: inline-block; width: 9px; height: 9px; border-radius: 50%; background: #1e3a8a; }
  .ring { display: inline-block; width: 9px; height: 9px; border-radius: 50%; border: 2px solid #d97706; background: #fff; }
  .pill { display: inline-block; padding: 0 6px; border-radius: 5px; font-size: 10px; font-weight: 700; }
  footer { margin-top: 8px; font-size: 10.5px; color: #6e6e78; }
  footer .warn { margin-top: 4px; }
</style></head><body>
<header><h1>${escapeHtml(title)}</h1><div class="date">Actualizada el ${escapeHtml(fechaLarga())}</div></header>
${full ? `<div class="legend"><span class="i"><span class="dot"></span>Lleva el alérgeno</span><span class="i"><span class="ring"></span>Lo lleva, se puede preparar sin él (pregunte antes a cocina)</span><span class="i">${pill('apto', 'Apto')} Apto para embarazadas</span><span class="i">${pill('sin', 'Sin …')} Apto quitando lo indicado</span><span class="i">${pill('no', 'No apto')} No recomendado en embarazo</span></div>
<div class="warn">${escapeHtml(ALERG_PDF_WARN)}</div>` : ''}
<table><thead><tr><th class="dish">Plato</th>${ALLERGENS.map(a => `<th class="al"><span>${escapeHtml(a.label)}</span></th>`).join('')}<th class="al"><span>Cerdo</span></th>${full ? '<th class="preg">Embarazo</th>' : ''}</tr></thead>
<tbody>${items.map(it => `<tr><td class="dish">${escapeHtml(it.name)}</td>${ALLERGENS.map(a => `<td>${it.al.has(a.id) ? '<span class="dot"></span>' : it.ev.has(a.id) ? '<span class="ring"></span>' : ''}</td>`).join('')}<td>${it.pork === 'fixed' ? '<span class="dot"></span>' : it.pork === 'ev' ? '<span class="ring"></span>' : ''}</td>${full ? `<td>${pill(it.preg.k, it.preg.label)}</td>` : ''}</tr>`).join('')}</tbody></table>
<footer>${full ? `${escapeHtml(PREG_PDF_NOTE)}<div class="warn">${escapeHtml(ALERG_PDF_WARN)}</div>` : `<div>${escapeHtml(PORK_PDF_NOTE)}</div>`}${escapeHtml(ALERG_PDF_NOTE)}</footer>
<script>window.onload = () => setTimeout(() => window.print(), 300);<\/script>
</body></html>`;
  openPrintWindow(html);
}

function renderAlergTab() {
  const root = document.getElementById('utilAlerg');
  if (!root) return;
  root.innerHTML = `
    <div class="ped-toolbar">
      <div class="ped-search">
        <span class="material-symbols-outlined">search</span>
        <input type="text" id="alergSearchInput" placeholder="Buscar plato…" value="${escapeHtml(alergQuery)}" oninput="onAlergSearch(this.value)">
      </div>
    </div>
    <div class="alerg-print">
      <div class="alerg-print-title"><span class="material-symbols-outlined">print</span> Carta de alérgenos</div>
      <div class="alerg-print-row">
        <select id="alergScope" class="form-input" style="flex:1; min-width:150px;" onchange="alergScope=this.value">
          ${alergScopeOptions().map(o => `<option value="${o.id}" ${o.id === alergScope ? 'selected' : ''}>${escapeHtml(o.label)}</option>`).join('')}
        </select>
        <button class="btn-pill filled" onclick="printAlergCarta()"><span class="material-symbols-outlined" style="font-size:16px;">print</span> Imprimir tabla</button>
        <button class="btn-pill ghost" onclick="printAlergPlatos()"><span class="material-symbols-outlined" style="font-size:16px;">list_alt</span> Imprimir por plato</button>
      </div>
      <div class="alerg-print-hint"><b>Tabla:</b> platos con los 14 alérgenos ${cartaMejorada ? '(azul: lo lleva; naranja: se puede preparar sin él) y las columnas Cerdo y Embarazo' : '(punto azul: lo lleva) y la columna Cerdo'}. <b>Por plato:</b> cada plato, sus producciones y lo que lleva, con los alérgenos de cada cosa. Siempre con los datos actuales.</div>
    </div>
    <p class="alerg-hint">Solo informativo. Toca un alérgeno (o pasa el ratón) para ver de qué producción viene. Se cambian en la producción o en la ficha del plato.</p>
    <div id="alergList"></div>`;
  renderAlergList();
  initAlergTips();
}
function onAlergSearch(v) { alergQuery = v || ''; renderAlergList(); }
// Origen de un alérgeno en un plato: producciones que lo llevan + marcado en el plato
function alergOrigen(rid, aid) {
  const r = recipes.find(x => x.id === rid); if (!r) return [];
  const out = recipeProductions.filter(rp => rp.recipe_id === rid)
    .map(rp => ({ p: productions.find(p => p.id === rp.production_id), rem: rp.removable }))
    .filter(o => o.p && (o.p.allergens || []).includes(aid)).map(o => o.p.name + (o.rem ? ' (se puede quitar)' : ''));
  if ((r.allergens || []).includes(aid)) out.push('Marcado en el plato');
  if ((r.extra_allergens || []).includes(aid)) {
    const ls = llevaLines(r).filter(x => x.al.includes(aid)).map(x => 'Y lleva: ' + x.text.replace(/\.\s*$/, '') + (x.rem ? ' (se puede quitar)' : ''));
    if (ls.length) out.push(...ls); else out.push('Y lleva (no es producción)');
  }
  return out;
}
let alergTipTimer = null, alergTipHide = null, alergLastTouch = 0, alergShownAt = 0;
function hideAlergTip() { clearTimeout(alergTipTimer); clearTimeout(alergTipHide); const t = document.getElementById('alergTip'); if (t) t.remove(); }
function showAlergTip(chip) {
  hideAlergTip();
  alergShownAt = Date.now();
  const a = ALLERGENS.find(x => x.id === chip.dataset.a);
  const origen = alergOrigen(chip.dataset.r, chip.dataset.a);
  const tip = document.createElement('div');
  tip.id = 'alergTip'; tip.className = 'alerg-tip';
  tip.innerHTML = `<b>${a ? escapeHtml(a.label) : ''}</b> viene de:<br>` + (origen.length ? origen.map(n => '· ' + escapeHtml(n)).join('<br>') : '· (sin origen)');
  document.body.appendChild(tip);
  const rc = chip.getBoundingClientRect(), tw = tip.offsetWidth, th = tip.offsetHeight;
  let left = Math.min(Math.max(8, rc.left), window.innerWidth - tw - 8);
  let top = rc.top - th - 8; if (top < 8) top = rc.bottom + 8;
  tip.style.left = left + 'px'; tip.style.top = top + 'px';
}
function initAlergTips() {
  if (window._alergTipsInit) return; window._alergTipsInit = true;
  const chipOf = e => e.target.closest && e.target.closest('[data-r][data-a]');
  const touched = () => Date.now() - alergLastTouch < 1500; // ratón "fantasma" que genera el táctil
  // Ratón
  document.addEventListener('mouseover', e => { if (touched()) return; const c = chipOf(e); if (c) showAlergTip(c); });
  document.addEventListener('mouseout',  e => { if (touched()) return; if (chipOf(e)) hideAlergTip(); });
  // Táctil: basta un toque en el alérgeno; el globo se ve 4 s (o hasta tocar en otro sitio)
  document.addEventListener('touchstart', e => { if (chipOf(e)) alergLastTouch = Date.now(); else hideAlergTip(); }, { passive: true });
  document.addEventListener('click', e => {
    const c = chipOf(e); if (!c) return;
    showAlergTip(c);
    if (touched()) alergTipHide = setTimeout(hideAlergTip, 4000);
  });
  window.addEventListener('scroll', () => { if (Date.now() - alergShownAt > 800) hideAlergTip(); }, { passive: true });
}
initAlergTips();
function renderAlergList() {
  const box = document.getElementById('alergList');
  if (!box) return;
  const q = normalizeText(alergQuery);
  const list = recipes
    .filter(r => (showFueraCarta() || !(r.tags || []).includes(TAG_FUERA_CARTA)) && (!q || normalizeText(r.name).includes(q)))
    .sort((a, b) => (a.name || '').localeCompare(b.name || '', 'es'));
  if (!list.length) { box.innerHTML = '<div class="empty-state">Sin resultados</div>'; return; }
  box.innerHTML = list.map(r => {
    const { fromProd, manual, excl, nLinks } = alergInfo(r);
    const all = ALLERGENS.filter(a => (fromProd.has(a.id) || manual.includes(a.id)) && !excl.includes(a.id));
    const chips = all.length
      ? all.map(a => `<span class="alerg-chip" data-r="${escapeAttr(r.id)}" data-a="${a.id}">${a.emoji} ${a.label}</span>`).join('')
      : '<span class="alerg-none">Sin alérgenos</span>';
    const pk = porkStatus(r);
    const porkChip = pk ? `<span class="alerg-chip" title="${escapeAttr('Cerdo: ' + recipePorkSources(r).map(x => x.src + (x.rem ? ' (se puede quitar)' : '')).join(', '))}">🐖 Cerdo${pk === 'ev' ? ' (se puede quitar)' : ''}</span>` : '';
    return `<div class="alerg-row">
      <div class="alerg-head">
        <div class="alerg-name">${escapeHtml(r.name)}${nLinks ? '' : ' <span class="alerg-sinprod">sin producciones</span>'}</div>
        <div class="alerg-chips">${chips}${porkChip}</div>
      </div>
    </div>`;
  }).join('');
}
function renderPesos() {
  document.getElementById('addWeightBtn').style.display = isAdmin ? '' : 'none';
  document.getElementById('addBrineBtn').style.display  = isAdmin ? '' : 'none';
  renderWeights();
  renderBrines();
}

function renderConvTab() {
  initConverter();
  updateRuleOfThree();
}

// ─── Regla de tres ─────────────────────
function updateRuleOfThree() {
  const a = parseFloat(document.getElementById('rotA').value);
  const b = parseFloat(document.getElementById('rotB').value);
  const c = parseFloat(document.getElementById('rotC').value);
  const box = document.getElementById('rotResult');
  if (isNaN(a) || isNaN(b) || isNaN(c) || a === 0) { box.style.display = 'none'; return; }
  const x = b * c / a;
  document.getElementById('rotResultVal').textContent = fmtEs(x, 3);
  document.getElementById('rotResultLbl').textContent = `${fmtEs(a, 3)} : ${fmtEs(b, 3)}  =  ${fmtEs(c, 3)} : ${fmtEs(x, 3)}`;
  box.style.display = '';
}

// ═══════════════════════════════════════
//   LISTA DE PEDIDOS
// ═══════════════════════════════════════
let _pedIndexByKey = {};

// Reconstruye el estado guardado (check/comentario/grupo/edición) por materia prima.
function rebuildOrderState() {
  orderState = {};
  (orderItems || []).forEach(it => {
    const key = it.key || normalizeText(it.name);
    if (!key) return;
    orderState[key] = {
      name: it.name || key,
      supplier_group: it.supplier_group || null,
      checked: !!it.checked,
      comment: it.comment || '',
      hidden: !!it.hidden,
      manual: !!it.manual,
      display_name: it.display_name || null,
    };
  });
}

// La lista de pedidos es 100% manual: se construye solo con los artículos
// que el admin añade (no se saca de recetas, producciones, pesos ni salmueras).
function buildPedidoEntries() {
  const entries = [];
  Object.keys(orderState).forEach(key => {
    const st = orderState[key];
    if (!st || !st.manual) return; // solo ítems añadidos a mano
    const display = st.display_name || st.name || key;
    entries.push({
      key, display,
      group: st.supplier_group || classifyIngredient(display),
      checked: !!st.checked, comment: st.comment || '',
    });
  });
  return { entries };
}

function renderPedidos() {
  const root = document.getElementById('utilPedidos');
  if (!root) return;
  if (!isAdmin) {
    root.innerHTML = `<div class="ped-locked"><span class="material-symbols-outlined">lock</span>Esta sección es solo para administradores.</div>`;
    return;
  }
  root.innerHTML = `
    <div class="ped-toolbar">
      <div class="ped-search">
        <span class="material-symbols-outlined">search</span>
        <input type="text" id="pedSearchInput" placeholder="Buscar…" oninput="onPedidosSearch(this.value)">
      </div>
      ${orderEditCols ? `<button class="btn-pill ${pedidosEdit ? '' : 'ghost'}" id="pedEditBtn" onclick="setPedidosEdit(${!pedidosEdit})">
        <span class="material-symbols-outlined" style="font-size:15px;">${pedidosEdit ? 'done' : 'edit'}</span> ${pedidosEdit ? 'Listo' : 'Editar'}
      </button>` : ''}
      <button class="btn-pill ghost" onclick="resetPedidos()">
        <span class="material-symbols-outlined" style="font-size:15px;">restart_alt</span> Reiniciar
      </button>
    </div>
    ${!orderEditCols ? `<div class="ped-hint">Para poder crear y editar la lista, ejecuta la pequeña actualización SQL que te paso.</div>` : ''}
    <div class="ped-count" id="pedCount"></div>
    <div id="pedList"></div>
    <div class="ped-send-bar">
      <button class="btn-action" id="pedSendBtn" onclick="sendPedidoPDF()"></button>
    </div>`;
  document.getElementById('pedSearchInput').value = pedidosSearch;
  renderPedidosList();
}

function onPedidosSearch(v) { pedidosSearch = v; renderPedidosList(); }
function setPedidosEdit(on) { pedidosEdit = !!on; renderPedidos(); }

function renderPedidosList() {
  const listEl = document.getElementById('pedList');
  if (!listEl) return;
  const q = normalizeText(pedidosSearch);

  const { entries: all } = buildPedidoEntries();
  _pedIndexByKey = {};
  all.forEach(e => { _pedIndexByKey[e.key] = e; });

  const totalItems   = all.length;
  const totalChecked = all.filter(e => e.checked).length;

  let entries = all;
  if (q) entries = entries.filter(e => normalizeText(e.display).includes(q));

  const byGroup = {};
  entries.forEach(e => (byGroup[e.group] = byGroup[e.group] || []).push(e));
  const order = [...SUPPLIER_GROUPS.map(g => g.id), 'otros'];

  let html = '';
  if (orderEditCols) {
    html += `<button class="btn-pill ped-add" onclick="addManualMateriaPrima()">
      <span class="material-symbols-outlined" style="font-size:16px;">add</span> Añadir artículo
    </button>`;
  }

  if (entries.length === 0) {
    html += `<div class="empty-state"><span class="material-symbols-outlined">${q ? 'search_off' : 'inventory_2'}</span>${q ? 'Sin coincidencias' : 'Lista vacía. Pulsa "Añadir artículo" para empezar tu lista de pedidos.'}</div>`;
  } else {
    order.forEach(gid => {
      const list = byGroup[gid];
      if (!list || !list.length) return;
      const meta = groupMeta(gid);
      list.sort((a, b) => a.display.localeCompare(b.display, 'es', { sensitivity: 'base', numeric: true }));
      html += `<div class="order-group-head"><span class="gh-emoji">${meta.emoji}</span> ${meta.label} <span class="gh-count">${list.length}</span></div>`;
      list.forEach(e => {
        // encodeURIComponent no codifica el apóstrofo: un artículo como "aceite d'oliva"
        // rompía el onclick y no se podía marcar. Se codifica aparte (%27).
        const k = encodeURIComponent(e.key).replace(/'/g, '%27');
        if (pedidosEdit) {
          html += `
            <div class="order-row edit">
              <span class="order-name">${escapeHtml(e.display)}</span>
              <button class="order-act btn-icon" onclick="renamePedido('${k}')" title="Renombrar"><span class="material-symbols-outlined">edit</span></button>
              <button class="order-act btn-icon" onclick="openGroupPicker('${k}')" title="Cambiar grupo"><span class="material-symbols-outlined">swap_horiz</span></button>
              <button class="order-act btn-icon" onclick="deletePedido('${k}')" title="Eliminar"><span class="material-symbols-outlined" style="color:var(--danger);">delete</span></button>
            </div>`;
        } else {
          html += `
            <div class="order-row ${e.checked ? 'checked' : ''}">
              <span class="order-check material-symbols-outlined" role="checkbox" aria-checked="${e.checked}" aria-label="Marcar ${escapeAttr(e.display)}" onclick="togglePedido('${k}')">${e.checked ? 'check_circle' : 'radio_button_unchecked'}</span>
              <span class="order-name">${escapeHtml(e.display)}</span>
              <input class="order-comment" type="text" placeholder="Nota…" aria-label="Nota para ${escapeAttr(e.display)}" value="${escapeAttr(e.comment)}" onchange="setPedidoComment('${k}', this.value)">
              <button class="order-move btn-icon" onclick="openGroupPicker('${k}')" aria-label="Cambiar grupo"><span class="material-symbols-outlined">swap_horiz</span></button>
            </div>`;
        }
      });
    });
  }
  listEl.innerHTML = html;

  const countEl = document.getElementById('pedCount');
  if (countEl) {
    countEl.textContent = pedidosEdit
      ? `${totalItems} artículo${totalItems === 1 ? '' : 's'}`
      : `${totalChecked} marcados · ${totalItems} artículo${totalItems === 1 ? '' : 's'}`;
  }
  const sendBtn = document.getElementById('pedSendBtn');
  if (sendBtn) {
    sendBtn.innerHTML = `<span class="material-symbols-outlined" style="font-size:19px; vertical-align:middle;">picture_as_pdf</span> Enviar pedido (${totalChecked})`;
    sendBtn.classList.toggle('is-empty', totalChecked === 0);
  }
}

// Guarda (upsert) el estado de una materia prima en Supabase.
async function upsertOrderItem(key, display, patch, prevOverride) {
  const cur = orderState[key] || { name: display, supplier_group: null, checked: false, comment: '', hidden: false, manual: false, display_name: null };
  const prev = prevOverride !== undefined ? prevOverride : (orderState[key] ? { ...orderState[key] } : null);
  const next = { ...cur, ...patch, name: cur.name || display };
  orderState[key] = next;
  const row = {
    key, name: next.name, supplier_group: next.supplier_group,
    checked: next.checked, comment: next.comment, updated_at: new Date().toISOString(),
  };
  if (orderEditCols) {
    row.hidden = !!next.hidden;
    row.manual = !!next.manual;
    row.display_name = next.display_name || null;
  }
  try {
    const { error } = await sb.from('order_items').upsert(row, { onConflict: 'key' });
    if (error) throw error;
  } catch (e) {
    console.error('Error guardando order_items:', e);
    // Deshacer el cambio en pantalla: no se ha guardado
    if (prev) orderState[key] = prev; else delete orderState[key];
    if (currentPage === 'fichas' && utilTab === 'pedidos') renderPedidosList();
    if (!handleAuthError(e)) showToast('No se pudo guardar (¿sin conexión?)');
  }
}

async function togglePedido(enc) {
  const key = decodeURIComponent(enc);
  const e = _pedIndexByKey[key];
  const display = e ? e.display : (orderState[key]?.name || key);
  const checked = !(orderState[key]?.checked);
  const prev = orderState[key] ? { ...orderState[key] } : null;
  orderState[key] = { ...(orderState[key] || { name: display, supplier_group: null, comment: '' }), checked };
  renderPedidosList();
  await upsertOrderItem(key, display, { checked }, prev);
}

async function setPedidoComment(enc, value) {
  const key = decodeURIComponent(enc);
  const e = _pedIndexByKey[key];
  const display = e ? e.display : (orderState[key]?.name || key);
  orderState[key] = { ...(orderState[key] || { name: display, supplier_group: null, checked: false }), comment: value };
  await upsertOrderItem(key, display, { comment: value });
}

function openGroupPicker(enc) {
  const key = decodeURIComponent(enc);
  const e = _pedIndexByKey[key];
  const display = e ? e.display : (orderState[key]?.name || key);
  const current = e ? e.group : classifyIngredient(display);
  closeGroupPicker();
  const all = [...SUPPLIER_GROUPS, OTHER_GROUP];
  const modal = document.createElement('div');
  modal.id = 'groupPickerModal';
  modal.className = 'modal-overlay';
  modal.style.display = 'flex';
  modal.innerHTML = `
    <div class="modal-sheet" onclick="event.stopPropagation()">
      <div class="modal-header">
        <span class="modal-title">Grupo de "${escapeAttr(display)}"</span>
        <button class="modal-close" onclick="closeGroupPicker()">✕</button>
      </div>
      <div>${all.map(g => `
        <div class="gp-option ${g.id === current ? 'selected' : ''}" onclick="assignIngredientGroup('${enc}','${jsStr(g.id)}')">
          <span class="gp-emoji">${g.emoji}</span>
          <span class="gp-label">${g.label}</span>
          ${g.id === current ? '<span class="material-symbols-outlined" style="margin-left:auto; color:var(--primary);">check</span>' : ''}
        </div>`).join('')}</div>
    </div>`;
  modal.addEventListener('click', ev => { if (ev.target === modal) closeGroupPicker(); });
  document.body.appendChild(modal);
}
function closeGroupPicker() { const m = document.getElementById('groupPickerModal'); if (m) m.remove(); }

async function assignIngredientGroup(enc, gid) {
  const key = decodeURIComponent(enc);
  const e = _pedIndexByKey[key];
  const display = e ? e.display : (orderState[key]?.name || key);
  orderState[key] = { ...(orderState[key] || { name: display, checked: false, comment: '' }), supplier_group: gid };
  closeGroupPicker();
  renderPedidosList();
  await upsertOrderItem(key, display, { supplier_group: gid });
  showToast('Grupo actualizado');
}

// ─── Edición de la lista ───────────────
async function addManualMateriaPrima() {
  const name = await showPrompt({
    title:       'Nuevo artículo',
    label:       'Nombre',
    placeholder: 'Ej: Sal Maldon',
    confirmText: 'Añadir',
    icon:        'add_shopping_cart',
  });
  if (!name) return;
  const clean = cleanIngredientName(name) || name.trim();
  const key = normalizeText(clean);
  if (!key) return;
  if (orderState[key] && orderState[key].manual && !orderState[key].hidden) {
    showToast(`"${orderState[key].display_name || orderState[key].name}" ya está en la lista`);
    return;
  }
  const display = clean.charAt(0).toUpperCase() + clean.slice(1);
  orderState[key] = { ...(orderState[key] || { supplier_group: null, checked: false, comment: '' }), name: display, manual: true, hidden: false };
  await upsertOrderItem(key, display, { manual: true, hidden: false, name: display });
  renderPedidosList();
  showToast('Artículo añadido ✓');
}

async function renamePedido(enc) {
  const key = decodeURIComponent(enc);
  const e = _pedIndexByKey[key];
  const current = e ? e.display : (orderState[key]?.name || key);
  const name = await showPrompt({
    title:       'Renombrar',
    label:       'Nombre mostrado',
    value:       current,
    placeholder: 'Nombre del artículo',
    confirmText: 'Guardar',
    icon:        'edit',
  });
  if (!name || name === current) return;
  const display = name.trim();
  await upsertOrderItem(key, display, { display_name: display });
  renderPedidosList();
  showToast('Renombrado ✓');
}

async function deletePedido(enc) {
  const key = decodeURIComponent(enc);
  const display = (_pedIndexByKey[key] && _pedIndexByKey[key].display) || orderState[key]?.name || key;
  const ok = await showConfirm({
    title:       'Eliminar artículo',
    message:     `¿Quitar "${display}" de la lista?`,
    confirmText: 'Eliminar',
    danger:      true,
    icon:        'delete',
    onConfirm:   async () => {
      const { data, error } = await sb.from('order_items').delete().eq('key', key).select();
      if (error) throw error;
      if (!data || data.length === 0) throw new Error('No se ha borrado nada: revisa tu sesión de admin (row-level security).');
      delete orderState[key];
    },
  });
  if (!ok) return;
  renderPedidosList();
  showToast('Eliminado');
}

async function resetPedidos() {
  const ok = await showConfirm({
    title:       'Reiniciar lista',
    message:     'Se desmarcarán todos los artículos y se borrarán los comentarios. Las asignaciones de grupo se mantienen.',
    confirmText: 'Reiniciar',
    danger:      true,
    icon:        'restart_alt',
    onConfirm:   async () => {
      const { data, error } = await sb.from('order_items').update({ checked: false, comment: '' }).not('key', 'is', null).select('key');
      if (error) throw error;
      if ((!data || data.length === 0) && Object.keys(orderState).length > 0) throw new Error('No se ha guardado nada: revisa tu sesión de admin (row-level security).');
      Object.keys(orderState).forEach(k => { orderState[k].checked = false; orderState[k].comment = ''; });
    },
  });
  if (!ok) return;
  showToast('Lista reiniciada');
  renderPedidosList();
}

// Genera el PDF con los marcados y abre el menú de compartir (WhatsApp, etc.).
async function sendPedidoPDF() {
  const entries = buildPedidoEntries().entries.filter(e => e.checked);
  if (!entries.length) { showToast('Marca al menos un artículo'); return; }
  if (!(await ensureJsPDF())) { showToast('No se pudo cargar el generador de PDF (¿sin conexión?)'); return; }

  const btn = document.getElementById('pedSendBtn');
  await runWithLoading(btn, 'Generando…', async () => {
    const now   = new Date();
    const fecha = now.toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' });
    const hora  = now.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
    const title = `Pedidos carta del ${fecha} a las ${hora}`;

    const { jsPDF } = window.jspdf;

    // Página estrecha tipo ticket para lectura cómoda en el móvil (sin zoom).
    const W = 90, M = 8, CW = W - M * 2;

    const byGroup = {};
    entries.forEach(e => (byGroup[e.group] = byGroup[e.group] || []).push(e));
    const order = [...SUPPLIER_GROUPS.map(g => g.id), 'otros'];

    // Recorre el contenido midiendo (render=false) o dibujando (render=true).
    // Devuelve la altura total usada, para crear la página a medida.
    const layout = (doc, render) => {
      let y = M;
      doc.setFont('helvetica', 'bold'); doc.setFontSize(17);
      if (render) doc.text('Pedido', M, y);
      y += 8;
      doc.setFont('helvetica', 'normal'); doc.setFontSize(10);
      if (render) { doc.setTextColor(120); doc.text(`${fecha} · ${hora}`, M, y); doc.setTextColor(20); }
      y += 4;
      if (render) { doc.setDrawColor(210); doc.line(M, y, W - M, y); }
      y += 7;

      order.forEach(gid => {
        const list = byGroup[gid];
        if (!list || !list.length) return;
        list.sort((a, b) => a.display.localeCompare(b.display, 'es', { sensitivity: 'base', numeric: true }));
        const meta = groupMeta(gid);

        doc.setFont('helvetica', 'bold'); doc.setFontSize(12.5);
        if (render) doc.text(`${meta.label}`, M, y);
        y += 6;

        doc.setFont('helvetica', 'normal'); doc.setFontSize(12);
        list.forEach(e => {
          let line = `[ ]  ${e.display}`;
          const nameLines = doc.splitTextToSize(line, CW);
          if (render) doc.text(nameLines, M, y);
          y += nameLines.length * 6.2;
          if (e.comment) {
            doc.setFontSize(10.5); doc.setTextColor(110);
            const cLines = doc.splitTextToSize(e.comment, CW - 7);
            if (render) doc.text(cLines, M + 7, y);
            y += cLines.length * 5.4;
            doc.setFontSize(12); doc.setTextColor(20);
          }
          y += 2.6; // separación entre artículos
        });
        y += 5; // separación entre grupos
      });
      return y;
    };

    // 1ª pasada: medir altura. 2ª pasada: dibujar en una página a medida.
    const probe = pdfSafeDoc(new jsPDF({ unit: 'mm', format: [W, 1200] }));
    const H = Math.max(layout(probe, false) + M, 60);
    const doc = pdfSafeDoc(new jsPDF({ unit: 'mm', format: [W, H] }));
    layout(doc, true);

    const safe = `Pedido ${now.toLocaleDateString('es-ES').replace(/\//g, '-')} ${hora.replace(':', '.')}.pdf`;
    const blob = doc.output('blob');
    const file = new File([blob], safe, { type: 'application/pdf' });
    try {
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title, text: title });
      } else {
        doc.save(safe);
        showToast('PDF descargado (este dispositivo no permite compartir archivos)');
      }
    } catch (err) {
      if (err && err.name === 'AbortError') return; // el usuario canceló
      console.error('Error al compartir:', err);
      doc.save(safe);
      showToast('PDF descargado');
    }
  });
}

function renderWeights() {
  const el = document.getElementById('weightsList');
  if (!el) return;
  el.innerHTML = weights.length === 0
    ? '<p style="color:var(--text2); font-size:13px; padding:8px 0;">Sin datos</p>'
    : weights.slice().sort((a, b) => (a.name || '').localeCompare(b.name || '', 'es', { sensitivity: 'base', numeric: true })).map(w => `
        <div class="ficha-row">
          <div>
            <div class="ficha-name">${escapeHtml(w.name)}</div>
            ${w.notes ? `<div class="ficha-note">${escapeHtml(w.notes)}</div>` : ''}
          </div>
          <div style="display:flex; align-items:center; gap:8px;">
            <span class="ing-amount">${w.grams} g</span>
            ${isAdmin ? `
              <button class="btn-icon" onclick="openWeightModal('${jsStr(w.id)}')" aria-label="Editar ${escapeAttr(w.name)}">
                <span class="material-symbols-outlined" style="font-size:18px; color:var(--primary);">edit</span>
              </button>
              <button class="btn-icon" onclick="deleteWeight('${jsStr(w.id)}')" aria-label="Eliminar ${escapeAttr(w.name)}">
                <span class="material-symbols-outlined" style="font-size:18px; color:var(--danger);">delete</span>
              </button>` : ''}
          </div>
        </div>`).join('');
}

function renderBrines() {
  const el = document.getElementById('brinesList');
  if (!el) return;
  const cats = [...new Set(brines.map(b => b.category))];
  el.innerHTML = cats.length === 0
    ? '<p style="color:var(--text2); font-size:13px; padding:8px 0;">Sin datos</p>'
    : cats.map(cat => `
        <div class="ficha-category">${cat === 'Aves' ? '🐔' : cat === 'Cerdo' ? '🐷' : '🐟'} ${escapeHtml(cat)}</div>
        ${brines.filter(b => b.category === cat).sort((a, b) => (a.product || '').localeCompare(b.product || '', 'es', { sensitivity: 'base', numeric: true })).map(b => `
          <div class="ficha-row">
            <div>
              <div class="ficha-name">${escapeHtml(b.product)}</div>
              ${b.notes ? `<div class="ficha-note">${escapeHtml(b.notes)}</div>` : ''}
            </div>
            <div style="display:flex; align-items:center; gap:8px;">
              <span class="ing-amount">${b.minutes >= 60 ? fmtEs(b.minutes / 60, 2) + ' h' : b.minutes + ' min'}</span>
              ${isAdmin ? `
                <button class="btn-icon" onclick="openBrineModal('${jsStr(b.id)}')" aria-label="Editar ${escapeAttr(b.product)}">
                  <span class="material-symbols-outlined" style="font-size:18px; color:var(--primary);">edit</span>
                </button>
                <button class="btn-icon" onclick="deleteBrine('${jsStr(b.id)}')" aria-label="Eliminar ${escapeAttr(b.product)}">
                  <span class="material-symbols-outlined" style="font-size:18px; color:var(--danger);">delete</span>
                </button>` : ''}
            </div>
          </div>`).join('')}`).join('');
}

// ─── Pesos CRUD ───────────────────────
function openWeightModal(id) {
  editingWeightId = id;
  const w = id ? weights.find(x => x.id === id) : null;
  document.getElementById('weightModalTitle').textContent = id ? 'Editar peso' : 'Nuevo peso';
  document.getElementById('weightName').innerText  = w ? w.name  : '';
  document.getElementById('weightGrams').innerText = w ? w.grams : '';
  document.getElementById('weightNotes').innerText = w ? (w.notes || '') : '';
  openModalNav('weightModal');
}

async function saveWeight() {
  const name  = document.getElementById('weightName').innerText.trim();
  const grams = parseInt(document.getElementById('weightGrams').innerText);
  const notes = document.getElementById('weightNotes').innerText.trim();
  if (!name || !grams) { showToast('Nombre y gramos son obligatorios'); return; }
  const payload = { name, grams, notes };
  const btn = document.querySelector('#weightModal .btn-action');
  const ok = await runWithLoading(btn, 'Guardando...', async () => {
    if (editingWeightId) {
      const { data, error } = await sb.from('weights').update(payload).eq('id', editingWeightId).select();
      if (error || !data || data.length === 0) {
        const effectiveError = error || new Error('No se ha guardado nada: revisa tu sesión de admin (row-level security).');
        if (!handleAuthError(effectiveError)) showToast('Error al guardar');
        return false;
      }
      weights = weights.map(w => w.id === editingWeightId ? { ...w, ...payload } : w);
    } else {
      payload.id = Date.now().toString();
      const { error } = await sb.from('weights').insert(payload);
      if (error) { if (!handleAuthError(error)) showToast('Error al guardar'); return false; }
      weights.push(payload);
    }
    return true;
  });
  if (!ok) return;
  closeModal('weightModal'); showToast('Guardado ✓'); renderWeights();
}

async function deleteWeight(id) {
  const w = weights.find(x => x.id === id);
  const ok = await showConfirm({
    title:       'Eliminar peso',
    message:     w ? `¿Eliminar "${w.name}" de la lista de pesos?` : '¿Eliminar este peso?',
    confirmText: 'Eliminar',
    danger:      true,
    icon:        'delete',
    onConfirm:   async () => {
      const { data, error } = await sb.from('weights').delete().eq('id', id).select();
      if (error) throw error;
      if (!data || data.length === 0) throw new Error('No se ha borrado nada: revisa tu sesión de admin (row-level security).');
      weights = weights.filter(w => w.id !== id);
    },
  });
  if (!ok) return;
  showToast('Eliminado'); renderWeights();
}

// ─── Salmueras CRUD ───────────────────
function openBrineModal(id) {
  editingBrineId = id;
  const b = id ? brines.find(x => x.id === id) : null;
  document.getElementById('brineModalTitle').textContent = id ? 'Editar salmuera' : 'Nueva salmuera';
  document.getElementById('brineName').innerText    = b ? b.product  : '';
  document.getElementById('brineCategory').value = b ? b.category : 'Aves';
  document.getElementById('brineMinutes').innerText = b ? b.minutes  : '';
  document.getElementById('brineNotes').innerText   = b ? (b.notes || '') : '';
  openModalNav('brineModal');
}

async function saveBrine() {
  const product  = document.getElementById('brineName').innerText.trim();
  const category = document.getElementById('brineCategory').value;
  const minutes  = parseInt(document.getElementById('brineMinutes').innerText);
  const notes    = document.getElementById('brineNotes').innerText.trim();
  if (!product || !minutes) { showToast('Producto y tiempo son obligatorios'); return; }
  const payload = { product, category, minutes, notes };
  const btn = document.querySelector('#brineModal .btn-action');
  const ok = await runWithLoading(btn, 'Guardando...', async () => {
    if (editingBrineId) {
      const { data, error } = await sb.from('brines').update(payload).eq('id', editingBrineId).select();
      if (error || !data || data.length === 0) {
        const effectiveError = error || new Error('No se ha guardado nada: revisa tu sesión de admin (row-level security).');
        if (!handleAuthError(effectiveError)) showToast('Error al guardar');
        return false;
      }
      brines = brines.map(b => b.id === editingBrineId ? { ...b, ...payload } : b);
    } else {
      payload.id = Date.now().toString();
      const { error } = await sb.from('brines').insert(payload);
      if (error) { if (!handleAuthError(error)) showToast('Error al guardar'); return false; }
      brines.push(payload);
    }
    return true;
  });
  if (!ok) return;
  closeModal('brineModal'); showToast('Guardado ✓'); renderBrines();
}

async function deleteBrine(id) {
  const b = brines.find(x => x.id === id);
  const ok = await showConfirm({
    title:       'Eliminar salmuera',
    message:     b ? `¿Eliminar la salmuera de "${b.product}"?` : '¿Eliminar esta salmuera?',
    confirmText: 'Eliminar',
    danger:      true,
    icon:        'delete',
    onConfirm:   async () => {
      const { data, error } = await sb.from('brines').delete().eq('id', id).select();
      if (error) throw error;
      if (!data || data.length === 0) throw new Error('No se ha borrado nada: revisa tu sesión de admin (row-level security).');
      brines = brines.filter(b => b.id !== id);
    },
  });
  if (!ok) return;
  showToast('Eliminado'); renderBrines();
}

// ═══════════════════════════════════════
//   CONVERSOR
// ═══════════════════════════════════════
const CONV_TYPES = {
  Peso:        { units: ['g','kg','oz','lb'],                   toBase: { g:1, kg:1000, oz:28.3495, lb:453.592 } },
  Volumen:     { units: ['ml','L','taza','fl oz','tbsp','tsp'], toBase: { ml:1, L:1000, taza:236.588, 'fl oz':29.5735, tbsp:14.7868, tsp:4.92892 } },
  Temperatura: { units: ['°C','°F'], toBase: null },
  'Tazas → g': { units: ['taza','tbsp','tsp','g'], toBase: null, byIngredient: true },
};

// Gramos por TAZA (236 ml) de cada ingrediente. De ahí se derivan tbsp y tsp.
// 1 taza = 16 tbsp = 48 tsp.
const ING_GRAMS_PER_CUP = {
  'Harina':           120,
  'Azúcar blanco':    200,
  'Azúcar moreno':    220,
  'Azúcar glass':     130,
  'Mantequilla':      227,
  'Arroz':            195,
  'Sal fina':         290,
  'Sal gruesa':       220,
  'Miel':             340,
  'Cacao en polvo':   100,
  'Agua / líquidos':  236,
  'Leche':            245,
  'Nata':             240,
  'Aceite':           218,
  'Almendra molida':  96,
  'Pan rallado':      108,
};
// Factor de cada unidad respecto a 1 taza (cuánta taza es 1 unidad de esa)
const CUP_FRACTION = { taza: 1, tbsp: 1/16, tsp: 1/48 };
let convType = 'Peso';

function initConverter() {
  document.getElementById('convTypeChips').innerHTML = Object.keys(CONV_TYPES).map(t =>
    `<button class="chip ${t === convType ? 'active' : ''}" onclick="setConvType('${t}')">${t}</button>`
  ).join('');
  const units = CONV_TYPES[convType].units;
  ['convFrom','convTo'].forEach((id, i) => {
    const s = document.getElementById(id);
    s.innerHTML = units.map(u => `<option>${u}</option>`).join('');
    s.value = units[i === 0 ? 0 : 1];
  });

  // Selector de ingrediente: solo visible en el modo "Tazas → g"
  const ingRow = document.getElementById('convIngredientRow');
  const ingSel = document.getElementById('convIngredient');
  if (CONV_TYPES[convType].byIngredient) {
    if (!ingSel.options.length) {
      ingSel.innerHTML = Object.keys(ING_GRAMS_PER_CUP).map(n => `<option>${n}</option>`).join('');
    }
    ingRow.style.display = '';
  } else {
    ingRow.style.display = 'none';
  }

  updateConverter();
  document.getElementById('tempRef').innerHTML = [
    ['Bajo','150°C','300°F'],['Medio','180°C','356°F'],['Fuerte','200°C','392°F'],
    ['Muy fuerte','220°C','428°F'],['Brasa','240°C','464°F'],['Máximo','260°C','500°F'],
  ].map(([l,c,f]) =>
    `<div class="ref-cell"><div class="ref-cell-lbl">${l}</div><div class="ref-cell-val">${c}</div><div class="ref-cell-sub">${f}</div></div>`
  ).join('');
}

function setConvType(t) { convType = t; initConverter(); }

function updateConverter() {
  const val  = parseFloat(document.getElementById('convValue').value);
  const from = document.getElementById('convFrom').value;
  const to   = document.getElementById('convTo').value;
  if (isNaN(val)) { document.getElementById('convResult').textContent = '—'; return; }
  let result;
  if (convType === 'Temperatura') result = from === to ? val : from === '°C' ? val*9/5+32 : (val-32)*5/9;
  else if (CONV_TYPES[convType].byIngredient) {
    // Conversión taza/tbsp/tsp ⇄ gramos según el ingrediente elegido
    const ing = document.getElementById('convIngredient').value;
    const gPerCup = ING_GRAMS_PER_CUP[ing] || 0;
    // pasar 'from' a gramos
    const gFrom = from === 'g' ? val : val * CUP_FRACTION[from] * gPerCup;
    // pasar gramos al 'to'
    result = to === 'g' ? gFrom : gFrom / (CUP_FRACTION[to] * gPerCup);
  }
  else { const b = CONV_TYPES[convType].toBase; result = val*b[from]/b[to]; }
  const d = fmtEs(result, (to === 'g' || to === 'ml') ? 1 : (Math.abs(result) < 0.1 ? 4 : 2)); // 1,5 g → 0,0015 kg, no "0 kg"
  document.getElementById('convResult').textContent     = d + ' ' + to;
  document.getElementById('convResultLabel').textContent = `${fmtEs(val, 3)} ${from} = ${d} ${to}`;
}

// ═══════════════════════════════════════
//   DIÁLOGO DE CONFIRMACIÓN PROPIO
// ═══════════════════════════════════════
// Sustituye al confirm() del navegador. Devuelve una promesa que
// resuelve true (confirmar) o false (cancelar). Si se pasa onConfirm,
// la acción asíncrona se ejecuta mostrando el botón en estado de carga
// y el diálogo no se cierra hasta que termina.
let _confirmResolve = null;

function showConfirm(opts = {}) {
  const {
    title       = 'Confirmar',
    message     = '',
    confirmText = 'Confirmar',
    cancelText  = 'Cancelar',
    danger      = false,
    icon        = danger ? 'warning' : 'help',
    onConfirm   = null,
  } = opts;

  return new Promise(resolve => {
    const existing = document.getElementById('confirmModal');
    if (existing) existing.remove();

    let settled = false;
    const finish = (result) => {
      if (settled) return;
      settled = true;
      _confirmResolve = null;
      const m = document.getElementById('confirmModal');
      if (m) m.remove();
      resolve(result);
    };
    // Permite que el botón "atrás" de Android cancele el diálogo
    _confirmResolve = () => finish(false);

    const modal = document.createElement('div');
    modal.id = 'confirmModal';
    modal.className = 'modal-overlay confirm-overlay';
    modal.style.display = 'flex';
    modal.innerHTML = `
      <div class="modal-sheet confirm-sheet" onclick="event.stopPropagation()">
        <div class="confirm-icon ${danger ? 'danger' : ''}">
          <span class="material-symbols-outlined">${icon}</span>
        </div>
        <div class="confirm-title">${escapeHtml(title)}</div>
        ${message ? `<p class="confirm-message">${escapeHtml(message)}</p>` : ''}
        <div class="confirm-actions">
          <button class="btn-confirm cancel" id="confirmCancelBtn">${cancelText}</button>
          <button class="btn-confirm ok ${danger ? 'danger' : ''}" id="confirmOkBtn">${escapeHtml(confirmText)}</button>
        </div>
      </div>`;
    modal.addEventListener('click', e => { if (e.target === modal) finish(false); });
    document.body.appendChild(modal);

    const cancelBtn = modal.querySelector('#confirmCancelBtn');
    const okBtn     = modal.querySelector('#confirmOkBtn');

    cancelBtn.addEventListener('click', () => finish(false));
    okBtn.addEventListener('click', async () => {
      if (!onConfirm) { finish(true); return; }
      const orig = okBtn.innerHTML;
      okBtn.disabled = true; cancelBtn.disabled = true;
      okBtn.innerHTML = `<span class="material-symbols-outlined spin">progress_activity</span>`;
      okBtn.classList.add('btn-loading');
      try {
        await onConfirm();
        finish(true);
      } catch (err) {
        console.error(err);
        if (handleAuthError(err)) { finish(false); return; }
        showToast('Error, inténtalo de nuevo');
        okBtn.disabled = false; cancelBtn.disabled = false;
        okBtn.classList.remove('btn-loading');
        okBtn.innerHTML = orig;
      }
    });

    setTimeout(() => okBtn.focus(), 100);
  });
}

// Diálogo de entrada de texto propio (sustituye a prompt()).
// Resuelve con el texto introducido, o null si se cancela. Si se pasa
// onConfirm(valor), se ejecuta con el botón en estado de carga.
function showPrompt(opts = {}) {
  const {
    title       = '',
    label       = '',
    value       = '',
    placeholder = '',
    confirmText = 'Guardar',
    cancelText  = 'Cancelar',
    icon        = 'edit',
    onConfirm   = null,
  } = opts;

  return new Promise(resolve => {
    const existing = document.getElementById('confirmModal');
    if (existing) existing.remove();

    let settled = false;
    const finish = (result) => {
      if (settled) return;
      settled = true;
      _confirmResolve = null;
      const m = document.getElementById('confirmModal');
      if (m) m.remove();
      resolve(result);
    };
    _confirmResolve = () => finish(null);

    const modal = document.createElement('div');
    modal.id = 'confirmModal';
    modal.className = 'modal-overlay confirm-overlay';
    modal.style.display = 'flex';
    modal.innerHTML = `
      <div class="modal-sheet confirm-sheet" onclick="event.stopPropagation()">
        <div class="confirm-icon"><span class="material-symbols-outlined">${icon}</span></div>
        ${title ? `<div class="confirm-title">${escapeHtml(title)}</div>` : ''}
        <div class="form-group" style="text-align:left; margin-top:14px;">
          ${label ? `<div class="form-label">${escapeHtml(label)}</div>` : ''}
          <input type="text" class="form-input" id="promptInput" placeholder="${escapeHtml(placeholder)}"
            onkeydown="if(event.key==='Enter') document.getElementById('promptOkBtn').click();">
        </div>
        <div class="confirm-actions">
          <button class="btn-confirm cancel" id="promptCancelBtn">${cancelText}</button>
          <button class="btn-confirm ok" id="promptOkBtn">${confirmText}</button>
        </div>
      </div>`;
    modal.addEventListener('click', e => { if (e.target === modal) finish(null); });
    document.body.appendChild(modal);

    const input     = modal.querySelector('#promptInput');
    const cancelBtn = modal.querySelector('#promptCancelBtn');
    const okBtn     = modal.querySelector('#promptOkBtn');
    input.value = value;

    cancelBtn.addEventListener('click', () => finish(null));
    okBtn.addEventListener('click', async () => {
      const text = input.value.trim();
      if (!text) { input.focus(); return; }
      if (!onConfirm) { finish(text); return; }
      const orig = okBtn.innerHTML;
      okBtn.disabled = true; cancelBtn.disabled = true; input.disabled = true;
      okBtn.innerHTML = `<span class="material-symbols-outlined spin">progress_activity</span>`;
      okBtn.classList.add('btn-loading');
      try {
        await onConfirm(text);
        finish(text);
      } catch (err) {
        console.error(err);
        if (handleAuthError(err)) { finish(null); return; }
        showToast('Error, inténtalo de nuevo');
        okBtn.disabled = false; cancelBtn.disabled = false; input.disabled = false;
        okBtn.classList.remove('btn-loading');
        okBtn.innerHTML = orig;
      }
    });

    setTimeout(() => { input.focus(); input.select(); }, 120);
  });
}

// ═══════════════════════════════════════
//   ESTADO DE CARGA EN BOTONES (consistente)
// ═══════════════════════════════════════
// Deshabilita el botón, muestra un spinner + etiqueta mientras corre la
// tarea asíncrona y restaura el estado original al terminar (o fallar).
async function runWithLoading(btn, label, task) {
  if (!btn) return task();
  const original     = btn.innerHTML;
  const wasDisabled  = btn.disabled;
  btn.disabled = true;
  btn.classList.add('btn-loading');
  btn.innerHTML = `<span class="material-symbols-outlined spin">progress_activity</span>${label ? ' ' + label : ''}`;
  try {
    return await task();
  } finally {
    btn.disabled = wasDisabled;
    btn.classList.remove('btn-loading');
    btn.innerHTML = original;
  }
}

// ═══════════════════════════════════════
//   CAMBIOS SIN GUARDAR (editores)
// ═══════════════════════════════════════
function isRecipeEditorDirty() {
  return !!recipeEditorData && recipeEditorBaseline !== null
    && JSON.stringify(recipeEditorData) !== recipeEditorBaseline;
}
function isProdEditorDirty() {
  return !!prodEditorData && prodEditorBaseline !== null
    && JSON.stringify(prodEditorData) !== prodEditorBaseline;
}

// Intenta salir del editor de recetas. Si hay cambios sin guardar pide
// confirmación. Devuelve true si finalmente se salió, false si se queda.
async function requestExitRecipeEditor() {
  if (isRecipeEditorDirty()) {
    const ok = await showConfirm({
      title:       'Cambios sin guardar',
      message:     'Si sales ahora perderás los cambios que no has guardado.',
      confirmText: 'Salir sin guardar',
      cancelText:  'Seguir editando',
      icon:        'edit_off',
    });
    if (!ok) return false;
  }
  exitRecipeEditor(recipeEditorMode === 'edit');
  return true;
}

async function requestExitProdEditor() {
  if (isProdEditorDirty()) {
    const ok = await showConfirm({
      title:       'Cambios sin guardar',
      message:     'Si sales ahora perderás los cambios que no has guardado.',
      confirmText: 'Salir sin guardar',
      cancelText:  'Seguir editando',
      icon:        'edit_off',
    });
    if (!ok) return false;
  }
  exitProdEditor(prodEditorMode === 'edit');
  return true;
}

// Abre un modal estático y registra un estado en el historial, para que el
// botón atrás de Android lo cierre sin desajustar la navegación de fondo.
function openModalNav(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.style.display = 'flex';
  el.dataset.nav = '1'; // tiene su propia entrada en el historial
  history.pushState({ view: 'staticModal', id }, '');
}
// Cierra un modal. Si se abrió con openModalNav y su entrada sigue arriba
// del historial (se cierra con la X o tocando fuera), la retira en silencio
// para que el botón atrás no tenga "pulsaciones muertas" después.
function closeModal(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.style.display = 'none';
  delete el.dataset.nav;
  popOwnModalEntry(id);
}
function popOwnModalEntry(id) {
  const st = history.state;
  if (st && st.view === 'staticModal' && st.id === id) {
    _silentPop = true;
    history.back();
  }
}

// ═══════════════════════════════════════
//   MODO OSCURO
// ═══════════════════════════════════════
function toggleTheme() {
  const isDark = document.body.classList.toggle('dark');
  try { localStorage.setItem('rubencechef-theme', isDark ? 'dark' : 'light'); } catch(e) {}
  updateThemeIcon(isDark);
}

function updateThemeIcon(isDark) {
  const btn = document.getElementById('themeBtn');
  if (btn) btn.querySelector('.material-symbols-outlined').textContent = isDark ? 'light_mode' : 'dark_mode';
  // v111 — la barra de estado del móvil acompaña al tema (antes se quedaba verde oscuro en modo claro y oscuro)
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) { const tc = { light: '#FFFFFF', dark: '#161A28' }; meta.setAttribute('content', isDark ? tc.dark : tc.light); }
}

function initTheme() {
  let saved = 'light';
  try { saved = localStorage.getItem('rubencechef-theme') || 'light'; } catch(e) {}
  const isDark = saved === 'dark';
  if (isDark) document.body.classList.add('dark');
  updateThemeIcon(isDark);
}

function openLightbox(src) {
  let lb = document.getElementById('lightbox');
  if (!lb) {
    lb = document.createElement('div');
    lb.id = 'lightbox';
    lb.className = 'lightbox-overlay';
    lb.style.display = 'none';
    lb.innerHTML = `
      <button class="lightbox-close" onclick="closeLightbox()" aria-label="Cerrar imagen">
        <span class="material-symbols-outlined">close</span>
      </button>
      <img id="lightboxImg" class="lightbox-img">`;
    lb.addEventListener('click', e => { if (e.target === lb) closeLightbox(); });
    document.body.appendChild(lb);
  }
  document.getElementById('lightboxImg').src = src;
  lb.style.display = 'flex';
  // Registrar en historial para que el botón atrás de Android lo cierre
  history.pushState({ view: 'lightbox' }, '');
}

function closeLightbox(fromBack) {
  const lb = document.getElementById('lightbox');
  if (lb) lb.style.display = 'none';
  // Cerrada con la X o tocando fuera: retirar su entrada del historial
  if (!fromBack && history.state && history.state.view === 'lightbox') {
    _silentPop = true;
    history.back();
  }
}

let toastTimer = null;
function showToast(msg) {
  document.querySelectorAll('.toast').forEach(t => t.remove());
  if (toastTimer) clearTimeout(toastTimer);
  const t = document.createElement('div');
  t.className = 'toast'; t.textContent = msg;
  document.body.appendChild(t);
  toastTimer = setTimeout(() => t.remove(), 2800);
}

// ═══════════════════════════════════════
//   INIT
// ═══════════════════════════════════════
initTheme();

// Crear el campo de búsqueda como contenteditable para evitar el autorelleno de Android
const searchInput = document.createElement('div');
searchInput.setAttribute('id', 'searchInput');
searchInput.setAttribute('contenteditable', 'true');
searchInput.setAttribute('data-placeholder', 'Buscar...');
searchInput.setAttribute('role', 'searchbox');
searchInput.className = 'search-contenteditable';
searchInput.addEventListener('input', onSearch);
// v208: Enter no hace salto de línea: cierra el teclado y deja ver la lista filtrada
searchInput.addEventListener('keydown', e => {
  if (e.key !== 'Enter') return;
  e.preventDefault();
  searchInput.blur();
  if (currentPage === 'recipes' || currentPage === 'productions') hideSearchDropdown();
});
// Pegar solo texto, en una línea
searchInput.addEventListener('paste', e => {
  e.preventDefault();
  const t = (e.clipboardData || window.clipboardData).getData('text').replace(/\s+/g, ' ').trim();
  document.execCommand('insertText', false, t);
});
document.getElementById('searchInputWrap').appendChild(searchInput);

// v208: las cajas de texto crecen solas con lo que se escribe (antes «Y lleva» y los pasos se cortaban)
function autoGrow(el) {
  if (!el || el.tagName !== 'TEXTAREA' || !el.isConnected || el.offsetParent === null) return; // oculta: se mide al mostrarse
  el.style.height = 'auto';
  el.style.height = (el.scrollHeight + 2) + 'px';
  el.style.overflowY = 'hidden';
}
document.addEventListener('input', e => autoGrow(e.target), true);
document.addEventListener('focusin', e => autoGrow(e.target), true);
new MutationObserver(muts => {
  muts.forEach(m => m.addedNodes.forEach(n => {
    if (n.nodeType !== 1) return;
    if (n.tagName === 'TEXTAREA') autoGrow(n);
    else if (n.querySelectorAll) n.querySelectorAll('textarea').forEach(autoGrow);
  }));
}).observe(document.body, { childList: true, subtree: true });

const _vEl = document.getElementById('appVersion');
if (_vEl) _vEl.textContent = APP_VERSION;
if (versionMismatch()) setTimeout(() => showToast('Aviso: index.html y js/app.js son de versiones distintas. Súbelos los dos.'), 1500);
renderRecipeSkeletons();
initAuthListener();
startApp();

// Refresco de datos en segundo plano (sustituye a la antigua recarga de la
// página cada 15 min, que cortaba la radio). Vuelve a pedir los datos a
// Supabase sin recargar nada: la radio y los timers siguen como estaban.
// Se hace cada 15 min y al volver a la app si llevaba 5 min o más fuera.
// No actúa si estás editando, escribiendo o con una ventana abierta, para no
// quitarte lo que tienes delante; lo reintenta en el siguiente ciclo.
let _lastDataRefresh = Date.now();
async function refreshDataSilently() {
  if (document.visibilityState !== 'visible') return;
  if (document.getElementById('editorPage').classList.contains('active')) return;
  if (document.getElementById('productionEditorPage').classList.contains('active')) return;
  if (document.querySelector('.modal-overlay[style*="flex"], #lightbox[style*="flex"], #groupPickerModal')) return;
  const ae = document.activeElement;
  if (ae && (ae.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName))) return;
  if (document.getElementById('authGate').style.display !== 'none') return; // pantalla de acceso abierta
  try {
    const { data: { session: cur } } = await sb.auth.getSession();
    if (!cur) { showAuthGate('La sesión ha caducado. Introduce la contraseña.'); return; }
    // v111 — La app cree que eres admin pero la sesión real ya no lo es
    // (caducó o volvió a la de cocina): con los permisos de cocina los pedidos
    // y comentarios llegarían vacíos y parecería que se han borrado. Se avisa
    // y se pide la contraseña de admin en vez de enseñar listas vacías.
    if (isAdmin && cur.user && cur.user.email !== ADMIN_EMAIL) { handleAuthError({ code: '42501' }); return; }
    const res = await Promise.all([
      sb.from('recipes').select('*').order('name'),
      sb.from('productions').select('*').order('name'),
      sb.from('recipe_productions').select('*'),
      sb.from('comments').select('*').order('created_at', { ascending: false }),
      sb.from('weights').select('*').order('name'),
      sb.from('brines').select('*').order('category'),
      sb.from('tags').select('*').order('sort_order'),
      sb.from('important_dates').select('*').order('event_date'),
      sb.from('order_items').select('*'),
      sb.from('radio_stations').select('*').order('sort_order'),
      sb.from('radio_hidden_builtin').select('*'),
      sb.from('timer_melodies').select('*').order('sort_order'),
      sb.from('app_settings').select('*').eq('key', 'default_melody').maybeSingle(),
      sb.from('app_settings').select('*').eq('key', 'events_window_days').maybeSingle(),
      sb.from('app_settings').select('*').eq('key', 'show_fuera_carta').maybeSingle(),
      sb.from('app_settings').select('*').eq('key', 'alerg_pdf_full').maybeSingle(),
    ]);
    // Si algo falla (sin cobertura, tabla inexistente...), no se toca nada.
    if (res.slice(0, 7).some(r => r.error)) return;
    // Con permisos denegados la base de datos no da error: devuelve listas vacías. Si de golpe
    // no hay ni platos ni producciones teniéndolos, es un bloqueo, no un borrado: no se toca nada.
    if ((recipes.length || productions.length) && !(res[0].data || []).length && !(res[1].data || []).length) return;
    // Por si mientras tanto has empezado a editar algo
    if (document.getElementById('editorPage').classList.contains('active') ||
        document.getElementById('productionEditorPage').classList.contains('active')) return;
    recipes               = (res[0].data || []).map(normalizeItem);
    productions           = (res[1].data || []).map(normalizeItem);
    recipeProductions     = res[2].data || [];
    comments              = res[3].data || [];
    weights               = res[4].data || [];
    brines                = res[5].data || [];
    tags                  = res[6].data || [];
    if (!res[7].error)  importantDates        = res[7].data || [];
    if (!res[8].error)  { orderItems = res[8].data || []; rebuildOrderState(); }
    if (!res[9].error)  customStations        = res[9].data || [];
    if (!res[10].error) hiddenBuiltinStations = (res[10].data || []).map(r => r.id);
    // La biblioteca de melodías no depende de ningún interruptor: si se ha añadido, borrado o
    // cambiado la predeterminada desde otro dispositivo, esto lo recoge aquí, sin recargar la página.
    if (!res[11].error) {
      const nowIds = new Set((res[11].data || []).map(m => m.id));
      melodyTonesLoaded.forEach(id => { if (!nowIds.has(id)) { melodyTonesLoaded.delete(id); if (typeof setMelodyTone === 'function') setMelodyTone(id, null); } });
      melodies = res[11].data || [];
      loadAllMelodyTones();
    }
    if (!res[12].error) melodyDefaultId = (res[12].data && res[12].data.value) || '1';
    if (!res[13].error && res[13].data) eventsWindowDays = parseInt(res[13].data.value, 10) || 5;
    if (!res[14].error) fueraCartaVisible = !!(res[14].data && res[14].data.value === '1');
    if (!res[15].error) cartaMejorada = !!(res[15].data && res[15].data.value === '1');
    if (isAdmin) loadBackupStamp(); // por si la copia se ha hecho desde otro dispositivo
    applyMelodyOptions();
    _lastDataRefresh = Date.now();

    // Repintar lo que se esté viendo
    const active = (document.querySelector('.page.active') || {}).id;
    if (active === 'recipesPage') renderRecipes();
    else if (active === 'productionsPage') renderProductions();
    else if (active === 'fichasPage') renderFichas();
    else if (active === 'adminPage') renderAdmin();
    else if (active === 'detailPage' && recipes.some(r => r.id === currentRecipeId)) renderRecipeDetail();
    else if (active === 'productionDetailPage' && productions.some(p => p.id === currentProdId)) renderProdDetail(currentPage);
    renderEventsButton();
    updateBadges();
    if (typeof renderRadio === 'function') renderRadio();
  } catch (e) { console.warn('Refresco en segundo plano fallido:', e?.message || e); }
}
setInterval(refreshDataSilently, 15 * 60 * 1000);
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && Date.now() - _lastDataRefresh > 5 * 60 * 1000) refreshDataSilently();
});

// Botón atrás de Android
// Historial: si la entrada actual es la de un modal que ya no está abierto
// (p. ej. la Radio se minimizó al cambiar de pestaña), la siguiente
// navegación la sustituye en vez de apilarse encima. Así no quedan
// entradas huérfanas que obliguen a pulsar "atrás" varias veces.
let _silentPop = false;
let _histCur   = null; // estado de la entrada en la que estamos
(function () {
  const origPush    = history.pushState.bind(history);
  const origReplace = history.replaceState.bind(history);
  history.pushState = function (state, title, url) {
    const cur = history.state;
    if (cur && cur.view === 'staticModal') {
      const el = document.getElementById(cur.id);
      if (!el || el.style.display !== 'flex') { _histCur = state; return origReplace(state, title, url); }
    }
    _histCur = state;
    return origPush(state, title, url);
  };
  history.replaceState = function (state, title, url) {
    _histCur = state;
    return origReplace(state, title, url);
  };
})();
history.pushState({ view: 'home' }, '');

// Avisar al cerrar/recargar la app si hay cambios sin guardar en un editor
window.addEventListener('beforeunload', (e) => {
  const editingRecipe = document.getElementById('editorPage').classList.contains('active') && isRecipeEditorDirty();
  const editingProd   = document.getElementById('productionEditorPage').classList.contains('active') && isProdEditorDirty();
  if (editingRecipe || editingProd) {
    e.preventDefault();
    e.returnValue = '';
  }
});

window.addEventListener('popstate', (e) => {
  // Retirada silenciosa de la entrada de un modal cerrado con la X
  if (_silentPop) { _silentPop = false; _histCur = e.state; return; }
  const leaving = _histCur;  // entrada de la que venimos (la que el "atrás" acaba de consumir)
  _histCur = e.state;
  const state = e.state;

  // 1a) Cerrar el lightbox si está abierto (B1 — tiene su propio estado en historial)
  //     (popstate entrega la entrada a la que se llega: si la foto está
  //     abierta, el "atrás" acaba de consumir su entrada; solo hay que cerrarla)
  const lbOpen = document.getElementById('lightbox');
  if (lbOpen && lbOpen.style.display === 'flex') {
    closeLightbox(true);
    return;
  }
  if (state && state.view === 'lightbox') { history.back(); return; } // entrada huérfana

  // 1b) Cerrar el groupPickerModal si está abierto (B2 — no registraba estado)
  const gp = document.getElementById('groupPickerModal');
  if (gp) { closeGroupPicker(); history.pushState(leaving || { view: 'modal' }, ''); return; }

  // 1c) Cerrar modales estáticos (comentar, peso, salmuera, vincular) que
  //     registraron su estado 'staticModal' al abrirse. El atrás ya consumió
  //     ese estado, así que solo cerramos: no re-empujamos historial.
  //     Nota: popstate entrega la entrada a la que se LLEGA, no la que se
  //     abandona. Aterrizar en una entrada 'staticModal' cuyo modal ya está
  //     cerrado significa que es una entrada huérfana: se salta.
  if (state && state.view === 'staticModal') {
    const m = document.getElementById(state.id);
    const isOpen = m && m.style.display === 'flex';
    const anyOpen = document.querySelector('.modal-overlay[style*="flex"]');
    if (!isOpen && !anyOpen) { history.back(); return; }  // huérfana y nada que cerrar: saltarla
    if (isOpen) return;                                     // seguimos "dentro" de ese modal
    // si hay otro modal abierto, lo gestiona el paso 1d
  }

  // 1d) Hay un modal abierto: el "atrás" lo cierra.
  const openModal = document.querySelector('.modal-overlay[style*="flex"]');
  if (openModal) {
    // El timer no se puede cerrar con "atrás" mientras suena: hay que pulsar Detener.
    if (openModal.id === 'timerModal' && typeof timerIsRinging === 'function' && timerIsRinging()) {
      history.pushState(leaving || { view: 'staticModal', id: 'timerModal' }, '');
      return;
    }
    // Modales con entrada propia: el "atrás" ya la consumió, solo se cierran.
    if (openModal.dataset.nav === '1') {
      openModal.style.display = 'none';
      delete openModal.dataset.nav;
      if (openModal.id === 'timerModal' && typeof timerNavRestore === 'function') timerNavRestore();
      return;
    }
    // Modales dinámicos (login, confirmación) sin entrada propia: el "atrás"
    // consumió la entrada de la vista actual, así que se restaura.
    if (openModal.id === 'loginModal') closeLoginModal();
    else if (openModal.id === 'confirmModal' && _confirmResolve) _confirmResolve(); // cancela el diálogo
    else openModal.style.display = 'none';
    history.pushState(leaving || { view: 'modal' }, '');
    return;
  }

  // 2) Si hay un editor abierto, SIEMPRE pasar primero por el aviso de
  //    cambios sin guardar, sin importar a qué vista íbamos a volver.
  //    Esto evita perder cambios al pulsar atrás desde un editor abierto
  //    desde dentro de un detalle (no solo desde la lista).
  if (document.getElementById('editorPage').classList.contains('active')) {
    requestExitRecipeEditor().then(exited => { if (!exited) history.pushState({ view: 'editor' }, ''); });
    return;
  }
  if (document.getElementById('productionEditorPage').classList.contains('active')) {
    requestExitProdEditor().then(exited => { if (!exited) history.pushState({ view: 'editor' }, ''); });
    return;
  }

  // 3) Restaurar la vista concreta a la que aterrizamos, según su marcador.
  if (state && state.view === 'tab') {
    showPage(state.page, null, true);
    return;
  }

  if (state && state.view === 'recipeDetail') {
    restoreRecipeDetail(state.id);
    return;
  }

  if (state && state.view === 'prodDetail') {
    restoreProdDetail(state.id, state.fromPage, state.fromRecipe);
    return;
  }


  // 4) Por defecto (estado nulo o 'home'): pestaña Platos, el punto de partida.
  showPage('recipes', null, true);
  history.pushState({ view: 'home' }, '');
});

// ═══════════════════════════════════════
//   FLECHA "VOLVER" SIEMPRE A MANO (detalle de plato y de producción)
//   Cuando la flecha de arriba sale de la pantalla al bajar, aparece una
//   pequeña flecha flotante bajo la barra superior que hace lo mismo.
//   El resto de la página no cambia.
// ═══════════════════════════════════════
(function () {
  const fb = document.createElement('button');
  fb.id = 'floatBackBtn';
  fb.className = 'float-back-btn';
  fb.setAttribute('aria-label', 'Volver');
  fb.innerHTML = '<span class="material-symbols-outlined">arrow_back</span>';
  fb.onclick = () => {
    const orig = document.querySelector('#detailPage.active .back-btn, #productionDetailPage.active .back-btn');
    if (orig) orig.click();
  };
  document.body.appendChild(fb);

  let ticking = false, lastY = 0, goingUp = true;
  function update() {
    ticking = false;
    // v210: solo se enseña al subir (o al parar arriba), para no tapar el texto mientras se lee bajando
    const y = window.scrollY || document.body.scrollTop || 0;
    if (Math.abs(y - lastY) > 6) { goingUp = y < lastY; lastY = y; }
    const orig = document.querySelector('#detailPage.active .back-btn, #productionDetailPage.active .back-btn');
    const topbar = document.querySelector('.topbar');
    const barBottom = topbar ? topbar.getBoundingClientRect().bottom : 0;
    const show = !!orig && orig.getBoundingClientRect().bottom < barBottom + 4 && goingUp;
    if (show) fb.style.top = (barBottom + 10) + 'px';
    fb.classList.toggle('show', show);
  }
  const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
  // La página hace scroll en <body> (no en window): se escucha en captura para pillarlo
  document.addEventListener('scroll', onScroll, { passive: true, capture: true });
  window.addEventListener('resize', onScroll);
  window.updateFloatBack = onScroll; // al cambiar de página se vuelve a comprobar
})();
