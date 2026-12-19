// Two small things: a border under the header once you scroll,
// and marking the section you're reading in the menu.
{
  const header = document.getElementById('top');
  const links = [...document.querySelectorAll('.nav a')];
  const sections = links.map(a => document.querySelector(a.getAttribute('href'))).filter(Boolean);
  let picked = null;  // after a menu click, keep that item marked until the reader scrolls away
  let landing = null; // where the page came to rest after that click

  function update() {
    header.classList.toggle('scrolled', scrollY > 8);
    let current = null;
    if (picked && landing !== null && Math.abs(scrollY - landing) > 50) picked = null;
    if (picked) current = document.getElementById(picked);
    else if (innerHeight + scrollY >= document.documentElement.scrollHeight - 2 &&
             sections[sections.length - 1].getBoundingClientRect().top < innerHeight) current = sections[sections.length - 1];
    else for (const s of sections) if (s.getBoundingClientRect().top <= innerHeight * 0.35) current = s;
    for (const a of links) {
      if (current && a.getAttribute('href') === '#' + current.id) a.setAttribute('aria-current', 'location');
      else a.removeAttribute('aria-current');
    }
  }

  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let clickId = 0;
  const settleFor = id => () => { if (picked && id === clickId) landing = scrollY; };
  links.forEach(a => a.addEventListener('click', e => {
    const id = a.getAttribute('href').slice(1);
    const target = document.getElementById(id);
    if (!target) return;
    e.preventDefault();
    picked = id;
    landing = null;
    const settle = settleFor(++clickId); // a later click cancels this one
    target.scrollIntoView({ behavior: calm ? 'auto' : 'smooth' });
    history.replaceState(null, '', '#' + id);
    if ('onscrollend' in window) addEventListener('scrollend', settle, { once: true });
    setTimeout(settle, 1000); // fallback for browsers without scrollend
    update();
  }));
  // A shared link like /#about: mark that section, not whatever is at the bottom
  if (location.hash && document.getElementById(location.hash.slice(1)) && links.some(a => a.getAttribute('href') === location.hash)) {
    picked = location.hash.slice(1);
    addEventListener('load', () => setTimeout(settleFor(clickId), 300), { once: true });
  }
  for (const ev of ['wheel', 'touchstart']) addEventListener(ev, () => { picked = null; }, { passive: true });
  addEventListener('keydown', e => {
    if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(e.key)) picked = null;
  });

  let ticking = false;
  addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => { update(); ticking = false; });
  }, { passive: true });
  addEventListener('resize', update);
  update();
}

// Play the demo video while it's on screen (not for people who prefer reduced motion,
// and never again after someone pauses it themselves).
{
  const v = document.getElementById('demo');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (v && !calm && 'IntersectionObserver' in window) {
    let userPaused = false;
    let visible = false;
    // We only pause it ourselves when it's off screen, so a pause while visible was the visitor.
    v.addEventListener('pause', () => { if (visible) userPaused = true; });
    v.addEventListener('play', () => { userPaused = false; });
    new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (userPaused) return;
      if (visible) v.play().catch(() => {});
      else v.pause();
    }, { threshold: 0.6 }).observe(v);
  }
}
