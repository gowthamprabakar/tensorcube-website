import { filmProgress, glide, frameTime, reachable } from './core.mjs';

/* The film follows the scroll across the hero and the two cards. The stylesheet holds it in place;
   this file only chooses the picture. Until its first picture is ready, the still under it shows.
   There are two copies. The light one comes first and never runs ahead of what has arrived, so a slow line makes it
   slower, not still. The sharp one follows on a wide screen and a quick line, whole, and takes over at the same picture. */
const QUICK = 4000, STUCK = 3000;   // ms: the light film arrives in that time on a quick line; no news for that long is a stop
const group = document.querySelector('.film-group');
const film = group.querySelector('.film');
let video = group.querySelector('video');
let whole = false, near = false, running = false, last = 0, eased = 0, wanted = 0, asked = 0, edge = 0, news = 0, drift = '';

function progress() {
  const { top, height } = group.getBoundingClientRect();
  const bar = parseFloat(getComputedStyle(film).top) || 0;   // on a phone the film stands under the top bar
  return filmProgress([{ top: top + scrollY, height: height - bar }], scrollY, film.offsetHeight);
}

const pieces = () => Array.from({ length: video.buffered.length }, (_, i) => [video.buffered.start(i), video.buffered.end(i)]);
const arrived = () => pieces().some(([from, to]) => from < 0.1 && to > video.duration - 0.3);

/* One seek at a time: the next is asked for when the last has landed, or fast scrolling stalls the film. */
function seek() {
  if (!video.seeking && Math.abs(video.currentTime - wanted) > 0.25 / video.dataset.fps) video.currentTime = wanted;
}

function frame(now) {
  if (!near) { running = false; return; }
  const goal = progress() * video.duration, there = whole ? [] : pieces(), end = there.length ? there[there.length - 1][1] : 0;
  if (end !== edge || !news) { edge = end; news = now; }
  const to = now - news > STUCK ? goal : reachable(goal, eased, there);
  eased = glide(eased, to, Math.min(100, now - last), to < goal ? 400 : 90);   // it arrives in portions: flow from one to the next
  last = now;
  wanted = frameTime(eased, video.dataset.fps, video.duration);
  seek();
  // the cube drifts left in the last third: a wider soft edge keeps the words beside it clean. In steps: each one paints the whole edge anew
  const wide = (Math.round(Math.max(0, (eased / video.duration - 0.64) / 0.36) * 25) / 25).toFixed(2);
  if (wide !== drift) film.style.setProperty('--drift', drift = wide);
  running = Math.abs(goal - eased) > 0.001 || video.seeking;
  if (running) requestAnimationFrame(frame);
}

function run() {
  if (near && video.duration && !running) { running = true; requestAnimationFrame((now) => { last = now - 16; frame(now); }); }
}

/* An iPhone or iPad paints no picture of a film that has never played. */
function wake(clip) {
  if (navigator.maxTouchPoints) clip.play().then(() => clip.pause()).catch(() => {});
}

async function sharpen(light) {
  const answer = await fetch(light.dataset.sharp, { priority: 'low' });
  if (!answer.ok) return;
  const sharp = light.cloneNode();
  sharp.classList.remove('on');
  sharp.src = URL.createObjectURL(await answer.blob());
  sharp.dataset.fps = 48;
  sharp.muted = true;
  sharp.preload = 'auto';
  sharp.addEventListener('loadeddata', () => { wake(sharp); sharp.currentTime = wanted; }, { once: true });
  sharp.addEventListener('seeked', () => {
    if (video === sharp) return seek();
    if (Math.abs(sharp.currentTime - wanted) > 0.05) { sharp.currentTime = wanted; return; }
    sharp.classList.add('on');
    video = sharp;
    setTimeout(() => light.remove(), 500);
  });
  light.after(sharp);
}

function start() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || navigator.connection?.saveData) return;
  const light = video;
  light.addEventListener('seeked', () => { light.classList.add('on'); if (video === light) seek(); });
  light.addEventListener('loadedmetadata', () => { wake(light); run(); }, { once: true });
  light.addEventListener('progress', () => {
    if (whole || !arrived()) return;
    whole = true;   // from now on nothing holds it back
    if (performance.now() - asked < QUICK && matchMedia('(min-width: 1024px)').matches) sharpen(light).catch(() => {});
  });
  new IntersectionObserver(([entry]) => { near = entry.isIntersecting; run(); }).observe(group);
  addEventListener('scroll', run, { passive: true });
  addEventListener('resize', run);
  asked = performance.now();
  light.preload = 'auto';
  light.load();
}

// the words and the still come first: the film is fetched only when the page has loaded
if (document.readyState === 'complete') start(); else addEventListener('load', start, { once: true });
