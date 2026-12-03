// Training progress: "continue where you left off", badges and certificates.
// Everything here is worked out from the lessons list and the person's lesson_progress rows,
// so there is nothing extra to store.
import { esc } from './app.js';

// Modules are the lesson categories, in the order their first lesson appears.
export function modulesOf(lessons) {
  const order = [];
  for (const l of lessons) if (!order.includes(l.category)) order.push(l.category);
  return order.map((name) => ({ name, lessons: lessons.filter((l) => l.category === name) }));
}

// The next lesson to do: the first unfinished one after the last one they completed,
// otherwise the first unfinished one anywhere.
export function nextLesson(lessons, mineMap) {
  const done = lessons.filter((l) => mineMap.has(l.id));
  if (!done.length) return lessons[0] || null;
  const last = done.reduce((a, b) => (new Date(mineMap.get(b.id).completed_at) > new Date(mineMap.get(a.id).completed_at) ? b : a));
  const i = lessons.indexOf(last);
  return lessons.slice(i + 1).find((l) => !mineMap.has(l.id)) || lessons.find((l) => !mineMap.has(l.id)) || null;
}

export function moduleStatus(lessons, mineMap) {
  return modulesOf(lessons).map((m) => {
    const rows = m.lessons.map((l) => mineMap.get(l.id)).filter(Boolean);
    const complete = m.lessons.length > 0 && rows.length === m.lessons.length;
    const finishedOn = complete ? rows.map((r) => r.completed_at).sort().at(-1) : null;
    const score = rows.length ? Math.round(rows.reduce((a, r) => a + r.rating, 0) / rows.length * 20) : null;
    return { ...m, done: rows.length, complete, finishedOn, score };
  });
}

// Badges. "test" says whether it's earned; "hint" shows on locked badges.
const BADGES = [
  { id: 'first', emoji: '🐧', name: 'First steps', hint: 'Complete your first lesson', test: (s) => s.done >= 1 },
  { id: 'quarter', emoji: '🚀', name: 'Off and running', hint: 'Complete 25% of your training', test: (s) => s.pct >= 25 },
  { id: 'module', emoji: '🎓', name: 'Module master', hint: 'Finish a whole module', test: (s) => s.modulesDone >= 1 },
  { id: 'half', emoji: '⭐', name: 'Halfway hero', hint: 'Complete 50% of your training', test: (s) => s.pct >= 50 },
  { id: 'sharp', emoji: '🧠', name: 'Sharp mind', hint: 'Score 80% or more across 5+ lessons', test: (s) => s.done >= 5 && s.score >= 80 },
  { id: 'all', emoji: '🏆', name: 'Fully trained', hint: 'Complete every lesson', test: (s) => s.total > 0 && s.done === s.total },
];

export function summary(lessons, mineMap) {
  const rows = lessons.map((l) => mineMap.get(l.id)).filter(Boolean);
  const done = rows.length, total = lessons.length;
  const score = done ? Math.round(rows.reduce((a, r) => a + r.rating, 0) / done * 20) : 0;
  const modulesDone = moduleStatus(lessons, mineMap).filter((m) => m.complete).length;
  return { done, total, pct: total ? Math.round(done / total * 100) : 0, score, modulesDone };
}

export function badges(lessons, mineMap) {
  const s = summary(lessons, mineMap);
  return BADGES.map((b) => ({ ...b, earned: b.test(s) }));
}

// Badges earned by going from "before" to "after" (used for the celebration after completing a lesson)
export function newBadges(lessons, before, after) {
  const was = new Set(badges(lessons, before).filter((b) => b.earned).map((b) => b.id));
  return badges(lessons, after).filter((b) => b.earned && !was.has(b.id));
}

export function badgeRow(list, { size = 'md' } = {}) {
  return `<div class="badges ${size}">${list.map((b) => `
    <div class="badge${b.earned ? ' earned' : ''}" title="${esc(b.earned ? b.name : 'Locked: ' + b.hint)}">
      <span class="em" aria-hidden="true">${b.earned ? b.emoji : '🔒'}</span>
      <span class="nm">${esc(b.name)}</span>
      <span class="ht">${esc(b.earned ? 'Earned' : b.hint)}</span>
    </div>`).join('')}</div>`;
}

export const certUrl = (module) => 'certificate.html?module=' + encodeURIComponent(module);

// A short celebration pop-up with confetti
export function celebrate(title, body, actionHtml = '') {
  const wrap = document.createElement('div');
  wrap.className = 'celebrate';
  wrap.setAttribute('role', 'dialog');
  wrap.setAttribute('aria-label', title);
  wrap.innerHTML = `<div class="card">
      <div class="big" aria-hidden="true">🎉</div>
      <h2>${esc(title)}</h2>
      <p>${body}</p>
      <div class="row">${actionHtml}<button type="button" class="btn btn-outline" data-close>Keep going</button></div>
    </div>`;
  const colors = ['#FBAF2A', '#0B0B0C', '#EE2C3C', '#E7F6EE', '#ECEEFB'];
  for (let i = 0; i < 60; i++) {
    const c = document.createElement('i');
    c.className = 'confetti';
    c.style.left = Math.random() * 100 + 'vw';
    c.style.background = colors[i % colors.length];
    c.style.animationDelay = Math.random() * 0.6 + 's';
    c.style.transform = `rotate(${Math.random() * 360}deg)`;
    wrap.appendChild(c);
  }
  wrap.addEventListener('click', (e) => { if (e.target === wrap || e.target.closest('[data-close]')) wrap.remove(); });
  document.body.appendChild(wrap);
  wrap.querySelector('[data-close]').focus();
}
