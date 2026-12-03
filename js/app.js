// Shared code for every page of the portal.
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

// Your Supabase project. The publishable key is safe to have in the browser.
const SUPABASE_URL = 'https://pzmfhtneebjjdgqgtcub.supabase.co';
const SUPABASE_KEY = 'sb_publishable_ZRUOA8QJPzx-zb1b9KeUAg_UUdZiq1_';

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const initials = (name) => (name || '?').trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase();

export const firstName = (name) => (name || '').trim().split(/\s+/)[0] || 'there';

export function toast(msg) {
  const t = document.createElement('div');
  t.className = 'toast';
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 2800);
}

export function fmtDate(d) {
  if (!d) return '';
  return new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

// Signed-in user, their profile and their company. Sends them to the login page if not signed in.
export async function requireUser() {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) { location.replace('index.html'); return new Promise(() => {}); }
  const user = session.user;
  let { data: profile } = await supabase.from('profiles').select('*').eq('id', user.id).maybeSingle();
  if (!profile) profile = { id: user.id, full_name: user.user_metadata?.full_name || user.email, email: user.email, company_id: null };
  let company = null;
  if (profile.company_id) {
    const { data } = await supabase.from('companies').select('*').eq('id', profile.company_id).maybeSingle();
    company = data;
  }
  const role = profile.role || 'client';
  const ctx = {
    user, profile, company: company || { name: 'Your company' }, role,
    isAdmin: role === 'admin' || role === 'super_admin',   // can manage content and people
    isSuper: role === 'super_admin',                        // every organisation, can add admins and organisations
  };
  await mountOrgControls(ctx);
  return ctx;
}

// Every page with a top bar says which client you're looking at.
function mountClientBadge(ctx) {
  if (document.body.dataset.noClientPill !== undefined) return;
  const first = document.querySelector('.topbar > :first-child');
  if (!first) return;
  const pill = document.createElement('span');
  pill.className = 'client-pill' + (ctx.isAdmin ? ' admin' : '');
  pill.innerHTML = ctx.isAdmin
    ? `<span class="tag">Admin view</span><strong>${esc(ctx.company.name)}</strong>`
    : `<strong>${esc(ctx.company.name)}</strong>`;
  // Keep the pill outside the breadcrumb, which pages rewrite as you click around
  const wrap = document.createElement('div');
  wrap.className = 'topleft';
  first.before(wrap);
  wrap.append(pill, first);
}

// Each page calls this once everything it shows has loaded, so the page appears in one go.
export function pageReady() { document.body.classList.add('ready'); }

export const ROLE_LABEL = { client: 'User', admin: 'Admin', super_admin: 'Super admin' };

// Anyone with more than one organisation (and every admin) gets a switcher next to the logo.
// Admins also get the Settings button. The list only holds organisations this person may open.
async function mountOrgControls(ctx) {
  const { data: companies = [] } = await supabase.from('companies').select('id,name').order('name');
  const list = companies || [];
  if (ctx.isAdmin) mountAdminBits();
  if (list.length < 2 && !ctx.isAdmin) return;
  const current = list.find((c) => c.id === ctx.profile.company_id) || { name: ctx.company.name };
  const wrap = document.createElement('div');
  wrap.className = 'client-switch';
  wrap.innerHTML = `
    <button type="button" class="cs-btn" aria-haspopup="listbox" aria-expanded="false" title="Switch ${ctx.isAdmin ? 'client' : 'organisation'}">
      <span class="cs-name">${esc(current.name)}</span><span class="cs-chev" aria-hidden="true"></span>
    </button>
    <ul class="cs-menu" role="listbox" hidden>
      <li class="cs-head">Switch ${ctx.isAdmin ? 'client' : 'organisation'}</li>
      ${list.map((c) => `<li role="option" tabindex="-1" data-id="${c.id}" aria-selected="${c.id === ctx.profile.company_id}">
        <span>${esc(c.name)}</span>${c.id === ctx.profile.company_id ? '<span class="cs-tick" aria-hidden="true">✓</span>' : ''}</li>`).join('')}
    </ul>`;
  const slot = document.getElementById('admin-slot');
  const logo = document.querySelector('.sidebar .logo > a:first-child');
  if (slot) slot.replaceWith(wrap); else if (logo) logo.after(wrap);

  const btn = wrap.querySelector('.cs-btn'), menu = wrap.querySelector('.cs-menu');
  const items = () => [...menu.querySelectorAll('[role=option]')];
  const setOpen = (open) => {
    menu.hidden = !open; btn.setAttribute('aria-expanded', open);
    if (open) (menu.querySelector('[aria-selected=true]') || items()[0])?.focus();
  };
  const choose = async (id) => {
    setOpen(false);
    if (!id || id === ctx.profile.company_id) return;
    wrap.querySelector('.cs-name').textContent = 'Switching…';
    const { error } = await supabase.from('profiles').update({ company_id: id }).eq('id', ctx.profile.id);
    if (error) { wrap.querySelector('.cs-name').textContent = current.name; return toast('Could not switch: ' + error.message); }
    location.reload();
  };
  btn.addEventListener('click', (e) => { e.stopPropagation(); setOpen(menu.hidden); });
  menu.addEventListener('click', (e) => { const li = e.target.closest('[role=option]'); if (li) choose(li.dataset.id); });
  menu.addEventListener('keydown', (e) => {
    const all = items(), i = all.indexOf(document.activeElement);
    if (e.key === 'ArrowDown') { e.preventDefault(); all[Math.min(i + 1, all.length - 1)]?.focus(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); all[Math.max(i - 1, 0)]?.focus(); }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(document.activeElement?.dataset.id); }
    else if (e.key === 'Escape') { setOpen(false); btn.focus(); }
  });
  document.addEventListener('click', (e) => { if (!wrap.contains(e.target)) setOpen(false); });
}

