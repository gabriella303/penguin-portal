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
  const ctx = { user, profile, company: company || { name: 'Your company' }, isAdmin: profile.role === 'admin' };
  if (ctx.isAdmin) mountAdminControls(ctx);
  return ctx;
}

// Admins get an organisation switcher and a "Manage content" link wherever the page has room for them.
async function mountAdminControls(ctx) {
  const { data: companies = [] } = await supabase.from('companies').select('id,name').order('name');
  const box = document.createElement('div');
  box.className = 'admin-box';
  box.innerHTML = `
    <label class="admin-label" for="org-switch">Viewing as admin</label>
    <select id="org-switch" class="admin-select">
      ${(companies || []).map((c) => `<option value="${c.id}"${c.id === ctx.profile.company_id ? ' selected' : ''}>${esc(c.name)}</option>`).join('')}
    </select>
    <a href="manage.html" class="admin-link">⚙ Manage content &amp; users</a>`;
  const slot = document.getElementById('admin-slot') || document.querySelector('.sidebar nav.sections');
  if (!slot) return;
  if (slot.id === 'admin-slot') slot.replaceWith(box); else slot.after(box);
  box.querySelector('#org-switch').addEventListener('change', async (e) => {
    const { error } = await supabase.from('profiles').update({ company_id: e.target.value }).eq('id', ctx.profile.id);
    if (error) return toast('Could not switch: ' + error.message);
    location.reload();
  });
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
  chat: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path><path d="M8 9h8"></path><path d="M8 13h5"></path>',
};
export const icon = (name, size = 20, stroke = 'currentColor') =>
  `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${stroke}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICONS[name]}</svg>`;

// Logo + the four section buttons at the top of the sidebar.
export function sidebarTop(active) {
  const tint = { documents: 'var(--lavender)', training: 'var(--mint)', chat: 'var(--butter)' };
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

document.addEventListener('click', (e) => {
  const so = e.target.closest('[data-signout]');
  if (so) { e.preventDefault(); signOut(); }
});
