/* ===== LINKIA – "base de datos" local (localStorage) =====
   Todo el sitio es estático. Los datos viven en el navegador.
   Para producción con base de datos real, reemplazar solo este archivo por llamadas a una API. */
const L = {};
(function () {
  const K = 'linkia_db_v2', SK = 'linkia_session';
  const hash = s => { let h = 5381; for (const c of String(s)) h = ((h << 5) + h + c.charCodeAt(0)) >>> 0; return 'h' + h; };
  const rnd = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
  L.esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  L.uid = () => Math.random().toString(36).slice(2, 10);
  L.emoji = (e, a, b) => 'data:image/svg+xml;utf8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="400" height="400" fill="url(#g)"/><text x="200" y="260" font-size="180" text-anchor="middle">${e}</text></svg>`);
  L.slugify = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'mi-negocio';

  L.TEMPLATES = {
    clasica: { name: 'Clásica', bg: '#F2F2F2', text: '#1E2340', card: '#ffffff' },
    noche: { name: 'Noche', bg: '#1E2340', text: '#ffffff', card: '#2b3157' },
    lavanda: { name: 'Lavanda', bg: 'linear-gradient(160deg,#9879D9,#D996A7)', text: '#ffffff', card: 'rgba(255,255,255,.25)' },
    cuarzo: { name: 'Cuarzo', bg: '#fbeff2', text: '#1E2340', card: '#ffffff' },
    margaritas: { name: 'Margaritas', bg: '#F3DC99', img: 'img/tpl-margaritas.jpg', text: '#1E2340', card: 'rgba(255,255,255,.88)' },
    rayos: { name: 'Rayos', bg: '#7690BA', img: 'img/tpl-rayos.jpg', text: '#ffffff', card: 'rgba(30,35,64,.42)' },
    brisa: { name: 'Brisa', bg: '#7D94BF', img: 'img/tpl-brisa.jpg', text: '#ffffff', card: 'rgba(30,35,64,.35)' },
    marmol: { name: 'Mármol', bg: '#1F2430', img: 'img/tpl-marmol.jpg', text: '#ffffff', card: 'rgba(255,255,255,.10)' }
  };
  L.PALETTE = ['#7E55D9', '#9879D9', '#D996A7', '#1E2340', '#2e9d6a'];
  L.FONTS = { 'Moderna': "'Segoe UI',Inter,Arial,sans-serif", 'Elegante': "Georgia,'Times New Roman',serif", 'Redondeada': "'Trebuchet MS',Verdana,sans-serif", 'Bootzy': "'Bootzy','Segoe UI',sans-serif", 'Stabilo': "'Stabilo','Segoe UI',sans-serif", 'Vilone': "'Vilone','Segoe UI',sans-serif", 'Técnica': "'Consolas','Courier New',monospace" };
  L.ICONS = { '🔗': 'Enlace', '🛍️': 'Tienda', '📍': 'Ubicación', '📞': 'Llamar', '🎂': 'Pedidos', '📖': 'Catálogo', '⭐': 'Destacado', '🎁': 'Ofertas' };
  L.COUNTRIES = [
    ['593','🇪🇨 Ecuador'],['54','🇦🇷 Argentina'],['591','🇧🇴 Bolivia'],['55','🇧🇷 Brasil'],['56','🇨🇱 Chile'],
    ['57','🇨🇴 Colombia'],['506','🇨🇷 Costa Rica'],['53','🇨🇺 Cuba'],['503','🇸🇻 El Salvador'],['34','🇪🇸 España'],
    ['1','🇺🇸 Estados Unidos / Canadá'],['502','🇬🇹 Guatemala'],['504','🇭🇳 Honduras'],['52','🇲🇽 México'],
    ['505','🇳🇮 Nicaragua'],['507','🇵🇦 Panamá'],['595','🇵🇾 Paraguay'],['51','🇵🇪 Perú'],['1787','🇵🇷 Puerto Rico'],
    ['1809','🇩🇴 Rep. Dominicana'],['598','🇺🇾 Uruguay'],['58','🇻🇪 Venezuela'],
    ['93','🇦🇫 Afganistán'],['355','🇦🇱 Albania'],['49','🇩🇪 Alemania'],['376','🇦🇩 Andorra'],['244','🇦🇴 Angola'],
    ['966','🇸🇦 Arabia Saudita'],['213','🇩🇿 Argelia'],['374','🇦🇲 Armenia'],['61','🇦🇺 Australia'],['43','🇦🇹 Austria'],
    ['994','🇦🇿 Azerbaiyán'],['880','🇧🇩 Bangladés'],['32','🇧🇪 Bélgica'],['501','🇧🇿 Belice'],['375','🇧🇾 Bielorrusia'],
    ['387','🇧🇦 Bosnia'],['267','🇧🇼 Botsuana'],['359','🇧🇬 Bulgaria'],['226','🇧🇫 Burkina Faso'],['257','🇧🇮 Burundi'],
    ['855','🇰🇭 Camboya'],['237','🇨🇲 Camerún'],['974','🇶🇦 Catar'],['235','🇹🇩 Chad'],['86','🇨🇳 China'],
    ['357','🇨🇾 Chipre'],['269','🇰🇲 Comoras'],['242','🇨🇬 Congo'],['82','🇰🇷 Corea del Sur'],['850','🇰🇵 Corea del Norte'],
    ['225','🇨🇮 Costa de Marfil'],['385','🇭🇷 Croacia'],['45','🇩🇰 Dinamarca'],['20','🇪🇬 Egipto'],
    ['971','🇦🇪 Emiratos Árabes'],['291','🇪🇷 Eritrea'],['421','🇸🇰 Eslovaquia'],['386','🇸🇮 Eslovenia'],
    ['372','🇪🇪 Estonia'],['251','🇪🇹 Etiopía'],['63','🇵🇭 Filipinas'],['358','🇫🇮 Finlandia'],['33','🇫🇷 Francia'],
    ['241','🇬🇦 Gabón'],['220','🇬🇲 Gambia'],['995','🇬🇪 Georgia'],['233','🇬🇭 Ghana'],['30','🇬🇷 Grecia'],
    ['224','🇬🇳 Guinea'],['592','🇬🇾 Guyana'],['509','🇭🇹 Haití'],['36','🇭🇺 Hungría'],['91','🇮🇳 India'],
    ['62','🇮🇩 Indonesia'],['964','🇮🇶 Irak'],['98','🇮🇷 Irán'],['353','🇮🇪 Irlanda'],['354','🇮🇸 Islandia'],
    ['972','🇮🇱 Israel'],['39','🇮🇹 Italia'],['1876','🇯🇲 Jamaica'],['81','🇯🇵 Japón'],['962','🇯🇴 Jordania'],
    ['7','🇷🇺 Rusia / Kazajistán'],['254','🇰🇪 Kenia'],['996','🇰🇬 Kirguistán'],['965','🇰🇼 Kuwait'],['856','🇱🇦 Laos'],
    ['371','🇱🇻 Letonia'],['961','🇱🇧 Líbano'],['231','🇱🇷 Liberia'],['218','🇱🇾 Libia'],['423','🇱🇮 Liechtenstein'],
    ['370','🇱🇹 Lituania'],['352','🇱🇺 Luxemburgo'],['389','🇲🇰 Macedonia'],['261','🇲🇬 Madagascar'],['60','🇲🇾 Malasia'],
    ['265','🇲🇼 Malaui'],['960','🇲🇻 Maldivas'],['223','🇲🇱 Malí'],['356','🇲🇹 Malta'],['212','🇲🇦 Marruecos'],
    ['230','🇲🇺 Mauricio'],['222','🇲🇷 Mauritania'],['373','🇲🇩 Moldavia'],['377','🇲🇨 Mónaco'],['976','🇲🇳 Mongolia'],
    ['382','🇲🇪 Montenegro'],['258','🇲🇿 Mozambique'],['95','🇲🇲 Myanmar'],['264','🇳🇦 Namibia'],['977','🇳🇵 Nepal'],
    ['227','🇳🇪 Níger'],['234','🇳🇬 Nigeria'],['47','🇳🇴 Noruega'],['64','🇳🇿 Nueva Zelanda'],['968','🇴🇲 Omán'],
    ['31','🇳🇱 Países Bajos'],['92','🇵🇰 Pakistán'],['970','🇵🇸 Palestina'],['675','🇵🇬 Papúa N. Guinea'],
    ['48','🇵🇱 Polonia'],['351','🇵🇹 Portugal'],['44','🇬🇧 Reino Unido'],['420','🇨🇿 Rep. Checa'],
    ['250','🇷🇼 Ruanda'],['40','🇷🇴 Rumania'],['221','🇸🇳 Senegal'],['381','🇷🇸 Serbia'],['65','🇸🇬 Singapur'],
    ['963','🇸🇾 Siria'],['252','🇸🇴 Somalia'],['94','🇱🇰 Sri Lanka'],['27','🇿🇦 Sudáfrica'],['249','🇸🇩 Sudán'],
    ['46','🇸🇪 Suecia'],['41','🇨🇭 Suiza'],['597','🇸🇷 Surinam'],['66','🇹🇭 Tailandia'],['886','🇹🇼 Taiwán'],
    ['255','🇹🇿 Tanzania'],['992','🇹🇯 Tayikistán'],['228','🇹🇬 Togo'],['1868','🇹🇹 Trinidad y Tobago'],
    ['216','🇹🇳 Túnez'],['993','🇹🇲 Turkmenistán'],['90','🇹🇷 Turquía'],['380','🇺🇦 Ucrania'],['256','🇺🇬 Uganda'],
    ['998','🇺🇿 Uzbekistán'],['84','🇻🇳 Vietnam'],['967','🇾🇪 Yemen'],['260','🇿🇲 Zambia'],['263','🇿🇼 Zimbabue']
  ];
  const svg = (b, extra = '') => `<svg viewBox="0 0 24 24" aria-hidden="true" ${extra}>${b}</svg>`;
  L.NET_NAMES = { instagram: 'Instagram', facebook: 'Facebook', tiktok: 'TikTok', youtube: 'YouTube', whatsapp: 'WhatsApp', x: 'X', linkedin: 'LinkedIn' };
  L.NETS = {
    instagram: svg('<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4.2"/><circle cx="17.5" cy="6.5" r="1.2" fill="currentColor" stroke="none"/>', 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"'),
    facebook: svg('<path fill="currentColor" d="M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4v-8.5z"/>'),
    tiktok: svg('<path fill="currentColor" d="M19.59 6.69a4.83 4.83 0 01-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 01-2.88 2.5 2.89 2.89 0 01-2.89-2.89 2.89 2.89 0 012.89-2.89c.28 0 .54.04.79.1V9.01a6.27 6.27 0 00-.79-.05 6.34 6.34 0 00-6.34 6.34 6.34 6.34 0 006.34 6.34 6.34 6.34 0 006.34-6.34V8.69a8.18 8.18 0 004.78 1.52V6.76a4.85 4.85 0 01-1.02-.07z"/>'),
    youtube: svg('<path fill="currentColor" d="M21.58 7.19a2.75 2.75 0 00-1.94-1.95C17.93 4.75 12 4.75 12 4.75s-5.93 0-7.64.49A2.75 2.75 0 002.42 7.2 28.9 28.9 0 002 12a28.9 28.9 0 00.42 4.81 2.75 2.75 0 001.94 1.95c1.71.49 7.64.49 7.64.49s5.93 0 7.64-.49a2.75 2.75 0 001.94-1.95A28.9 28.9 0 0022 12a28.9 28.9 0 00-.42-4.81zM10 15.1V8.9L15.4 12 10 15.1z"/>'),
    whatsapp: svg('<path fill="currentColor" d="M12.04 2a9.94 9.94 0 00-8.57 14.94L2 22l5.2-1.36A9.94 9.94 0 1012.04 2zm5.77 14.06c-.24.68-1.4 1.3-1.94 1.38-.5.08-1.13.11-1.82-.11-.42-.13-.96-.31-1.65-.61-2.9-1.25-4.79-4.18-4.94-4.38-.14-.2-1.18-1.57-1.18-3s.75-2.12 1.02-2.41c.27-.29.59-.36.79-.36h.57c.18 0 .43-.07.67.51.24.59.84 2.04.91 2.19.07.15.12.32.02.52-.1.2-.15.32-.29.49-.15.17-.31.38-.44.51-.14.15-.3.31-.13.6.17.3.76 1.25 1.63 2.02 1.12 1 2.06 1.31 2.36 1.46.3.15.47.12.64-.07.18-.2.74-.86.94-1.16.2-.29.4-.24.67-.15.27.1 1.73.82 2.03.96.3.15.49.22.57.34.07.13.07.72-.17 1.4z"/>'),
    x: svg('<path fill="currentColor" d="M18.24 2.25h3.31l-7.23 8.26 8.5 11.24h-6.65l-5.21-6.81-5.96 6.81H1.69l7.73-8.84L1.25 2.25h6.82l4.71 6.23 5.46-6.23zm-1.16 17.52h1.83L7.08 4.13H5.11l11.97 15.64z"/>'),
    linkedin: svg('<path fill="currentColor" d="M6.94 8.5H3.56V19.5h3.38V8.5zM5.25 3.5a1.96 1.96 0 100 3.92 1.96 1.96 0 000-3.92zM20.44 13.02c0-3.03-1.62-4.77-4.24-4.77-1.95 0-2.83 1.07-3.32 1.83V8.5H9.5c.04.99 0 11 0 11h3.38v-6.14c0-.33.02-.66.12-.9.26-.66.86-1.34 1.86-1.34 1.31 0 1.84 1 1.84 2.47V19.5h3.74v-6.48z"/>')
  };
  L.CATS = [
    ['💻', 'Tecnología y Digital', 'noche', ['noche', 'marmol', 'rayos', 'clasica']],
    ['👗', 'Moda y Accesorios', 'cuarzo', ['cuarzo', 'margaritas', 'lavanda', 'marmol']],
    ['💄', 'Belleza y Cuidado Personal', 'lavanda', ['lavanda', 'cuarzo', 'margaritas', 'brisa']],
    ['🏡', 'Hogar y Decoración', 'clasica', ['margaritas', 'clasica', 'brisa', 'cuarzo']],
    ['🧸', 'Entretenimiento y Juguetes', 'lavanda', ['rayos', 'brisa', 'lavanda', 'margaritas']],
    ['✨', 'Otro', 'clasica', ['clasica', 'lavanda', 'noche', 'margaritas']]
  ];

  L.defaultContent = (name) => ({
    name, tagline: 'Emprendimiento del suroeste de Guayaquil', about: 'Cuéntales a tus clientes quién eres y qué haces.',
    whatsapp: '', email: '', address: 'Guayaquil, Ecuador', logo: '', banner: '',
    theme: { template: 'clasica', color: '#7E55D9', font: 'Moderna', radius: 'round', shadow: 'on', bgImage: '' },
    blocks: [['banner', 1], ['links', 1], ['socials', 1], ['products', 1], ['contact', 1], ['gallery', 0], ['video', 0], ['spacer', 0]].map(([type, v]) => ({ type, visible: !!v })),
    links: [], socials: [], gallery: [], videos: [], spacerH: 30
  });

  function seed() {
    const uid = 'u1';
    const content = L.defaultContent('Dulce Encanto');
    Object.assign(content, {
      tagline: 'Repostería artesanal 🧁 Suroeste de Guayaquil', about: 'En Dulce Encanto elaboramos tortas, cupcakes y postres a pedido con ingredientes frescos y mucho cariño. Hacemos entregas en el suroeste de Guayaquil. ¡Endulzamos tus momentos especiales!',
      whatsapp: '593990000000', email: 'dulce@linkia.test', address: 'Cdla. Guayacanes, Suroeste de Guayaquil',
      links: [{ id: 'l1', title: 'Haz tu pedido por WhatsApp', url: 'https://wa.me/593990000000', icon: '🎂' }, { id: 'l2', title: 'Nuestro catálogo completo', url: '#', icon: '📖' }, { id: 'l3', title: 'Ubicación en Google Maps', url: 'https://maps.google.com', icon: '📍' }, { id: 'l4', title: 'Promociones del mes', url: '#', icon: '🎁' }],
      socials: [{ net: 'instagram', url: 'https://instagram.com' }, { net: 'facebook', url: 'https://facebook.com' }, { net: 'tiktok', url: 'https://tiktok.com' }],
      gallery: [L.emoji('🧁', '#D996A7', '#9879D9'), L.emoji('🍰', '#9879D9', '#7E55D9'), L.emoji('🍩', '#F2F2F2', '#D996A7')]
    });
    content.blocks.find(b => b.type === 'gallery').visible = true;
    content.theme.template = 'lavanda';
    const P = [['Torta de chocolate', 18, '🍫', 'Bizcocho húmedo con ganache. 8 porciones.'], ['Cupcakes x6', 9, '🧁', 'Vainilla y frutilla con buttercream.'], ['Cheesecake de maracuyá', 22, '🍰', 'Base de galleta y cobertura de fruta.'], ['Donas glaseadas x6', 7.5, '🍩', 'Surtido de sabores artesanales.'], ['Brownies x8', 10, '🍪', 'Intensos, con nueces opcionales.'], ['Alfajores x12', 8, '🥮', 'Rellenos de manjar casero.'], ['Torta tres leches', 20, '🎂', 'Clásica, suave y cremosa.']];
    const cols = [['#D996A7', '#9879D9'], ['#9879D9', '#7E55D9'], ['#F2F2F2', '#D996A7']];
    const products = P.map((p, i) => ({ id: 'p' + i, uid, name: p[0], price: p[1], desc: p[3], img: L.emoji(p[2], ...cols[i % 3]), active: true }));
    const events = [], devs = ['movil', 'movil', 'movil', 'movil', 'movil', 'movil', 'movil', 'escritorio', 'escritorio', 'tablet'];
    const refs = content.links.map(l => l.title), now = Date.now();
    for (let d = 59; d >= 0; d--) {
      const n = rnd(60, 140) + (60 - d) * 2;
      for (let i = 0; i < n; i++) {
        const t = now - d * 864e5 - rnd(0, 86e6), dev = devs[rnd(0, 9)];
        events.push({ t, type: 'visita', dev: Math.random() < .68 ? 'movil' : dev, ref: 'Perfil' });
        if (Math.random() < .55) events.push({ t: t + 3e4, type: 'clic', dev, ref: refs[rnd(0, 3)] });
        if (Math.random() < .18) events.push({ t: t + 1e3, type: 'qr', dev, ref: 'Código QR' });
        if (Math.random() < .25) events.push({ t: t + 6e4, type: 'whatsapp', dev, ref: P[rnd(0, 6)][0] });
        if (Math.random() < .12) events.push({ t: t + 9e4, type: 'seguidor', dev, ref: 'Nuevo seguidor' });
      }
    }
    events.sort((a, b) => b.t - a.t);
    return {
      users: [{ id: uid, nombres: 'Dulce', apellidos: 'Encanto', email: 'dulce@linkia.test', pass: hash('Linkia123!'), status: 'activo', token: '', avatar: '', theme: 'claro', notif: { resumen: true, pedidos: true, novedades: false }, onboarded: true, prefs: { cats: ['Hogar y Decoración'], other: '' } }],
      pages: { [uid]: { uid, slug: 'dulce-encanto', draft: content, published: JSON.parse(JSON.stringify(content)) } },
      products, events, resets: [], qr: { [uid]: { color: '#1E2340', style: 'rounded', size: 320 } }
    };
  }
  L.seedPage = () => seed().pages.u1.draft;
  L.seedProducts = () => seed().products;

  // ---- Capa de servidor (PHP + MySQL en api/index.php) ----
  // localStorage solo actua como cache de trabajo del usuario con sesion; la fuente de verdad es MySQL.
  const API = (location.protocol.startsWith('http') ? '/' : '') + 'api/index.php';
  const emptyDb = () => ({ users: [], pages: {}, products: [], events: [], resets: [], qr: {} });
  const call = async (a, data, qs, keepalive) => {
    try {
      const r = await fetch(API + '?a=' + a + (qs || ''), { method: data ? 'POST' : 'GET', credentials: 'same-origin', keepalive: !!keepalive, headers: data ? { 'Content-Type': 'application/json' } : {}, body: data ? JSON.stringify(data) : undefined });
      const j = await r.json().catch(() => ({ err: 'Respuesta inválida del servidor.' }));
      if (r.status === 401) j.auth = false;
      return j;
    } catch (e) { return { err: 'No se pudo conectar con el servidor.' }; }
  };
  L.call = call;
  L.db = () => { let d = null; try { d = JSON.parse(localStorage.getItem(K)); } catch (e) { } return d || emptyDb(); };
  L.hydrate = s => {
    const id = s.user.id;
    localStorage.setItem(K, JSON.stringify({ users: [s.user], pages: { [id]: s.page }, products: s.products, events: s.events, resets: [], qr: { [id]: s.qr } }));
    localStorage.setItem(SK, id);
  };
  let timer = null;
  const push = (keepalive) => {
    timer = null;
    const u = L.cur(); if (!u) return Promise.resolve(); const d = L.db();
    return call('sync', { user: u, page: d.pages[u.id], products: d.products.filter(p => p.uid === u.id), qr: d.qr[u.id] }, '', keepalive).then(r => { if (r && r.err && r.err !== 'auth') L.toast && L.toast(r.err); return r; });
  };
  L.save = d => {
    try { localStorage.setItem(K, JSON.stringify(d)); } catch (e) { alert('Almacenamiento lleno: usa imágenes más pequeñas.'); }
    if (!timer) timer = setTimeout(() => push(false), 700);
  };
  addEventListener('pagehide', () => { if (timer) { clearTimeout(timer); push(true); } });
  L.reset = () => { localStorage.removeItem(K); localStorage.removeItem(SK); };

  // ---- Auth ----
  L.cur = () => { const id = localStorage.getItem(SK); return id ? L.db().users.find(u => u.id === id) : null; };
  L.require = () => {
    const u = L.cur(); if (!u) { location.href = 'login'; throw new Error('auth'); }
    call('me').then(r => { // valida la sesion y refresca estadisticas
      if (r.auth === false) { L.reset(); location.href = 'login'; }
      else if (r.state) { const d = L.db(); d.events = r.state.events; localStorage.setItem(K, JSON.stringify(d)); }
    });
    return u;
  };
  L.login = async (email, pass) => {
    const r = await call('login', { email, pass });
    if (r.err) return { err: r.err, unverified: !!r.unverified };
    L.hydrate(r.state); return { user: r.state.user };
  };
  L.googleLogin = async credential => {
    const r = await call('google', { credential });
    if (r.err) return { err: r.err };
    L.hydrate(r.state); return { user: r.state.user };
  };
  L.initGoogle = (el, errEl) => {
    if (!el) return;
    const render = () => {
      if (!window.google || !google.accounts) return;
      google.accounts.id.initialize({
        client_id: '754521705371-gh2uk0f22600s3s6opo6cjjopet607eg.apps.googleusercontent.com',
        callback: async res => {
          const r = await L.googleLogin(res.credential);
          if (r.err) { if (errEl) errEl.textContent = r.err; return; }
          location.href = r.user.onboarded ? 'inicio' : 'onboarding';
        }
      });
      const w = Math.min(400, Math.round(el.getBoundingClientRect().width) || 380);
      google.accounts.id.renderButton(el, { theme: 'outline', size: 'large', shape: 'pill', width: w, text: 'continue_with', locale: 'es' });
    };
    if (window.google && google.accounts) return render();
    const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true; s.onload = render; document.head.appendChild(s);
  };
  L.logout = async () => { if (timer) { clearTimeout(timer); await push(false); } await call('logout', {}); L.reset(); location.href = '/'; };
  L.register = async ({ nombres, apellidos, email, pass }) => {
    const r = await call('register', { nombres, apellidos, email, pass });
    return r.err ? { err: r.err } : { token: r.token || '' };
  };
  L.resend = async email => await call('resend', { email });
  L.activate = async t => { const r = await call('activate', { token: t }); if (!r.ok) return false; L.hydrate(r.state); return true; };
  L.requestReset = async email => await call('reset_request', { email });
  L.validReset = async t => !!(await call('reset_valid', { token: t })).ok;
  L.resetPass = async (t, pass) => !!(await call('reset_do', { token: t, pass })).ok;
  L.changePass = async (actual, nueva) => { const r = await call('changepass', { actual, nueva }); return r.err ? { err: r.err } : { ok: true }; };
  L.aiImprove = async (type, text, ctx) => await call('ai_improve', { type, text, ctx });
  L.pw = p => {
    const c = { len: p.length >= 8, up: /[A-Z]/.test(p), num: /\d/.test(p), sym: /[^A-Za-z0-9]/.test(p) };
    return { c, score: Object.values(c).filter(Boolean).length };
  };
  L.updateUser = (uid, patch) => { const d = L.db(); Object.assign(d.users.find(u => u.id === uid), patch); L.save(d); };

  // ---- Datos ----
  L.page = uid => L.db().pages[uid];
  L.pageBySlug = async s => { const r = await call('public', null, '&u=' + encodeURIComponent(s)); return r.page ? Object.assign(r.page, { products: r.products }) : null; };
  L.savePage = (uid, patch) => { const d = L.db(); Object.assign(d.pages[uid], patch); L.save(d); };
  L.products = (uid) => L.db().products.filter(p => p.uid === uid);
  L.saveProducts = (uid, list) => { const d = L.db(); d.products = d.products.filter(p => p.uid !== uid).concat(list); L.save(d); };
  L.events = uid => L.db().events;
  L.device = () => innerWidth < 700 ? 'movil' : innerWidth < 1100 ? 'tablet' : 'escritorio';
  L.trackSlug = ''; L.track = (type, ref) => { if (L.trackSlug) call('track', { slug: L.trackSlug, type, dev: L.device(), ref: ref || '' }); };
  L.publicUrl = slug => location.protocol.startsWith('http') ? location.origin + '/u/' + slug : location.href.split('?')[0].split('#')[0].replace(/[^\/]*$/, '') + 'perfil.html?u=' + slug;
  L.wa = (num, text) => 'https://wa.me/' + String(num || '').replace(/\D/g, '') + '?text=' + encodeURIComponent(text);
  L.readImg = (file, max, cb) => {
    const fr = new FileReader();
    fr.onload = () => { const im = new Image(); im.onload = () => { const s = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = im.width * s; c.height = im.height * s; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); cb(c.toDataURL('image/jpeg', .82)); }; im.src = fr.result; };
    fr.readAsDataURL(file);
  };
})();