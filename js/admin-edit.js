// Admin-only add / edit / delete forms used inside Documents and Training.
import { supabase, esc, toast } from './app.js';

const DOC_CATS = ['SOPs', 'Process maps', 'System guides'];

// Turn a Drive / YouTube / Loom / Vimeo link into something that plays in an iframe.
export function embedUrl(url) {
  if (!url) return null;
  let m;
  if ((m = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([\w-]{11})/))) return `https://www.youtube.com/embed/${m[1]}`;
  if ((m = url.match(/loom\.com\/(?:share|embed)\/(\w+)/))) return `https://www.loom.com/embed/${m[1]}`;
  if ((m = url.match(/vimeo\.com\/(\d+)/))) return `https://player.vimeo.com/video/${m[1]}`;
  if ((m = url.match(/\/d\/([\w-]+)/))) {
    if (url.includes('docs.google.com/document')) return `https://docs.google.com/document/d/${m[1]}/preview`;
    if (url.includes('docs.google.com/spreadsheets')) return `https://docs.google.com/spreadsheets/d/${m[1]}/preview`;
    if (url.includes('docs.google.com/presentation')) return `https://docs.google.com/presentation/d/${m[1]}/preview`;
    return `https://drive.google.com/file/d/${m[1]}/preview`;
  }
  return null;
}

function dialog() {
  let d = document.getElementById('admin-editor');
  if (!d) {
    d = document.createElement('dialog');
    d.id = 'admin-editor';
    d.className = 'editor';
    d.innerHTML = '<form method="dialog"></form>';
    document.body.appendChild(d);
    d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
  }
  return d;
}

function field(name, label, value = '', { type = 'text', hint = '', required = false, options = null, textarea = false, rows = 3 } = {}) {
  const v = esc(value ?? '');
  let input;
  if (options) input = `<select name="${name}">${options}</select>`;
  else if (textarea) input = `<textarea name="${name}" rows="${rows}"${required ? ' required' : ''}>${v}</textarea>`;
  else input = `<input name="${name}" type="${type}" value="${v}"${required ? ' required' : ''}>`;
  return `<div class="f"><label>${label}${required ? ' *' : ''}</label>${input}${hint ? `<span class="hint">${hint}</span>` : ''}</div>`;
}
const catOptions = (list, current) => {
  const all = [...new Set([...list, current].filter(Boolean))];
  return all.map((c) => `<option${c === current ? ' selected' : ''}>${esc(c)}</option>`).join('') + '<option value="__new">+ New category…</option>';
};

function open(html, onSubmit) {
  const d = dialog();
  const f = d.querySelector('form');
  f.innerHTML = html + `<div class="form-actions"><button type="button" class="btn btn-outline" data-cancel>Cancel</button><button type="submit" class="btn btn-ink" style="min-height:40px">Save</button></div>`;
  f.querySelector('[data-cancel]').onclick = () => d.close();
  // "+ New category…" option turns the select into a text box
  f.querySelectorAll('select').forEach((s) => s.addEventListener('change', () => {
    if (s.value !== '__new') return;
    const input = document.createElement('input');
    input.name = s.name; input.placeholder = 'New category name'; input.required = true;
    s.replaceWith(input); input.focus();
  }));
  // Live video preview
  const v = f.querySelector('[name="video_url"]');
  if (v) {
    const upd = () => { const u = embedUrl(v.value.trim()); f.querySelector('.preview').innerHTML = u ? `<iframe src="${esc(u)}" allow="autoplay; fullscreen" allowfullscreen></iframe>` : '<div style="height:100%;display:flex;align-items:center;justify-content:center;color:#A0A099;font-size:13px">Paste a link to preview the video</div>'; };
    v.addEventListener('change', upd); v.addEventListener('paste', () => setTimeout(upd, 50)); upd();
  }
  f.onsubmit = async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(f).entries());
    for (const k in data) if (typeof data[k] === 'string') { data[k] = data[k].trim(); if (data[k] === '') data[k] = null; }
    if (data.sort != null) data.sort = +data.sort;
    const btn = f.querySelector('[type=submit]'); btn.disabled = true;
    const ok = await onSubmit(data);
    btn.disabled = false;
    if (ok) d.close();
  };
  d.showModal();
}

