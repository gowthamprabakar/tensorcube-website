/* The search over the app list. The full list is asked for when the box is first used. */
const plain = (words) => words.normalize('NFD').replace(/&/g, ' and ').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
const ALSO = { msteams: 'microsoftteams', teams: 'microsoftteams', gsheets: 'googlesheets', sheets: 'googlesheets', gdrive: 'googledrive',
  drive: 'googledrive', gcal: 'googlecalendar', msoutlook: 'outlook', msexcel: 'excel', microsoftexcel: 'excel', microsoftpowerbi: 'powerbi',
  googlebigquery: 'bigquery', sfdc: 'salesforce', d365: 'dynamics365', docs: 'googledocs', gdocs: 'googledocs', calendar: 'googlecalendar' };

/* The name that was meant, or null: a whole name, the start of one, or the start of a word in one. The names in front win where several begin alike. */
export function findApp(names, typed) {
  const want = plain(typed), meant = ALSO[want] ?? want;
  if (want.length < 2) return null;
  const all = names.map((name) => [name, plain(name)]);
  const found = all.find(([, name]) => name === meant) ?? all.find(([, name]) => name.startsWith(want))
    ?? all.find(([name]) => name.split(/[^\p{L}\p{N}]+/u).some((word) => plain(word).startsWith(want)));
  return found ? found[0] : null;
}

/* "Yes" only where the whole name was typed; for a part of one, just which app is on the list. */
export function said(yes, found, typed) {
  const want = plain(typed);
  return (plain(found) === (ALSO[want] ?? want) ? yes : yes.replace('Yes. ', '')).replace('[App]', found);
}

export function start(box) {
  const root = box.closest('section'), answer = root.querySelector('.answer');
  const tiles = [...root.querySelectorAll('.app')], wall = tiles.map((tile) => tile.textContent);
  let names = wall, asked = false;
  const look = () => {
    const found = findApp(names, box.value), typed = plain(box.value).length > 1;
    root.classList.toggle('is-asked', typed);
    tiles.forEach((tile, i) => tile.classList.toggle('is-hit', wall[i] === found));
    answer.textContent = !typed ? '' : found ? said(box.dataset.yes, found, box.value) : names === wall ? '' : box.dataset.no;
    answer.classList.toggle('is-no', typed && !found);
  };
  box.addEventListener('focus', async () => {
    if (asked) return;
    asked = true;
    try { names = [...wall, ...(await (await fetch('/assets/apps/names.json')).json()).names]; } catch { asked = false; }   // offline: the wall still answers
    look();
  });
  box.addEventListener('input', look);
}

if (typeof document !== 'undefined') document.querySelectorAll('.find input').forEach(start);
