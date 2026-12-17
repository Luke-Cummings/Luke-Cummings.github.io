// Luke Cummings — the three interactive bits of the page.
{
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------------------------------------------------------------- 1. Highlight the section you're reading in the nav
  const links = [...document.querySelectorAll('.nav a')];
  const sections = links.map(a => document.querySelector(a.getAttribute('href'))).filter(Boolean);
  // After a menu click, keep that item marked until the reader scrolls on their own.
  let picked = null;
  links.forEach(a => a.addEventListener('click', () => { picked = a.getAttribute('href').slice(1); markCurrent(); }));
  for (const ev of ['wheel', 'touchstart', 'keydown']) addEventListener(ev, e => {
    if (ev !== 'keydown' || ['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(e.key)) picked = null;
  }, { passive: true });

  function markCurrent() {
    let current = null;
    if (picked) {
      current = document.getElementById(picked);
    } else if (innerHeight + scrollY >= document.documentElement.scrollHeight - 2) {
      current = sections[sections.length - 1]; // at the very bottom: the last section
    } else {
      for (const s of sections) if (s.getBoundingClientRect().top <= innerHeight * 0.35) current = s;
    }
    links.forEach(a => {
      if (current && a.getAttribute('href') === '#' + current.id) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
  }
  let ticking = false;
  addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => { markCurrent(); ticking = false; });
  }, { passive: true });
  addEventListener('resize', markCurrent);
  markCurrent();

  // ---------------------------------------------------------------- 2. Shift Swap screen switcher
  const buttons = [...document.querySelectorAll('#shift-swap .tabs button')];
  const shot = document.getElementById('ss-shot');
  const cap = document.getElementById('ss-cap');
  // Load the other screens early so switching is instant
  buttons.forEach(b => { const i = new Image(); i.src = b.dataset.src; });
  let swapTimer;

  function select(btn) {
    buttons.forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
    const show = () => {
      shot.src = btn.dataset.src;
      shot.alt = btn.dataset.alt;
      cap.textContent = btn.dataset.cap;
      shot.classList.remove('swap');
    };
    clearTimeout(swapTimer); // clicking fast: only the last click counts
    if (reduceMotion) return show();
    shot.classList.add('swap');
    swapTimer = setTimeout(show, 160);
  }
  buttons.forEach(b => b.addEventListener('click', () => select(b)));

  // ---------------------------------------------------------------- 3. Missed-call simulation
  // These are the bot's real messages (api/after-dial.js and api/voicemail.js).
  const BUSINESS = 'Ace Detailing';
  const CALLER = '+19725550142';
  const time = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' }).format(new Date());
  const STEPS = [
    { kind: 'sys', text: `Incoming call from (972) 555-0142` },
    { kind: 'sys', text: 'Rang the owner for 15 seconds. No answer.' },
    { kind: 'msg', who: 'Text to the caller', text: `Hi, this is ${BUSINESS}. Sorry we missed your call! Book here: example.com/book or reply here and we'll get right back to you. Reply STOP to opt out.` },
    { kind: 'msg owner', who: 'Text to the owner', text: `Missed call from ${CALLER} at ${time}. They just got your text-back.` },
    { kind: 'sys', text: 'The caller leaves a 42-second voicemail.' },
    { kind: 'msg owner', who: 'Text to the owner', text: 'New voicemail (42s): api.twilio.com/…/RE5f2.mp3' },
  ];
  const feed = document.getElementById('sim-feed');
  const run = document.getElementById('sim-run');
  let timers = [];

  function add(step) {
    const li = document.createElement('li');
    li.className = 'ev ' + step.kind;
    if (step.who) {
      const who = document.createElement('span');
      who.className = 'who';
      who.textContent = step.who;
      li.append(who);
      const p = document.createElement('p');
      p.textContent = step.text;
      li.append(p);
    } else {
      li.textContent = step.text;
    }
    feed.append(li);
    feed.scrollTop = feed.scrollHeight;
  }

  run.addEventListener('click', () => {
    timers.forEach(clearTimeout);
    timers = [];
    feed.textContent = '';
    feed.setAttribute('aria-live', 'polite'); // read new messages aloud only after a click
    run.textContent = 'Play it again';
    if (reduceMotion) {
      STEPS.forEach(add);
      return;
    }
    STEPS.forEach((s, i) => timers.push(setTimeout(() => add(s), i * 900)));
  });

  // Show the whole conversation from the start; the button replays it.
  STEPS.forEach(add);
  feed.scrollTop = 0;
}
