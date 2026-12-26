/* The product window: puts the recording over its still, plays it while it is in view, and marks the step it is at. */

/* The last step that has begun at this second, or -1 before the first. */
export function frameAt(steps, seconds) {
  let at = -1;
  while (at + 1 < steps.length && steps[at + 1] <= seconds) at++;
  return at;
}

/* One press on any pause button stops everything that moves on the page: every film here, every loop in the style sheet. */
let held = false;
const films = new Set();
export function hold(value) {
  held = value;
  document.documentElement.classList.toggle('is-held', held);
  document.querySelectorAll('.play-stop').forEach((button) => button.setAttribute('aria-pressed', String(held)));
  films.forEach((run) => run(held));
}
/* run(held) is called at once and at every press. */
export function onHold(run) {
  films.add(run);
  run(held);
}

export function start(root) {
  const screen = root.querySelector('.play-screen');
  const list = root.querySelector('.play-steps'), items = list ? [...list.children] : [];
  const times = items.map((item) => Number(item.dataset.at));
  const phone = matchMedia('(max-width: 640px)');
  const video = document.createElement('video');
  let seen = false, now = -1;

  video.muted = video.loop = video.playsInline = true;
  video.preload = 'none';
  video.tabIndex = -1;
  video.setAttribute('aria-hidden', 'true');
  const load = () => { video.src = `/assets/shots/${root.dataset.film}${phone.matches || root.classList.contains('upright') ? '-phone' : ''}.mp4`; };
  const run = () => {
    if (seen && !held) video.play().catch(() => {});   // refused by the browser: the still stays
    else video.pause();
  };
  const mark = () => {
    const at = frameAt(times, video.currentTime);
    if (at === now) return;
    now = at;
    items.forEach((item, i) => { item.classList.toggle('is-now', i === at); item.classList.toggle('is-past', i < at); });
    const item = items[at];
    if (item && list.scrollWidth > list.clientWidth) list.scrollTo({ left: item.offsetLeft - list.offsetLeft - 20, behavior: 'smooth' });
  };

  video.addEventListener('timeupdate', mark);
  video.addEventListener('playing', () => { video.classList.add('is-on'); root.classList.add('is-on'); });
  phone.addEventListener('change', () => { load(); run(); });
  items.forEach((item, i) => {
    const jump = document.createElement('button');
    jump.type = 'button';
    jump.append(...item.childNodes);
    jump.addEventListener('click', () => { seen = true; video.currentTime = times[i] + 0.05; hold(false); });
    item.append(jump);
  });

  load();
  screen.append(video);
  films.add(run);
  new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; run(); }, { threshold: 0.3 }).observe(screen);
}

if (typeof document !== 'undefined') {
  // what moves without end rests while its section is off the screen: the browser draws it all the same
  const away = new IntersectionObserver((entries) => entries.forEach(({ target, isIntersecting }) => target.classList.toggle('is-away', !isIntersecting)));
  document.querySelectorAll('main section').forEach((section) => away.observe(section));
  document.querySelectorAll('.play').forEach(start);
  document.querySelectorAll('.play-stop').forEach((button) => { button.hidden = false; button.addEventListener('click', () => hold(!held)); });
  hold(matchMedia('(prefers-reduced-motion: reduce)').matches);
}
