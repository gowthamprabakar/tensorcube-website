export const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);

export function sectionProgress(section, scrollY, vh) {
  const usable = section.height - vh;
  if (scrollY < section.top) return 0;
  if (usable <= 0) return 1;
  return clamp01((scrollY - section.top) / usable);
}

/* Which of n steps the scroll is at: a short lead-in on the first, a short hold on the last. */
export function stepIndex(p, n, { lead = 0.08, tail = 0.06 } = {}) {
  const t = (p - lead) / (1 - lead - tail);
  const i = Math.floor(t * n);
  return i < 0 ? 0 : i > n - 1 ? n - 1 : i;
}

/* The middle of step i: where a jump to it goes. */
export function stepPoint(i, n, { lead = 0.08, tail = 0.06 } = {}) {
  return lead + ((i + 0.5) / n) * (1 - lead - tail);
}

/* A film runs over the whole scroll of its chapters, the hand-over between two of them included, so it never
   stands still while the page moves. The heights are in the same unit as vh. */
export function filmProgress(sections, scrollY, vh) {
  const first = sections[0], last = sections[sections.length - 1];
  const length = last.top + last.height - vh - first.top;
  return length <= 0 ? 0 : clamp01((scrollY - first.top) / length);
}

/* Eases towards the target by elapsed time, so 60 and 120 Hz screens glide alike. */
export function glide(current, target, ms, settle = 90) {
  return target + (current - target) * Math.exp(-ms / settle);
}

/* The middle of the frame that time falls in: two scroll steps inside one frame ask for no second seek. */
export function frameTime(t, fps, duration) {
  const last = Math.round(duration * fps) - 1;
  return (Math.min(last, Math.max(0, Math.floor(t * fps))) + 0.5) / fps;
}

/* How far a film may go on what has arrived: a step past the edge would drop the download and stand still for a new one.
   ranges are the pieces that are there, [from, to] in seconds; at is where the film stands. */
export function reachable(goal, at, ranges) {
  const piece = ranges.find(([from, to]) => at >= from - 0.1 && at <= to + 0.1);
  const there = ranges.some(([from, to]) => goal >= from && goal <= to - 0.15);
  return there || !piece || goal < piece[1] - 0.15 ? goal : Math.max(at, piece[1] - 0.15);
}