async function save(table, id, data, companyId) {
  data.company_id = companyId;
  const { data: row, error } = id
    ? await supabase.from(table).update(data).eq('id', id).select().single()
    : await supabase.from(table).insert(data).select().single();
  if (error) { toast('Could not save: ' + error.message); return null; }
  toast('Saved.');
  return row;
}

export function editDocument({ ctx, row = {}, docs, onSaved }) {
  open(`<h2>${row.id ? 'Edit document' : 'Add document'}</h2>
    <p class="hint" style="margin:-6px 0 0">For <strong>${esc(ctx.company.name)}</strong></p>
    ${field('title', 'Title', row.title, { required: true })}
    <div class="grid2">
      ${field('category', 'Category', '', { options: catOptions([...DOC_CATS, ...docs.map((d) => d.category)], row.category || 'SOPs') })}
      ${field('version', 'Version', row.version || '1.0')}
    </div>
    ${field('purpose', 'What is it for? (shown as "Purpose")', row.purpose, { textarea: true })}
    ${field('drive_url', 'Google Drive link', row.drive_url, { hint: "Open the file in the client's Drive folder, click Share → Copy link, and paste it here." })}
    <div class="grid2">
      ${field('updated_on', 'Last updated', row.updated_on || new Date().toISOString().slice(0, 10), { type: 'date' })}
      ${field('sort', 'Order in list', row.sort ?? (docs.length + 1), { type: 'number' })}
    </div>`, async (data) => { const r = await save('documents', row.id, data, ctx.profile.company_id); if (r) onSaved(r); return !!r; });
}

export function editLesson({ ctx, row = {}, lessons, docs, onSaved }) {
  open(`<h2>${row.id ? 'Edit lesson' : 'Add lesson'}</h2>
    <p class="hint" style="margin:-6px 0 0">For <strong>${esc(ctx.company.name)}</strong></p>
    ${field('title', 'Title', row.title, { required: true })}
    <div class="grid2">
      ${field('category', 'Module', '', { options: catOptions(lessons.map((l) => l.category), row.category || lessons[0]?.category || 'Getting started') })}
      ${field('length', 'Length', row.length, { hint: 'e.g. 30 sec or 4 min' })}
    </div>
    ${field('video_url', 'Video link', row.video_url, { hint: "Upload the video to the client's Drive folder, then paste its link. YouTube, Loom and Vimeo links work too." })}
    <div class="preview"></div>
    ${field('about', 'What does it cover?', row.about, { textarea: true })}
    ${field('transcript', 'Transcript (one step per line)', row.transcript, { textarea: true, rows: 5, hint: 'Shown under the video and searched by the Penguin Assistant.' })}
    ${field('guide_url', 'Step-by-step guide link (optional)', row.guide_url)}
    <div class="grid2">
      ${field('related_document_id', 'Related document', '', { options: '<option value="">None</option>' + docs.map((d) => `<option value="${d.id}"${d.id === row.related_document_id ? ' selected' : ''}>${esc(d.title)}</option>`).join('') })}
      ${field('sort', 'Order in list', row.sort ?? (lessons.length + 1), { type: 'number' })}
    </div>`, async (data) => { const r = await save('lessons', row.id, data, ctx.profile.company_id); if (r) onSaved(r); return !!r; });
}

export function confirmDelete({ table, row, what, onDone }) {
  open(`<h2>Delete ${what}?</h2>
    <p style="margin:0;font-size:15px;line-height:1.6">"<strong>${esc(row.title)}</strong>" will be removed from the portal${table === 'lessons' ? ', along with everyone\'s ratings for it' : ''}. This can't be undone.</p>
    <p class="hint" style="margin:0">The file itself stays in Google Drive.</p>`, async () => {
    const { error } = await supabase.from(table).delete().eq('id', row.id);
    if (error) { toast('Could not delete: ' + error.message); return false; }
    toast('Deleted.'); onDone(); return true;
  });
  const btn = document.querySelector('#admin-editor [type=submit]');
  btn.textContent = 'Delete'; btn.className = 'btn btn-danger'; btn.style.minHeight = '40px';
}
