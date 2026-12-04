/* Utilidades de interfaz compartidas */
L.toast = m => { let t = document.getElementById('toast'); if (!t) { t = document.createElement('div'); t.id = 'toast'; document.body.appendChild(t); } t.textContent = m; t.className = 'show'; clearTimeout(t._t); t._t = setTimeout(() => t.className = '', 2400); };
L.copy = (txt, msg) => { (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).catch(() => { const i = document.createElement('input'); i.value = txt; document.body.appendChild(i); i.select(); document.execCommand('copy'); i.remove(); }); L.toast(msg || 'Copiado ✔'); };
L.applyTheme = () => { const u = L.cur(); document.documentElement.dataset.theme = u && u.theme === 'oscuro' ? 'dark' : 'light'; };
L.initials = u => ((u.nombres || '?')[0] + (u.apellidos || '')[0]).toUpperCase();
L.avatarHTML = (u, cls = 'av') => `<div class="${cls}" style="${u.avatar ? `background-image:url(${u.avatar})` : ''}">${u.avatar ? '' : L.initials(u)}</div>`;
L.fmt = n => n >= 1e3 ? (n / 1e3).toFixed(n >= 1e4 ? 1 : 1).replace('.0', '') + 'K' : String(n);

// Estadísticas compartidas
L.series = (evs, type, days) => { const a = Array(days).fill(0); evs.forEach(e => { if (e.type !== type) return; const i = days - 1 - Math.floor((Date.now() - e.t) / 864e5); if (i >= 0 && i < days) a[i]++; }); return a; };
L.delta = (type, days) => { const all = L.db().events, now = Date.now(), cnt = (a, b) => all.filter(e => e.type === type && e.t >= now - b * 864e5 && e.t < now - a * 864e5).length; const cur = cnt(0, days), prev = cnt(days, days * 2); return prev ? Math.round((cur - prev) * 100 / prev) : 0; };
L.spark = (vals, color) => { const mx = Math.max(1, ...vals), n = vals.length, pts = vals.map((v, i) => [i * 100 / (n - 1), 36 - v / mx * 32]), d = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
  const id = 'g' + Math.random().toString(36).slice(2, 6); return `<svg class="sp" viewBox="0 0 100 40" preserveAspectRatio="none"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${color}" stop-opacity=".35"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient></defs><path d="${d} L100 40 L0 40Z" fill="url(#${id})"/><path d="${d}" fill="none" stroke="${color}" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>`; };
L.kpi = (icon, label, total, vals, delta, color = '#7E55D9', rose) => `<div class="card kpi"><span class="ic ${rose ? 'rose' : ''}">${icon}</span><div><div class="n">${L.fmt(total)}</div><div class="l">${label}</div><div class="up">${delta >= 0 ? '↑' : '↓'} ${Math.abs(delta)}%</div></div>${L.spark(vals, color)}</div>`;

const EYE_OPEN = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>';
const EYE_SHUT = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>';
document.querySelectorAll('[data-eye]').forEach(b => b.innerHTML = EYE_OPEN);
document.addEventListener('click', e => {
  const b = e.target.closest('[data-eye]');
  if (b) { const i = b.parentElement.querySelector('input'); i.type = i.type === 'password' ? 'text' : 'password'; b.innerHTML = i.type === 'password' ? EYE_OPEN : EYE_SHUT; }
  const dd = document.getElementById('dd'); if (dd && !e.target.closest('.umenu')) dd.classList.remove('open');
});

L.bindPassword = (input, meter, list) => {
  const names = { len: 'Mínimo 8 caracteres', up: 'Una mayúscula', num: 'Un número', sym: 'Un símbolo (!@#$…)' };
  list.innerHTML = Object.keys(names).map(k => `<li data-k="${k}">${names[k]}</li>`).join('');
  const upd = () => { const r = L.pw(input.value); meter.firstElementChild.style.width = r.score * 25 + '%'; meter.firstElementChild.style.background = ['#d64550', '#d64550', '#e0a030', '#9879D9', '#2e9d6a'][r.score]; list.querySelectorAll('li').forEach(li => li.classList.toggle('on', r.c[li.dataset.k])); };
  input.addEventListener('input', upd); upd();
};

