import { sectionProgress, stepIndex, stepPoint } from './core.mjs';

/* Three home chapters hold still while the scroll goes through their steps. The step that is lit carries .on, those
   before it .was, and the light on the glass goes to the place that step names. All of it shows only with .steps on
   the page, so without this file the chapters are plain sections. */
const LISTS = { '.ch-parts': ['.part-list', '.parts'], '.ch-record': ['.trail'], '.ch-charge': ['.lights'] };
const pinned = matchMedia('(min-width: 1024px) and (min-height: 620px) and (scripting: enabled) and (prefers-reduced-motion: no-preference)');
const chapters = [], stages = [], classes = document.documentElement.classList;
const holds = () => pinned.matches && classes.contains('steps');

/* Do any words of a chapter sit on others? That happens when only the text is made larger, not the page. */
function crowded(stage) {
  const blocks = [...stage.querySelectorAll(':scope > :not(.ch-pic, .lit), figure')].map((block) => {
    const { left, right, top, height } = block.getBoundingClientRect();
    return { left, right, top, bottom: top + Math.max(height, block.scrollHeight) };
  });
  return blocks.some((a, i) => blocks.slice(i + 1).some((b) =>
    Math.min(a.right, b.right) - Math.max(a.left, b.left) > 2 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 2));
}

function follow(chapter, lists) {
  const rows = lists.map((list) => [...chapter.querySelector(list).children]);
  const light = chapter.querySelector('.lit'), n = rows[0].length;
  let lit = -1;
  stages.push(chapter.querySelector('.stage'));
  const box = () => ({ top: chapter.getBoundingClientRect().top + scrollY, height: chapter.offsetHeight });

  function show() {
    const now = stepIndex(sectionProgress(box(), scrollY, innerHeight), n);
    if (now === lit) return;
    lit = now;
    for (const row of rows) row.forEach((step, i) => { step.classList.toggle('on', i === lit); step.classList.toggle('was', i < lit); });
    if (rows.length > 1) rows[0].forEach((name, i) => name.setAttribute('aria-current', i === lit));
    if (light) light.style.cssText = rows[0][lit].style.cssText;
  }
  function go(i, behavior) {
    const { top, height } = box();
    scrollTo({ top: top + stepPoint(i, n) * (height - innerHeight), behavior });
  }

  for (const row of rows) row.forEach((step, i) => step.addEventListener('focusin', (e) => {
    if (holds() && i !== lit && e.target.matches(':focus-visible')) go(i, 'instant');
  }));
  if (rows.length > 1) rows[0].forEach((name, i) => name.addEventListener('click', (e) => {
    if (!holds() || e.metaKey || e.ctrlKey || e.shiftKey) return;   // with a key held the browser opens a new tab
    e.preventDefault();
    go(i, 'smooth');
  }));
  // an address that ends in the name of a part opens on that part
  addEventListener('load', () => {
    const i = rows.map((row) => row.findIndex((step) => step.id && '#' + step.id === location.hash)).find((at) => at >= 0);
    if (holds() && i !== undefined) go(i, 'instant');
  });
  chapters.push(show);
  show();
}

classes.add('steps');
for (const [name, lists] of Object.entries(LISTS)) {
  const chapter = document.querySelector(name);
  if (chapter) follow(chapter, lists);
}
const update = () => { if (holds()) for (const show of chapters) show(); };
function fit() {
  classes.add('steps');
  if (pinned.matches && stages.some(crowded)) classes.remove('steps');
  update();
}
addEventListener('scroll', update, { passive: true });
addEventListener('resize', fit);
document.fonts.ready.then(fit);
