/* Testimonials — client rail (chosen 14 Dec): clients stacked on the left (logo / initials / lock for a confidential
   client), the selected testimonial on the right — quote, gradient outcome (+ optional case-study button), author pinned
   bottom-left, video on the right when there is one. Auto-advances every 8s, pauses on hover, stops after a click. */
(() => {
  'use strict';
  const root = document.querySelector('[data-tsx]'); if (!root) return;
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const e = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const T = [
    { id: 'atlas', name: 'Elena Petrova', role: 'VP Digital', co: 'Atlas Insurance', ind: 'Insurance', geo: 'UK', photo: 'assets/people/elena-petrova.webp', logo: 'assets/logos/logo-dropbox.svg', video: 'assets/case-poster.webp', dur: '0:37',
      m: ['2 days', 'faster month-end close'], m2: ['60%', 'fewer support tickets'], svc: 'Dynamics 365 ERP · Managed support', g: 'both', q: 'DIMIYA took over our Dynamics 365 support in two weeks. Month-end close is now two days shorter, and our team finally works on improvements instead of tickets.' },
    { id: 'crescent', name: 'Daniel Hughes', role: 'Director of Enterprise Systems', co: 'Crescent Energy', ind: 'Energy', geo: 'UAE', logo: 'assets/logos/logo-databricks.svg',
      m: ['34%', 'lower monthly OpEx'], m2: ['0', 'unplanned outages since go-live'], svc: 'DIMIYA Cloud · Migration', g: 'tech', q: 'Migrating our legacy infrastructure to DIMIYA Cloud cut our monthly operating expenditure by 34% while stabilising our core transactions.' },
    { id: 'northwind', name: 'Omar Haddad', role: 'Head of IT', co: 'Northwind Logistics', ind: 'Logistics', geo: 'Saudi Arabia', logo: 'assets/logos/logo-contentful.svg', caseUrl: 'client-story.html',
      m: ['10 days', 'to place senior engineers'], svc: 'Technology Resourcing', g: 'talent', q: 'Their engineers worked alongside our own people from the first week. Every control was documented, and we still run the processes they left behind.' },
    { id: 'meridian', name: 'Karim Mansour', role: 'CTO', co: 'Meridian Bank', ind: 'Financial Services', geo: 'Qatar', photo: 'assets/people/karim-mansour.webp',
      m: ['99.9%', 'uptime after migration'], svc: 'DIMIYA Cloud · Migration', g: 'tech', q: 'The move to DIMIYA Cloud was planned down to the hour. We cut over in one weekend, and our customers never noticed a thing.' },
    { id: 'gulf', name: 'Sarah Khan', role: 'Chief Information Officer', co: 'Gulf Retail Group', ind: 'Retail', geo: 'UAE',
      m: ['99.98%', 'uptime across 40 sites'], svc: 'Managed Services · Service desk', g: 'tech', q: 'DIMIYA’s managed service desk keeps our 40 sites running around the clock. Most incidents are resolved before our teams even notice them.' },
    { id: 'health', anon: true, role: 'Chief Information Officer', co: 'Confidential client', note: 'Name and company withheld at the client’s request', ind: 'Healthcare', geo: 'UAE',
      m: ['10 days', 'to place senior security engineers'], svc: 'Technology Resourcing · Security', g: 'talent', q: 'The team augmentation service delivered senior security engineers inside ten business days. Their rigour was instrumental in passing our audit.' }
  ];
  const G = { tech: ['DIMIYA Tech', 'is-tech'], talent: ['DIMIYA Talent', 'is-talent'], both: ['DIMIYA Tech + Talent', 'is-both'] };
  const QI = '<svg class="tsx-qi" viewBox="0 0 32 24" aria-hidden="true"><path d="M0 24V14.4C0 6.4 4.4 1.6 12 0l1.6 3.2C9.2 4.6 7 7.4 6.8 11.2H12V24H0Zm18.4 0V14.4C18.4 6.4 22.8 1.6 30.4 0L32 3.2c-4.4 1.4-6.6 4.2-6.8 8H30.4V24H18.4Z"/></svg>';
  const PLAY = '<span class="tsx-play" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z"/></svg></span>';
  const ANON = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"><rect x="4.5" y="10.5" width="15" height="10" rx="2"/><path d="M8 10.5V7.8a4 4 0 0 1 8 0v2.7"/><circle cx="12" cy="15.5" r="1.2"/></svg>';
  const ARW = '<svg aria-hidden="true" viewBox="0 0 10 10" class="button-icon"><path d="M1 5h8" class="button-icon-line"></path><path d="M3 1.5 6.5 5 3 8.5" class="button-icon-head"></path></svg>';
  const ini = t => t.anon ? '' : t.name.split(' ').map(w => w[0]).join('').slice(0, 2);
  const who = t => t.anon ? t.role : t.name;
  const sub = t => t.anon ? (t.note || t.co) : `${t.role}, ${t.co}`;
  const badge = t => `<span class="tsx-badge t-caption ${G[t.g][1]}"><i></i><i></i>${G[t.g][0]}</span>`;
  const metric = (t, big) => `<span class="tsx-metric${big ? ' is-big' : ''}"><b>${e(t.m[0])}</b><span>${e(t.m[1])}</span></span>`;
  const avatar = t => t.anon ? `<span class="tsx-av is-anon">${ANON}</span>` : `<span class="tsx-av">${t.photo ? `<img src="${t.photo}" alt="">` : t.logo ? `<img class="is-logo" src="${t.logo}" alt="">` : `<span class="t-caption">${ini(t)}</span>`}</span>`;
  const author = t => `<div class="tsx-author">${avatar(t)}<div><b>${e(who(t))}</b><span class="t-body-s">${e(sub(t))}</span>${badge(t)}</div></div>`;
  const video = (t, cls = '') => `<button type="button" class="tsx-video ${cls}" aria-label="Play ${e(t.co)} client story"><img src="${t.video}" alt="" loading="lazy">${PLAY}<span class="tsx-vlabel t-caption"><i></i>Client story · ${t.dur}</span></button>`;

  /* ---------- A · Client rail ---------- */
  const A = root.querySelector('[data-v-pane="a"]');
  A.innerHTML = `<div class="tsA"><ol class="tsA-rail" role="tablist" aria-label="Clients">${T.map((t, i) => `<li><button type="button" role="tab" class="tsA-row${i ? '' : ' is-on'}" data-i="${i}" aria-selected="${!i}">
      <span class="tsA-mark${t.anon ? ' is-anon' : ''}">${t.logo ? `<img src="${t.logo}" alt="">` : t.anon ? ANON : `<span class="t-caption">${ini(t)}</span>`}</span>
      <span class="tsA-row-t"><b>${e(t.co)}</b><span class="t-caption">${e(t.ind)} · ${e(t.geo)}</span></span><span class="tsA-prog" aria-hidden="true"><i></i></span></button></li>`).join('')}</ol>
    <div class="tsA-stage" aria-live="polite"></div></div>`;
  const stage = A.querySelector('.tsA-stage'), rows = [...A.querySelectorAll('.tsA-row')];
  let ai = 0, timer = 0, paused = false;
  const showA = (i, user) => {
    ai = i; const t = T[i];
    const rl = rows[i].closest('.tsA-rail'); if (rl && rl.scrollWidth > rl.clientWidth) rl.scrollTo({ left: rows[i].parentElement.offsetLeft - 20, behavior: RM ? 'auto' : 'smooth' });
    rows.forEach((r, k) => { r.classList.toggle('is-on', k === i); r.setAttribute('aria-selected', k === i); r.querySelector('.tsA-prog i').style.animation = 'none'; });
    /* A (14 Dec, chosen): no industry tag or group badge here (the rail already shows the client); the outcome sits
       above the author, and the author is pinned to the bottom-left corner of the stage */
    stage.innerHTML = `<div class="tsA-card${t.video ? ' has-video' : ''}"><div class="tsA-text">${QI}
        <blockquote class="tsA-quote">“${e(t.q)}”</blockquote><div class="tsA-out"><div class="tsA-ms">${metric(t, true)}${t.m2 ? metric({ m: t.m2 }, true) : ''}</div>${t.caseUrl ? `<a href="${t.caseUrl}" class="button is-text"><div class="button-text">Read the case study</div>${ARW}</a>` : ''}</div>${author(t).replace(badge(t), '')}</div>
      ${t.video ? `<div class="tsA-media">${video(t)}</div>` : ''}</div>`;
    if (!RM) stage.firstElementChild.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 450, easing: 'cubic-bezier(.22,.8,.24,1)' });
    const bar = rows[i].querySelector('.tsA-prog i'); void bar.offsetWidth; bar.style.animation = '';
    clearTimeout(timer); if (!RM && !user) timer = setTimeout(() => { if (!paused) showA((ai + 1) % T.length); }, 8000);
  };
  rows.forEach(r => r.addEventListener('click', () => { A.classList.add('is-manual'); showA(+r.dataset.i, true); }));
  A.addEventListener('mouseenter', () => { paused = true; A.classList.add('is-paused'); });
  A.addEventListener('mouseleave', () => { paused = false; A.classList.remove('is-paused'); if (!A.classList.contains('is-manual')) { clearTimeout(timer); timer = setTimeout(() => showA((ai + 1) % T.length), 2500); } });
  showA(0);


  /* ---------- Mobile + tablet (≤991px, 15 Dec comments): swipeable slider, one full testimonial per slide ----------
     Native scroll-snap (swipe), one card fills the width (no peek), pagination = the site's standard
     cases-controls (gradient dots left, round arrows right). No auto-advance. */
  const M = document.createElement('div');
  M.className = 'tsM'; M.setAttribute('role', 'region'); M.setAttribute('aria-roledescription', 'carousel'); M.setAttribute('aria-label', 'Client testimonials');
  const mark = t => `<span class="tsM-mark${t.anon ? ' is-anon' : ''}">${t.logo ? `<img src="${t.logo}" alt="">` : t.anon ? ANON : `<span class="t-caption">${ini(t)}</span>`}</span>`;
  M.innerHTML = `<div class="tsM-track">${T.map((t, i) => `<figure class="tsM-card${t.video ? ' has-video' : ''}" role="group" aria-roledescription="slide" aria-label="${i + 1} of ${T.length}: ${e(t.co)}">
      ${t.video ? `<div class="tsM-media">${video(t, 'tsM-video')}</div>` : ''}
      <div class="tsM-body">
        <div class="tsM-head">${mark(t)}<span class="tsM-co"><b>${e(t.co)}</b><span class="t-caption">${e(t.ind)} · ${e(t.geo)}</span></span></div>
        <blockquote class="tsM-quote">“${e(t.q)}”</blockquote>
        <div class="tsM-ms">${metric(t, true)}${t.m2 ? metric({ m: t.m2 }, true) : ''}</div>
        ${t.caseUrl ? `<a href="${t.caseUrl}" class="button is-text tsM-case"><div class="button-text">Read the case study</div>${ARW}</a>` : ''}
        ${author(t).replace(badge(t), '')}
      </div>
    </figure>`).join('')}</div>
    <div class="cases-controls tsM-controls">
      <div aria-label="Previous testimonial" role="button" tabindex="0" class="cases-arrow tag-button is-disabled" aria-disabled="true" data-d="-1"><svg aria-hidden="true" viewBox="0 0 16 16"><path d="M10 3 5 8l5 5"></path></svg></div>
      <div role="tablist" aria-label="Testimonial pages" class="cases-dots min-height-0">${T.map((t, i) => `<button type="button" role="tab" class="tag-button${i ? '' : ' is-active'}" data-i="${i}" aria-label="Testimonial ${i + 1} of ${T.length}" aria-selected="${!i}"></button>`).join('')}</div>
      <div aria-label="Next testimonial" role="button" tabindex="0" class="cases-arrow tag-button" aria-disabled="false" data-d="1"><svg aria-hidden="true" viewBox="0 0 16 16"><path d="M6 3l5 5-5 5"></path></svg></div>
    </div>`;
  root.appendChild(M);
  const track = M.querySelector('.tsM-track'), slides = [...M.querySelectorAll('.tsM-card')], dots = [...M.querySelectorAll('.cases-dots button')], arws = [...M.querySelectorAll('.cases-arrow')];
  let mi = -1;
  const goM = i => { i = Math.max(0, Math.min(T.length - 1, i)); track.scrollTo({ left: slides[i].offsetLeft - slides[0].offsetLeft, behavior: RM ? 'auto' : 'smooth' }); };
  /* the slider takes the height of the slide in view, so a short quote never leaves an empty gap */
  const fitM = () => { if (mi < 0) return; const h = slides[mi].offsetHeight; if (h) track.style.height = h + 'px'; };
  const markM = i => {
    if (i === mi) return; mi = i; fitM();
    dots.forEach((d, k) => { d.classList.toggle('is-active', k === i); d.setAttribute('aria-selected', k === i); });
    [[arws[0], i === 0], [arws[1], i === T.length - 1]].forEach(([a, off]) => { a.classList.toggle('is-disabled', off); a.setAttribute('aria-disabled', off); });
  };
  let raf = 0;
  track.addEventListener('scroll', () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => {
    const w = slides[1] ? slides[1].offsetLeft - slides[0].offsetLeft : 1;
    markM(Math.max(0, Math.min(T.length - 1, Math.round(track.scrollLeft / w))));
  }); }, { passive: true });
  dots.forEach(d => d.addEventListener('click', () => goM(+d.dataset.i)));
  arws.forEach(a => {
    const go = () => { if (!a.classList.contains('is-disabled')) goM(mi + +a.dataset.d); };
    a.addEventListener('click', go);
    a.addEventListener('keydown', ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); go(); } });
  });
  track.tabIndex = 0;
  track.addEventListener('keydown', ev => { if (ev.key === 'ArrowRight') { ev.preventDefault(); goM(mi + 1); } if (ev.key === 'ArrowLeft') { ev.preventDefault(); goM(mi - 1); } });
  markM(0);
  addEventListener('resize', () => { const m = mi; mi = -1; markM(m); });
  addEventListener('load', fitM); requestAnimationFrame(fitM);
  if ('ResizeObserver' in window) new ResizeObserver(fitM).observe(slides[0]);

  /* video buttons: open the story in the site player if there is one, else nothing (prototype) */
  root.addEventListener('click', ev => { const v = ev.target.closest('.tsx-video'); if (v) { const real = document.querySelector('.cases-video[data-video]:not([data-video=""])'); if (real) real.click(); } });

  root.closest('section').dataset.testimonials-rail = 'a';
})();
