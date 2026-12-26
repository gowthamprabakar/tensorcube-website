/* The product pages: the eight screens that change in one place, the three answers, the tape, the memory switch. */
import { frameAt, onHold } from './play.mjs';

const BEGAN = 13 * 3600 + 48 * 60 + 13, LENGTH = 14000;   // the run began at 13:48:13; the tape plays it in 14 seconds

export function clockAt(seconds) {
  const minutes = Math.floor((BEGAN + seconds) / 60);
  return `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}`;
}

/* Every step gets the same share of the playing time: the second of the run at share p, and back. */
export function tapeAt(steps, p) {
  const at = Math.min(1, Math.max(0, p)) * (steps.length - 1), i = Math.min(Math.floor(at), steps.length - 2);
  return steps[i] + (steps[i + 1] - steps[i]) * (at - i);
}
export function shareOf(steps, seconds) {
  const i = Math.min(frameAt(steps, seconds), steps.length - 2);
  return (i + (seconds - steps[i]) / (steps[i + 1] - steps[i])) / (steps.length - 1);
}

/* What stands in the node becomes a button. */
function asButton(node, run) {
  const button = document.createElement('button');
  button.type = 'button';
  button.append(...node.childNodes);
  button.addEventListener('click', run);
  node.append(button);
  return button;
}

/* The screen of the part whose words are at the middle of the window. */
function tour(root) {
  const stops = [...root.querySelectorAll('.stop')];
  const look = new IntersectionObserver((seen) => seen.filter((one) => one.isIntersecting).forEach((one) => {
    stops.forEach((stop) => stop.classList.toggle('is-on', stop.contains(one.target)));
  }), { rootMargin: '-50% 0px -50% 0px' });
  stops.forEach((stop) => look.observe(stop.querySelector('.stop-words')));
}

/* A press shows what the card says after that answer; a second press takes it back. */
function turns(root) {
  const views = [...root.querySelector('.turn-view').children], rows = [...root.querySelectorAll('.turns li')];
  const show = (name) => views.forEach((view) => view.classList.toggle('is-on', view.dataset.view === name));
  let on = '', later = 0;
  const mark = () => rows.forEach((row) => {
    row.classList.toggle('is-on', row.dataset.turn === on);
    row.querySelector('button').setAttribute('aria-pressed', String(row.dataset.turn === on));
  });
  rows.forEach((row) => asButton(row.querySelector('h3'), () => {
    on = on === row.dataset.turn ? '' : row.dataset.turn;
    clearTimeout(later);
    if (on === 'rule') later = setTimeout(() => show('rule'), 900);   // the menu first: that is where the button is
    show(on === 'rule' ? 'menu' : on || 'wait');
    mark();
  }));
  mark();
}

/* The run as a tape: it plays once when it comes into view, and its handle can be dragged to any moment. */
function tape(root) {
  const items = [...root.querySelectorAll('.tape-steps li')], frames = [...root.querySelectorAll('.frame-at')];
  const steps = items.map((item) => Number(item.dataset.at)), deck = root.querySelector('.tape-deck');
  const play = asButton(deck.insertBefore(document.createElement('div'), deck.firstChild), () => (playing ? stop() : run()));
  const clock = document.createElement('output'), handle = document.createElement('input');
  let at = 0, share = 0, playing = false, before = 0;
  play.className = 'tape-play';
  Object.assign(handle, { type: 'range', min: 0, max: root.dataset.last, step: 1, className: 'tape-handle' });
  handle.setAttribute('aria-label', 'Time of the run');
  play.parentNode.after(clock);
  deck.querySelector('.tape-track').append(handle);
  deck.querySelector('.tape-track').removeAttribute('aria-hidden');

  const go = (seconds) => {
    at = seconds;
    const now = frameAt(steps, at);
    clock.textContent = clockAt(at);
    handle.value = at;
    handle.style.setProperty('--at', `${at / handle.max * 100}%`);
    handle.setAttribute('aria-valuetext', `${clockAt(at)} ${items[now].querySelector('span').textContent}`);
    items.forEach((item, i) => item.classList.toggle('is-now', i === now));
    frames.forEach((frame, i) => frame.classList.toggle('is-on', i === now));
  };
  const face = () => { play.classList.toggle('is-playing', playing); play.setAttribute('aria-label', playing ? 'Pause' : 'Play'); };
  const stop = () => { playing = false; face(); };
  const tick = (time) => {
    if (!playing) return;
    share += (time - (before || time)) / LENGTH;
    before = time;
    go(tapeAt(steps, share));
    if (share >= 1) stop();
    else requestAnimationFrame(tick);
  };
  const run = () => { share = at >= steps.at(-1) ? 0 : shareOf(steps, at); before = 0; playing = true; face(); requestAnimationFrame(tick); };

  handle.addEventListener('input', () => { stop(); go(Number(handle.value)); });
  root.classList.add('is-live');
  face();
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { go(steps.at(-1)); return; }
  go(0);
  const seen = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) { seen.disconnect(); if (!at) run(); } }, { threshold: 0.25 });
  seen.observe(root);
  onHold((held) => { if (held) stop(); });
}

function recall(root) {
  const button = asButton(root.querySelector('.recall-name'), () => {
    const on = root.dataset.memory !== 'on';
    root.dataset.memory = on ? 'on' : 'off';
    button.setAttribute('aria-checked', String(on));
  });
  button.setAttribute('role', 'switch');
  button.setAttribute('aria-checked', 'true');
}

if (typeof document !== 'undefined') {
  for (const [name, start] of [['.tour', tour], ['.your-turn', turns], ['.tape', tape], ['.recall', recall]]) document.querySelectorAll(name).forEach(start);
}
