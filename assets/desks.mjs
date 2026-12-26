/* The desk pages and the three lists of desks: the night, the marked-up sheet, the chooser, the first tasks.
   Without this script each page shows its last moment and every word. */
import { onHold } from './play.mjs';

/* The night in steps of three quarters of a second: 01:59, then a row at each step, then the log row, then the morning. */
export function nightAt(step, rows) {
  return { clock: step < 2 ? '01:59' : step < rows + 3 ? '02:00' : '02:01', rows: Math.max(0, Math.min(rows, step - 2)), log: step >= rows + 3, dawn: step >= rows + 4 };
}

/* What stands in the box when this part (0 to 1) of the time has gone. */
export function typed(words, part) {
  return words.slice(0, Math.round(words.length * Math.min(1, part)));
}

const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

function night(root) {
  const clock = root.querySelector('.clock'), all = [...root.querySelectorAll('tbody tr')];
  const log = all.pop(), last = all.length + 11;
  let step = 0, seen = false, held = false, timer;
  const show = () => {
    const now = nightAt(step, all.length);
    clock.textContent = now.clock;
    all.forEach((row, i) => row.classList.toggle('is-off', i >= now.rows));
    log.classList.toggle('is-off', !now.log);
    root.classList.toggle('is-dark', !now.dawn);
  };
  const run = (value) => {
    held = value;
    clearInterval(timer);
    if (seen && !held) timer = setInterval(() => { step = (step + 1) % last; show(); }, 750);
  };
  if (!still()) show();
  requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('is-live')));   // the start is there at once, what follows is animated
  onHold(run);
  new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; run(held); }, { threshold: 0.2 }).observe(root);
}

function sheet(root) {
  const both = [...root.querySelectorAll('button[data-sum]')];
  const show = (sum) => { root.dataset.sum = sum; both.forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.sum === sum))); };
  both.forEach((button) => { button.hidden = false; button.addEventListener('click', () => { clearTimeout(timer); show(button.dataset.sum); }); });
  let timer;
  if (still()) return;
  show('wrong');
  new IntersectionObserver(([entry], watch) => {
    if (!entry.isIntersecting) return;
    watch.disconnect();
    timer = setTimeout(() => show('right'), 3000);
  }, { threshold: 0.35 }).observe(root);
}

/* What closes above the pressed line must not carry it away: it stays where it was on the screen. */
export function keep(line, change) {
  const top = line.getBoundingClientRect().top;
  change();
  scrollBy({ top: line.getBoundingClientRect().top - top, behavior: 'instant' });
}

function rows(root) {
  root.addEventListener('click', (event) => {
    const line = event.target.closest('summary');
    if (!line) return;
    event.preventDefault();
    keep(line, () => { line.parentNode.open = !line.parentNode.open; });
  });
}

/* One desk is open at a time. The name of each becomes the button that opens it. */
function chooser(root) {
  const desks = [...root.querySelectorAll('.choice')];
  const buttons = desks.map((desk, i) => {
    const name = desk.querySelector('h3'), button = document.createElement('button');
    button.type = 'button';
    button.append(...name.childNodes);
    button.setAttribute('aria-controls', desk.querySelector('.choice-window').id);
    button.addEventListener('click', () => keep(button, () => open(i)));
    name.append(button);
    return button;
  });
  const open = (at) => desks.forEach((desk, i) => {
    desk.classList.toggle('is-open', i === at);
    buttons[i].setAttribute('aria-expanded', String(i === at));
    if (i === at) desk.querySelector('video').currentTime = 0;
  });
  open(0);
}

/* The chosen industry types its first task into the box, over what stands there. */
function tasks(root) {
  const box = root.querySelector('textarea'), rows = [...root.querySelectorAll('.trade')];
  let frame;
  const type = (words) => {
    cancelAnimationFrame(frame);
    const start = performance.now(), length = still() ? 0 : 900;
    const go = (now) => {
      box.value = typed(words, length ? (now - start) / length : 1);
      if (box.value !== words) frame = requestAnimationFrame(go);
    };
    go(start);
  };
  const buttons = rows.map((row, i) => {
    const name = row.querySelector('h3'), button = document.createElement('button');
    button.type = 'button';
    button.append(...name.childNodes);
    button.addEventListener('click', () => choose(i));
    name.append(button);
    return button;
  });
  const choose = (at) => {
    buttons.forEach((button, i) => { button.setAttribute('aria-pressed', String(i === at)); rows[i].classList.toggle('is-on', i === at); });
    type(rows[at].querySelector('.task').textContent);
  };
  box.addEventListener('input', () => cancelAnimationFrame(frame));
  choose(0);
}

if (typeof document !== 'undefined') {
  for (const [selector, begin] of [['.night', night], ['.paper', sheet], ['.choices', chooser], ['.board', rows], ['.proof-runs', rows], ['.trades', tasks]]) document.querySelectorAll(selector).forEach(begin);
}
