// Direction B behaviour, shared by both mock-up pages. Everything here is an
// enhancement: without it the page is complete and nothing moves on its own.
const root = document.documentElement;
root.classList.add('js');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const phone = matchMedia('(max-width: 40rem)');
const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch {} },
};

// ---- The one Pause motion switch. One label; aria-pressed carries the state.
// It holds CSS loops and any ball already in flight.
const pause = document.querySelector('[data-pause]');
const flights = new Set(); // the hit ball's Web Animations, for Pause
const paused = () => root.classList.contains('paused');
const setPaused = (on) => {
  root.classList.toggle('paused', on);
  pause.setAttribute('aria-pressed', String(on));
  // CSS loops are held by the .paused class; this holds a ball in flight.
  // Only the ball's own flights: CSS transitions (the menu fade) must finish.
  flights.forEach((a) => {
    if (on && a.playState === 'running') a.pause();
    else if (!on && a.playState === 'paused') a.play();
  });
};
pause.hidden = reduced;
setPaused(store.get('motion') === 'paused');
pause.addEventListener('click', () => {
  const on = !paused();
  store.set('motion', on ? 'paused' : 'on');
  setPaused(on);
});

// ---- Phone menu: one button, the page list full screen over the court.
const menuBtn = document.querySelector('[data-menu]');
const nav = document.getElementById('site-nav');
const closeMenu = (refocus = true) => {
  root.classList.remove('menu-open');
  menuBtn.setAttribute('aria-expanded', 'false');
  menuBtn.textContent = 'Menu';
  if (refocus) menuBtn.focus();
};
menuBtn.hidden = false;
menuBtn.addEventListener('click', () => {
  const open = !root.classList.contains('menu-open');
  if (!open) return closeMenu();
  root.classList.add('menu-open');
  menuBtn.setAttribute('aria-expanded', 'true');
  menuBtn.textContent = 'Close';
  nav.querySelector('a').focus();
});
nav.addEventListener('click', (e) => { if (e.target.closest('a')) closeMenu(false); });
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && root.classList.contains('menu-open')) closeMenu();
});
// Keep Tab inside the open menu: its links, then back to the button.
document.addEventListener('focusin', (e) => {
  if (!root.classList.contains('menu-open')) return;
  if (!nav.contains(e.target) && e.target !== menuBtn) menuBtn.focus();
});
phone.addEventListener('change', () => { if (!phone.matches) closeMenu(false); });

// ---- The ball's bounce marks: each section's ball drops onto its mark once
// when the section first comes into view. Paused or reduced: it is just there.
const marks = document.querySelectorAll('.bounce');
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver((entries) => {
    for (const en of entries) {
      if (!en.isIntersecting) continue;
      en.target.classList.add('in');
      // Once down it stays down, so turning Pause off never drops it again.
      en.target.addEventListener('animationend', () => en.target.classList.add('landed'), { once: true });
      io.unobserve(en.target);
    }
  });
  marks.forEach((m) => { m.classList.add('wait'); io.observe(m); });
}

// ---- Tap the court: the ball is hit to wherever the reader taps, lands with
// a chalk mark, takes a small second hop, then rests with a slow drift.
const hero = document.querySelector('.hero');
const rally = hero?.querySelector('.ball');
if (hero && rally) {
  const hit = document.createElement('div');
  hit.className = 'hit';
  hit.setAttribute('aria-hidden', 'true');
  hit.innerHTML = rally.innerHTML;
  hero.append(hit);

  // The ball's centre, in hero coordinates. The flight path is drawn through
  // the centre (offset-anchor), and a resting ball is placed the same way.
  const half = () => hit.offsetWidth / 2;
  const centre = (el) => {
    const r = el.getBoundingClientRect(), box = hero.getBoundingClientRect();
    return { x: r.left + r.width / 2 - box.left, y: r.top + r.height / 2 - box.top };
  };
  const place = (x, y) => {
    hit.style.offsetPath = 'none';
    hit.style.left = `${x - half()}px`;
    hit.style.top = `${y - half()}px`;
  };
  const mark = (x, y) => {
    const m = document.createElement('span');
    m.className = 'landing';
    m.style.left = `${x}px`;
    m.style.top = `${y}px`;
    m.addEventListener('animationend', () => m.remove(), { once: true });
    hero.append(m);
  };
  const stop = () => { flights.forEach((a) => a.cancel()); flights.clear(); };
  const fly = (x0, y0, x1, y1, lift, ms) => {
    stop();
    hit.style.left = '0px'; hit.style.top = '0px';
    hit.style.offsetPath = `path('M ${x0} ${y0} Q ${(x0 + x1) / 2} ${Math.min(y0, y1) - lift} ${x1} ${y1}')`;
    const a = hit.animate({ offsetDistance: ['0%', '100%'] }, { duration: ms, easing: 'cubic-bezier(.3,.1,.6,1)', fill: 'forwards' });
    flights.add(a);
    if (paused()) a.pause();
    return a.finished;
  };

  // click, not pointerdown: a finger that starts a scroll on the court never
  // fires it, and neither do right or middle clicks.
  hero.addEventListener('click', async (e) => {
    if (e.button !== 0 || e.target.closest('a, button')) return;
    const box = hero.getBoundingClientRect();
    const x = e.clientX - box.left;
    const y = e.clientY - box.top;
    // Start from wherever the ball is right now, even mid-air.
    const from = hero.classList.contains('hitting') ? centre(hit) : centre(rally);
    hero.classList.add('hitting'); // the rally ball steps aside for this one
    hit.classList.remove('rest');
    if (reduced || paused()) { stop(); place(x, y); hit.classList.add('rest'); return; }
    try {
      await fly(from.x, from.y, x, y, 160 + Math.abs(x - from.x) * 0.25, 900);
      mark(x, y);
      const dx = x < box.width / 2 ? 46 : -46; // the hop carries on into the court
      await fly(x, y, x + dx, y - 6, 40, 420);
      stop();
      place(x + dx, y - 6);
      hit.classList.add('rest');
    } catch { /* a new tap cancelled this flight */ }
  });
}

// ---- Phones: paragraphs fold one tap down (as phone-collapse.ts does). Done
// once at load, so turning the phone never closes what the reader opened.
if (phone.matches) {
  document.querySelectorAll('.side').forEach((side) => {
    const ps = side.querySelectorAll(':scope > p:not(.side__label)');
    if (!ps.length) return;
    const d = document.createElement('details');
    d.className = 'more';
    d.innerHTML = '<summary>Read more</summary>';
    ps[0].before(d);
    ps.forEach((p) => d.append(p));
  });
  const target = location.hash.slice(1);
  document.querySelectorAll('[data-sections] > section').forEach((sec, i) => {
    const h = sec.querySelector(':scope > h2');
    const d = document.createElement('details');
    d.open = i === 0 || sec.id === target;
    const sum = document.createElement('summary');
    sum.append(h);
    d.append(sum, ...sec.childNodes);
    sec.append(d);
  });
}