// Layout del panel (menú lateral fijo #1E2340)
const IC = {
  inicio: '<path d="M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10"/>', bio: '<path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1"/>',
  catalogo: '<path d="M5 8h14l-1 12H6L5 8zM9 8a3 3 0 016 0"/>', estadisticas: '<path d="M5 20V10M12 20V4M19 20v-7"/>',
  qr: '<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 14h2v2M14 18h2v2h4v-4"/>', configuracion: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>'
};
L.layout = active => {
  const u = L.require(); L.applyTheme();
  const items = [['inicio', 'Inicio'], ['bio', 'Mi Link en Bio'], ['catalogo', 'Catálogo'], ['estadisticas', 'Estadísticas'], ['qr', 'Código QR'], ['configuracion', 'Configuración']];
  const main = document.querySelector('main'); main.classList.add('content');
  const full = L.esc(u.nombres + ' ' + u.apellidos);
  main.insertAdjacentHTML('afterbegin', `<div class="topbar"><button id="burger">☰</button><div class="search"><input placeholder="Buscar en Linkia..."></div><span class="spacer"></span><button class="bell" id="bell" title="Notificaciones">🔔</button><div class="umenu"><button id="um">${L.avatarHTML(u)}<span class="uname">${full} ▾</span></button><div class="dd" id="dd"><a href="configuracion">Mi perfil y configuración</a><a href="#" id="lo">Cerrar sesión</a></div></div></div>`);
  document.body.insertAdjacentHTML('afterbegin', `<aside class="side-nav" id="sidebar"><a class="logo" href="inicio">Linkia</a><div class="suser">${L.avatarHTML(u)}<span style="flex:1">${full}</span></div><nav>${items.map(i => `<a href="${i[0]}" class="${i[0] === active ? 'active' : ''}"><svg viewBox="0 0 24 24">${IC[i[0]]}</svg>${i[1]}</a>`).join('')}</nav><div class="helpbox">✦<b>¿Necesitas ayuda?</b>Consulta nuestro centro de soporte.<br><a href="configuracion#soporte">Ir al centro →</a></div></aside>`);
  document.getElementById('lo').onclick = e => { e.preventDefault(); L.logout(); };
  document.getElementById('um').onclick = () => document.getElementById('dd').classList.toggle('open');
  document.getElementById('bell').onclick = () => L.toast('No tienes notificaciones nuevas 🔔');
  document.getElementById('burger').onclick = () => document.getElementById('sidebar').classList.toggle('open');
  return u;
};

// QR personalizable sobre canvas
L.drawQR = (canvas, text, o = {}) => {
  const size = o.size || 300, color = o.color || '#1E2340', style = o.style || 'square';
  const q = qrcode(0, 'H'); q.addData(text); q.make();
  const n = q.getModuleCount(), pad = 2, cell = size / (n + pad * 2);
  canvas.width = canvas.height = size; const x = canvas.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, size, size); x.fillStyle = color;
  const finder = (r, c) => (r < 7 && (c < 7 || c >= n - 7)) || (r >= n - 7 && c < 7);
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) {
    const px = (c + pad) * cell, py = (r + pad) * cell;
    if (style === 'dots' && !finder(r, c)) { x.beginPath(); x.arc(px + cell / 2, py + cell / 2, cell * .46, 0, 7); x.fill(); }
    else if (style === 'rounded' || style === 'frame') { x.beginPath(); x.roundRect(px + .5, py + .5, cell - 1, cell - 1, cell * (style === 'frame' ? .2 : .38)); x.fill(); }
    else x.fillRect(px, py, Math.ceil(cell), Math.ceil(cell));
  }
  if (style === 'frame') { x.strokeStyle = color; x.lineWidth = Math.max(3, size / 60); x.strokeRect(x.lineWidth / 2, x.lineWidth / 2, size - x.lineWidth, size - x.lineWidth); }
  if (o.logo) { const im = new Image(); im.onload = () => { const s = size * .22, p = (size - s) / 2; x.fillStyle = '#fff'; x.fillRect(p - 6, p - 6, s + 12, s + 12); x.drawImage(im, p, p, s, s); }; im.src = o.logo; }
};
