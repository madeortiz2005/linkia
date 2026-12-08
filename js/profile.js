/* Renderizador del perfil Link in Bio (vista previa del editor, landing y página pública) */
L.renderProfile = (c, products, o = {}) => {
  const t = L.TEMPLATES[c.theme.template] || L.TEMPLATES.clasica, th = c.theme;
  const rad = th.radius === 'square' ? '4px' : '16px', sh = th.shadow === 'on' ? '0 4px 12px rgba(0,0,0,.18)' : 'none';
  const rootBase = location.protocol.startsWith('http') ? '/' : '';
  const bg = th.bgImage ? `url(${th.bgImage})` : (t.img ? `${t.bg} url(${o.base || rootBase}${t.img})` : t.bg);
  const style = `--pf-font:${L.FONTS[th.font] || L.FONTS.Moderna};--pf-text:${t.text};--pf-bg:${bg};--pf-card:${t.card};--pf-color:${th.color};--pf-rad:${rad};--pf-sh:${sh}`;
  const E = L.esc, ini = E((c.name || '?').trim()[0] || '?').toUpperCase();
  const embed = u => {
    let m = /(?:v=|youtu\.be\/|embed\/|shorts\/)([\w-]{11})/.exec(u);
    if (m) return `<iframe class="${/shorts\//.test(u) ? 'vid-vert' : ''}" src="https://www.youtube.com/embed/${m[1]}" allowfullscreen loading="lazy"></iframe>`;
    m = /tiktok\.com\/@[^/]+\/(?:video|photo)\/(\d+)/i.exec(u);
    if (m) return `<iframe class="vid-vert" src="https://www.tiktok.com/embed/v2/${m[1]}" allowfullscreen loading="lazy"></iframe>`;
    m = /instagram\.com\/(?:p|reel|reels|tv)\/([\w-]+)/i.exec(u);
    if (m) return `<iframe class="vid-ig" src="https://www.instagram.com/p/${m[1]}/embed" allowfullscreen loading="lazy"></iframe>`;
    return `<a class="lk" href="${E(u)}" target="_blank" rel="noopener">▶ Ver publicación</a>`;
  };
  const R = {
    banner: () => {
      const hs = th.headerStyle || 'normal';
      if (hs === 'hero') return `<div class="ban ban-hero"><div class="lg lg-hero" style="${c.logo ? `background-image:url(${c.logo})` : ''}">${c.logo ? '' : ini}</div></div><div class="nm"><h2>${E(c.name)}</h2><p>${E(c.tagline)}</p></div>`;
      if (hs === 'banner-card') return `<div class="ban ban-card" style="${c.banner ? `background-image:url(${c.banner})` : ''}"></div><div class="nm"><h2>${E(c.name)}</h2><p>${E(c.tagline)}</p></div>`;
      if (hs === 'banner-left') return `<div class="ban ban-card ban-left" style="${c.banner ? `background-image:url(${c.banner})` : ''}"><div class="lg lg-left" style="${c.logo ? `background-image:url(${c.logo})` : ''}">${c.logo ? '' : ini}</div></div><div class="nm"><h2>${E(c.name)}</h2><p>${E(c.tagline)}</p></div>`;
      return `<div class="ban ${hs === 'banner-lg' ? 'ban-lg' : ''}" style="${c.banner ? `background-image:url(${c.banner})` : ''}"><div class="lg ${hs === 'banner-lg' ? 'lg-sm' : ''}" style="${c.logo ? `background-image:url(${c.logo})` : ''}">${c.logo ? '' : ini}</div></div><div class="nm"><h2>${E(c.name)}</h2><p>${E(c.tagline)}</p></div>`;
    },
    links: () => c.links.length ? `<div class="bk">${c.links.map(l => `<a class="lk" href="${E(l.url)}" target="_blank" rel="noopener" data-track="clic" data-ref="${E(l.title)}">${l.icon ? l.icon + ' ' : ''}${E(l.title)}</a>`).join('')}</div>` : '',
    socials: () => c.socials.length ? `<div class="bk"><div class="soc">${c.socials.map(s => `<a href="${E(s.url)}" target="_blank" rel="noopener" title="${E((L.NET_NAMES && L.NET_NAMES[s.net]) || s.net)}" aria-label="${E((L.NET_NAMES && L.NET_NAMES[s.net]) || s.net)}" data-track="clic" data-ref="${E(s.net)}">${L.NETS[s.net] || '•'}</a>`).join('')}</div></div>` : '',
    products: () => { const ps = products.filter(p => p.active); return ps.length ? `<div class="bk"><h3>Productos</h3><div class="prods">${ps.slice(0, 6).map(p => `<div class="pp"><img src="${p.img}" alt=""><div><b>${E(p.name)}</b><span class="pr">$${Number(p.price).toFixed(2)}</span><a class="ord" href="${L.wa(c.whatsapp, `Hola ${c.name}, quiero pedir: ${p.name} (ref. $${Number(p.price).toFixed(2)})`)}" target="_blank" rel="noopener" data-track="whatsapp" data-ref="${E(p.name)}">Pedir producto</a></div></div>`).join('')}</div></div>` : ''; },
    contact: () => {
      const d = String(c.whatsapp || '').replace(/\D/g, ''), m = d && L.COUNTRIES && [...L.COUNTRIES].sort((a, b) => b[0].length - a[0].length).find(([k]) => d.startsWith(k));
      const loc = m ? d.slice(m[0].length) : d, waTxt = m ? `${m[0]} ${[loc.slice(0,2),loc.slice(2,5),loc.slice(5,9),loc.slice(9)].filter(Boolean).join(' ')}` : d;
      return `<div class="bk"><h3>Contacto</h3><div class="card2">${d ? `📱 <a data-track="whatsapp" data-ref="Contacto" style="color:inherit" target="_blank" href="${L.wa(d, 'Hola ' + c.name)}">WhatsApp +${E(waTxt)}</a><br>` : ''}${c.email ? `✉️ ${E(c.email)}<br>` : ''}${c.address ? `📍 ${E(c.address)}` : ''}</div></div>`;
    },
    gallery: () => { if (!c.gallery.length) return ''; const imgs = c.gallery.map(g => `<img src="${g}" alt="">`).join(''); const ly = c.galleryLayout || 'grid';
      if (ly === 'carousel') return `<div class="bk"><h3>Galería</h3><div class="car"><div class="gal gal-carousel">${imgs}</div>${c.gallery.length > 1 ? `<button type="button" class="cb prev" data-car="prev" aria-label="Anterior">‹</button><button type="button" class="cb next" data-car="next" aria-label="Siguiente">›</button><div class="dots">${c.gallery.map((_, i) => `<i class="${i ? '' : 'on'}" data-dot="${i}"></i>`).join('')}</div>` : ''}</div></div>`;
      return `<div class="bk"><h3>Galería</h3><div class="gal gal-${ly}">${imgs}</div></div>`; },
    video: () => { const vs = c.videos.filter(u => String(u || '').trim()); return vs.length ? `<div class="bk"><h3>Videos</h3>${vs.map(embed).join('')}</div>` : ''; },
    spacer: b => `<div style="height:${+(b && b.h) || +c.spacerH || 30}px"></div>`
  };
  return `<div class="pf ${o.cls || ''}" data-font="${th.font}" data-btn="${th.btnStyle || 'solid'}" data-pulse="${th.btnPulse || 'off'}" style="${style}">${c.blocks.filter(b => b.visible).map(b => R[b.type] ? R[b.type](b) : '').join('')}<a class="wm" href="${o.home || (rootBase || 'index.html')}" target="_blank" rel="noopener"><img src="${o.base || rootBase}img/isotipo.png" alt="">Creado con <b>Linkia</b></a></div>`;
};
L.bindProfile = (el, track) => el.addEventListener('click', e => { const a = e.target.closest('[data-track]'); if (a && track) L.track(a.dataset.track, a.dataset.ref); });

document.addEventListener('click', e => { const b = e.target.closest('[data-car],[data-dot]'); if (!b) return; const car = b.closest('.car'), t = car.querySelector('.gal-carousel'), w = t.clientWidth + 10; if (b.dataset.dot !== undefined) t.scrollTo({ left: w * b.dataset.dot, behavior: 'smooth' }); else t.scrollBy({ left: (b.dataset.car === 'next' ? 1 : -1) * w, behavior: 'smooth' }); });
document.addEventListener('scroll', e => { const t = e.target; if (!t.classList || !t.classList.contains('gal-carousel')) return; const i = Math.round(t.scrollLeft / (t.clientWidth + 10)); t.parentElement.querySelectorAll('.dots i').forEach((d, k) => d.classList.toggle('on', k === i)); }, true);
