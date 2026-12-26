/* The page on sandboxes: plays the life of one computer, and hands over the mouse. Without it the life stands where the
   agent asks, and the mouse stays with the agent. */
import { hold, onHold } from './play.mjs';

export function after(step, count) {
  return (step + 1) % count;
}

/* How long the life stands at a step, in milliseconds. */
export function stays(step) {
  return { 0: 1900, 5: 3200, 6: 2300, 7: 2600 }[step] ?? 1600;
}

export function clampTo(value, low, high) {
  return Math.min(high, Math.max(low, value));
}

function life(root) {
  const steps = [...root.querySelectorAll('.life-line li')], looks = [...root.querySelectorAll('.life-screen img')];
  let at = Number(root.dataset.step), timer = 0, seen = false, held = false;
  const go = (step) => {
    at = step;
    root.dataset.step = at;
    steps.forEach((item, i) => { item.classList.toggle('is-now', i === at); item.classList.toggle('is-past', i < at); });
    const frame = steps[at].dataset.frame;
    if (frame !== '0') looks.forEach((look) => look.classList.toggle('is-on', look.dataset.frame === frame));   // the last picture goes out with the screen
  };
  const run = () => {
    clearTimeout(timer);
    if (seen && !held) timer = setTimeout(() => { go(after(at, steps.length)); run(); }, stays(at));
  };
  steps.forEach((item, i) => {
    const jump = document.createElement('button');
    jump.type = 'button';
    jump.append(...item.childNodes);
    jump.addEventListener('click', () => { hold(true); go(i); });   // who presses a step wants to look at it
    item.append(jump);
  });
  onHold((value) => { held = value; run(); });
  if (!held) go(0);
  new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; run(); }, { threshold: 0.25 }).observe(root.querySelector('.life-box'));
}

function seat(root) {
  const key = root.querySelector('.seat-key'), say = root.querySelector('.seat-say'), screen = root.querySelector('.seat-screen'), mine = root.querySelector('.mouse-you');
  let timer = 0;
  const move = (x, y) => { mine.style.left = `${clampTo(x, 0, 1) * 100}%`; mine.style.top = `${clampTo(y, 0, 1) * 100}%`; };
  key.hidden = false;
  key.addEventListener('click', () => {
    const taken = root.classList.toggle('is-taken');
    key.textContent = taken ? 'Hand back' : 'Take over';
    say.textContent = taken ? 'You are in control' : 'Agent working: looking at the screen';
    clearTimeout(timer);
    root.classList.toggle('is-looking', !taken);
    if (!taken) timer = setTimeout(() => { root.classList.remove('is-looking'); say.textContent = 'Agent working'; }, 1600);
  });
  for (const kind of ['pointerdown', 'pointermove']) {
    screen.addEventListener(kind, (event) => {
      const { left, top, width, height } = screen.getBoundingClientRect();
      move((event.clientX - left) / width, (event.clientY - top) / height);
    });
  }
  move(0.62, 0.58);
}

if (typeof document !== 'undefined') {
  document.querySelectorAll('.life').forEach(life);
  document.querySelectorAll('.seat').forEach(seat);
}
