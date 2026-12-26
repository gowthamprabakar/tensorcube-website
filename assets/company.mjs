/* The company's pages: the handle from one agent to a hundred, and the clock of the hand-off.
   Without this script the failures stand at a hundred and the clock at its end. */

/* So many whole rows of ten, and how many in the row after them. */
export function grid(count) {
  return [Math.floor(count / 10), count % 10];
}

/* Where the handle stands when this share of its first way has gone: slow at first, so that one, two, three can be seen. */
export function countAt(share) {
  return Math.max(1, Math.round(100 * Math.min(1, share) ** 2));
}

const LENGTH = 55;
export function secondsAt(share) {
  return Math.round(LENGTH * Math.min(1, share));
}

const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

function multiplied(root) {
  const handle = document.createElement('input'), names = [...root.querySelectorAll('.how-many')];
  Object.assign(handle, { type: 'range', min: 1, max: 100, value: 1, className: 'throttle-handle' });
  handle.setAttribute('aria-label', 'Number of agents');
  const show = () => {
    const count = Number(handle.value), [full, rest] = grid(count);
    root.style.setProperty('--full', full);
    root.style.setProperty('--rest', rest);
    handle.style.setProperty('--at', `${(count - 1) / 99 * 100}%`);
    names.forEach((name) => { name.textContent = count; });
  };
  const go = (count) => { handle.value = count; show(); };
  root.querySelector('.throttle').append(handle);
  if (still()) { handle.addEventListener('input', show); go(100); return; }
  let mine = false;
  handle.addEventListener('input', () => { mine = true; show(); });
  go(1);
  new IntersectionObserver(([entry], watch) => {
    if (!entry.isIntersecting) return;
    watch.disconnect();
    const began = performance.now();
    requestAnimationFrame(function tick(time) {
      const share = (time - began) / 3200;
      if (mine) return;
      go(countAt(Math.max(0, share)));
      if (share < 1) requestAnimationFrame(tick);
    });
  }, { threshold: 0.5 }).observe(root.querySelector('.throttle'));   // the whole section is higher than a phone
}

/* Each time the lanes come into view the task goes over and back, in five seconds. */
function lanes(root) {
  const clock = root.querySelector('.pass-clock');
  let began = 0;
  const tick = (time) => {
    if (!began) return;
    const share = (time - began) / 4800;
    clock.textContent = secondsAt(Math.max(0, share));
    if (share < 1) requestAnimationFrame(tick);
  };
  new IntersectionObserver(([entry]) => {
    root.classList.toggle('is-run', entry.isIntersecting);
    began = entry.isIntersecting ? performance.now() : 0;
    if (began) requestAnimationFrame(tick);
  }, { threshold: 0.6 }).observe(root);
}

if (typeof document !== 'undefined') {
  document.querySelectorAll('.multiplied').forEach(multiplied);
  if (!still()) document.querySelectorAll('.passing').forEach(lanes);
}