function mountAdminBits() {
  // Settings shortcut in the sidebar's section buttons
  const nav = document.querySelector('.sidebar nav.sections');
  if (nav && !nav.querySelector('[data-settings]')) {
    const here = location.pathname.endsWith('manage.html');
    nav.insertAdjacentHTML('beforeend', `<a href="manage.html" data-settings aria-label="Settings" title="Settings"${here ? ' aria-current="page" style="background:var(--g200)"' : ''}>${icon('settings')}</a>`);
  }
  document.querySelectorAll('[data-admin-only]').forEach((el) => { el.hidden = false; });
}

export async function signOut() {
  await supabase.auth.signOut();
  location.replace('index.html');
}

// Knowledge score: ratings 1-5 become 20%-100%.
export const scoreOf = (rows) => rows.length ? Math.round(rows.reduce((a, r) => a + r.rating, 0) / rows.length * 20) : null;

const ICONS = {
  home: '<path d="M3 10.5 12 3l9 7.5"></path><path d="M5 9.5V21h14V9.5"></path>',
  documents: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><path d="M14 2v6h6"></path><path d="M8 13h8"></path><path d="M8 17h5"></path>',
  training: '<rect x="2" y="5" width="20" height="14" rx="3"></rect><path d="M10 9.5v5l4.5-2.5z"></path>',
  settings: '<circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"></path>',
  messages: '<path d="M4 4h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-5 4v-4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z"></path><circle cx="8" cy="11" r="1"></circle><circle cx="12" cy="11" r="1"></circle><circle cx="16" cy="11" r="1"></circle>',
  chat: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path><path d="M8 9h8"></path><path d="M8 13h5"></path>',
};
export const icon = (name, size = 20, stroke = 'currentColor') =>
  `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${stroke}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICONS[name]}</svg>`;

// Logo + the four section buttons at the top of the sidebar.
export function sidebarTop(active) {
  const tint = { documents: 'var(--lavender)', training: 'var(--mint)', chat: 'var(--butter)', messages: 'var(--pink)' };
  const link = (key, href, label) =>
    `<a href="${href}" aria-label="${label}" title="${label}"${active === key ? ` aria-current="page" style="background:${tint[key]}"` : ''}>${icon(key)}</a>`;
  return `
    <div class="logo">
      <a href="home.html" style="display:inline-flex"><img src="assets/logo-full.png" alt="The Penguin Group"></a>
      <a href="#" class="signout" data-signout>Sign out</a>
    </div>
    <nav class="sections" aria-label="Sections">
      ${link('home', 'home.html', 'Home')}
      ${link('documents', 'documents.html', 'Documents')}
      ${link('training', 'training.html', 'Training')}
      ${link('chat', 'chat.html', 'Penguin Assistant')}
    </nav>`;
}

// How many conversations have a reply from the other side since this person last opened them.
export async function unreadCount(ctx) {
  let q = supabase.from('conversations').select('id,last_message_at,last_sender_role');
  if (!ctx.isAdmin) q = q.eq('company_id', ctx.profile.company_id);
  const [{ data: convs, error }, { data: reads }] = await Promise.all([
    q, supabase.from('conversation_reads').select('conversation_id,last_read_at').eq('user_id', ctx.profile.id),
  ]);
  if (error) return 0;   // messages not set up yet
  const seen = new Map((reads || []).map((r) => [r.conversation_id, r.last_read_at]));
  const mySide = ctx.isAdmin ? 'team' : 'client';
  return (convs || []).filter((c) => c.last_sender_role && c.last_sender_role !== mySide
    && (!seen.has(c.id) || new Date(c.last_message_at) > new Date(seen.get(c.id)))).length;
}

// Red number on the Chat to Penguin button
export async function showUnread(ctx) {
  const n = await unreadCount(ctx);
  document.querySelectorAll('a[href="messages.html"]').forEach((a) => {
    a.querySelector('.count-dot')?.remove();
    if (n) a.insertAdjacentHTML('beforeend', `<span class="count-dot" aria-label="${n} unread">${n}</span>`);
  });
  return n;
}

document.addEventListener('click', (e) => {
  const so = e.target.closest('[data-signout]');
  if (so) { e.preventDefault(); signOut(); }
});
