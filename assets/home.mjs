import { filmProgress, glide, frameTime } from './core.mjs';

/* The film follows the scroll across the hero and the two cards. The stylesheet holds it in place;
   this file only chooses the picture. Until its first picture is ready, the still under it shows. */
const FPS = 48;
const group = document.querySelector('.film-group');
const film = group.querySelector('.film');
const video = group.querySelector('video');
let near = false, running = false, last = 0, eased = null, wanted = 0;

function progress() {
  const { top, height } = group.getBoundingClientRect();
  const bar = parseFloat(getComputedStyle(film).top) || 0;   // on a phone the film stands under the top bar
  return filmProgress([{ top: top + scrollY, height: height - bar }], scrollY, film.offsetHeight);
}

/* One seek at a time: the next is asked for when the last has landed, or fast scrolling stalls the film. */
function seek() {
  if (!video.seeking && Math.abs(video.currentTime - wanted) > 0.25 / FPS) video.currentTime = wanted;
}

function frame(now) {
  if (!near) { running = false; return; }
  const goal = progress() * video.duration;
  eased = eased === null ? goal : glide(eased, goal, Math.min(100, now - last));
  last = now;
  wanted = frameTime(eased, FPS, video.duration);
  seek();
  // the cube drifts left in the last third: a wider soft edge keeps the words beside it clean
  film.style.setProperty('--drift', Math.max(0, (eased / video.duration - 0.64) / 0.36).toFixed(3));
  requestAnimationFrame(frame);
}

function run() {
  if (near && video.duration && !running) { running = true; requestAnimationFrame(frame); }
}

function start() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || navigator.connection?.saveData) return;
  video.addEventListener('seeked', () => { video.classList.add('on'); seek(); });
  video.addEventListener('loadedmetadata', () => {
    // an iPhone paints no picture of a film that has never played
    if (navigator.maxTouchPoints) video.play().then(() => video.pause()).catch(() => {});
    run();
  }, { once: true });
  new IntersectionObserver(([entry]) => { near = entry.isIntersecting; run(); }).observe(group);
  video.preload = 'auto';
  video.load();
}

// the words and the still come first: the film is fetched only when the page has loaded
if (document.readyState === 'complete') start(); else addEventListener('load', start, { once: true });
