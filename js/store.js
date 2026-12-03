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
    cuarzo: { name: 'Cuarzo', bg: '#fbeff2', text: '#1E2340', card: '#ffffff' }
  };
  L.PALETTE = ['#7E55D9', '#9879D9', '#D996A7', '#1E2340', '#2e9d6a'];
  L.FONTS = { 'Moderna': "'Segoe UI',Inter,Arial,sans-serif", 'Elegante': "Georgia,'Times New Roman',serif", 'Redondeada': "'Trebuchet MS',Verdana,sans-serif", 'Bootzy': "'Bootzy','Segoe UI',sans-serif", 'Técnica': "'Consolas','Courier New',monospace" };
  L.ICONS = { '🔗': 'Enlace', '🛍️': 'Tienda', '📍': 'Ubicación', '📞': 'Llamar', '🎂': 'Pedidos', '📖': 'Catálogo', '⭐': 'Destacado', '🎁': 'Ofertas' };
  L.NETS = { instagram: 'IG', facebook: 'FB', tiktok: 'TT', youtube: 'YT', whatsapp: 'WA', x: 'X', linkedin: 'in' };
  L.CATS = [['💻', 'Tecnología y Digital', 'noche'], ['👗', 'Moda y Accesorios', 'cuarzo'], ['💄', 'Belleza y Cuidado Personal', 'lavanda'], ['🏡', 'Hogar y Decoración', 'clasica'], ['🧸', 'Entretenimiento y Juguetes', 'lavanda'], ['✨', 'Otro', 'clasica']];

  L.defaultContent = (name) => ({
    name, tagline: 'Emprendimiento del suroeste de Guayaquil', about: 'Cuéntales a tus clientes quién eres y qué haces.',
    whatsapp: '', email: '', address: 'Guayaquil, Ecuador', logo: '', banner: '',
    theme: { template: 'clasica', color: '#7E55D9', font: 'Moderna', radius: 'round', shadow: 'on', bgImage: '' },
    blocks: [['banner', 1], ['about', 1], ['links', 1], ['socials', 1], ['products', 1], ['contact', 1], ['gallery', 0], ['video', 0], ['spacer', 0]].map(([type, v]) => ({ type, visible: !!v })),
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

  L.db = () => { let d = null; try { d = JSON.parse(localStorage.getItem(K)); } catch (e) { } if (!d) { d = seed(); L.save(d); } return d; };
  L.save = d => { try { localStorage.setItem(K, JSON.stringify(d)); } catch (e) { alert('Almacenamiento lleno: usa imágenes más pequeñas.'); } };
  L.reset = () => { localStorage.removeItem(K); localStorage.removeItem(SK); };

  // ---- Auth ----
  L.cur = () => { const id = localStorage.getItem(SK); return id ? L.db().users.find(u => u.id === id) : null; };
  L.require = () => { const u = L.cur(); if (!u) { location.href = 'login.html'; throw new Error('auth'); } return u; };
  L.login = (email, pass) => {
    const u = L.db().users.find(x => x.email === String(email).trim().toLowerCase());
    if (!u || u.pass !== hash(pass)) return { err: 'Correo o contraseña incorrectos.' };
    if (u.status !== 'activo') return { err: 'Tu cuenta aún no está activada. Revisa tu correo de verificación.' };
    localStorage.setItem(SK, u.id); return { user: u };
  };
  L.logout = () => { localStorage.removeItem(SK); location.href = 'index.html'; };
  L.register = ({ nombres, apellidos, email, pass }) => {
    const d = L.db(); email = email.trim().toLowerCase();
    if (d.users.some(u => u.email === email)) return { err: 'Ya existe una cuenta con ese correo.' };
    const id = 'u' + L.uid(), token = L.uid() + L.uid();
    d.users.push({ id, nombres, apellidos, email, pass: hash(pass), status: 'pendiente', token, avatar: '', theme: 'claro', notif: { resumen: true, pedidos: true, novedades: false }, onboarded: false, prefs: { cats: [], other: '' } });
    let slug = L.slugify(nombres + ' ' + apellidos), base = slug, i = 1;
    while (Object.values(d.pages).some(p => p.slug === slug)) slug = base + '-' + (++i);
    const c = L.defaultContent((nombres + ' ' + apellidos).trim());
    d.pages[id] = { uid: id, slug, draft: c, published: JSON.parse(JSON.stringify(c)) };
    d.qr[id] = { color: '#1E2340', style: 'rounded', size: 320 };
    L.save(d); return { token };
  };
  L.activate = t => { const d = L.db(), u = d.users.find(x => x.token && x.token === t); if (!u) return false; u.status = 'activo'; u.token = ''; L.save(d); localStorage.setItem(SK, u.id); return true; };
  L.requestReset = email => { const d = L.db(), u = d.users.find(x => x.email === email.trim().toLowerCase()); const token = L.uid() + L.uid(); if (u) { d.resets.push({ email: u.email, token, exp: Date.now() + 36e5 }); L.save(d); } return token; };
  L.validReset = t => L.db().resets.find(r => r.token === t && r.exp > Date.now());
  L.resetPass = (t, pass) => { const d = L.db(), r = d.resets.find(x => x.token === t && x.exp > Date.now()); if (!r) return false; d.users.find(u => u.email === r.email).pass = hash(pass); d.resets = d.resets.filter(x => x !== r); L.save(d); return true; };
  L.checkPass = (u, p) => u.pass === hash(p);
  L.setPass = (uid, p) => { const d = L.db(); d.users.find(u => u.id === uid).pass = hash(p); L.save(d); };
  L.updateUser = (uid, patch) => { const d = L.db(); Object.assign(d.users.find(u => u.id === uid), patch); L.save(d); };
  L.pw = p => {
    const c = { len: p.length >= 8, up: /[A-Z]/.test(p), num: /\d/.test(p), sym: /[^A-Za-z0-9]/.test(p) };
    return { c, score: Object.values(c).filter(Boolean).length };
  };

  // ---- Datos ----
  L.page = uid => L.db().pages[uid];
  L.pageBySlug = s => Object.values(L.db().pages).find(p => p.slug === s);
  L.savePage = (uid, patch) => { const d = L.db(); Object.assign(d.pages[uid], patch); L.save(d); };
  L.products = (uid) => L.db().products.filter(p => p.uid === uid);
  L.saveProducts = (uid, list) => { const d = L.db(); d.products = d.products.filter(p => p.uid !== uid).concat(list); L.save(d); };
  L.events = uid => L.db().events;
  L.device = () => innerWidth < 700 ? 'movil' : innerWidth < 1100 ? 'tablet' : 'escritorio';
  L.track = (type, ref) => { const d = L.db(); d.events.unshift({ t: Date.now(), type, dev: L.device(), ref: ref || '' }); L.save(d); };
  L.publicUrl = slug => location.href.split('?')[0].split('#')[0].replace(/[^\/]*$/, '') + 'perfil.html?u=' + slug;
  L.wa = (num, text) => 'https://wa.me/' + String(num || '').replace(/\D/g, '') + '?text=' + encodeURIComponent(text);
  L.readImg = (file, max, cb) => {
    const fr = new FileReader();
    fr.onload = () => { const im = new Image(); im.onload = () => { const s = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = im.width * s; c.height = im.height * s; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); cb(c.toDataURL('image/jpeg', .82)); }; im.src = fr.result; };
    fr.readAsDataURL(file);
  };
})();
