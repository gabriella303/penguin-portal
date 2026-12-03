// Builds the knowledge report as an email-safe HTML message.
// Email apps ignore <style> blocks, CSS variables, flexbox and grid, so everything
// here is plain tables with inline styles. Colours match css/portal.css.

import { esc } from './app.js';

const C = {
  ink: '#0B0B0C', amber: '#FBAF2A', red: '#EE2C3C', redText: '#A3121F', pink: '#FCEBEC',
  mint: '#E7F6EE', mintText: '#0E6B42', butter: '#FDEFC8', lavender: '#ECEEFB', cream: '#FDF4E7',
  g50: '#F7F7F5', g100: '#EFEFEC', g200: '#E2E2DD', g500: '#71716B', g600: '#52524C', g700: '#383833',
};
const FONT = "'Poppins','Segoe UI',Arial,Helvetica,sans-serif";
const BODY = "'Inter','Segoe UI',Arial,Helvetica,sans-serif";
const WEAK = 60;

const pctTxt = (v) => (v === null || v === undefined ? '–' : v + '%');

// A progress bar made from table cells (works in Outlook, Gmail and Apple Mail)
function bar(pct, color, height = 8) {
  const p = Math.max(0, Math.min(100, Math.round(pct || 0)));
  const cell = (w, bg) => `<td width="${w}%" style="width:${w}%;height:${height}px;background:${bg};font-size:0;line-height:0;border-radius:${height / 2}px">&nbsp;</td>`;
  const cells = p === 0 ? cell(100, C.g100) : p === 100 ? cell(100, color) : cell(p, color) + cell(100 - p, C.g100);
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:separate;background:${C.g100};border-radius:${height / 2}px"><tr>${cells}</tr></table>`;
}

function pill(text, bg, fg) {
  return `<span style="display:inline-block;padding:4px 10px;border-radius:999px;background:${bg};color:${fg};font-family:${BODY};font-size:12px;font-weight:600;white-space:nowrap">${text}</span>`;
}

function lessonStatus(r) {
  if (r.pct === null) return pill('Not started', C.g100, C.g600);
  if (r.pct < WEAK) return pill('&#9888; Needs attention', C.pink, C.redText);
  return pill('On track', C.mint, C.mintText);
}

function personStatus(done, total, score) {
  if (!done) return pill('Not started', C.g100, C.g600);
  if (score !== null && score < WEAK) return pill('&#9888; Needs support', C.pink, C.redText);
  if (done >= total && total) return pill('&#10003; All done', C.mint, C.mintText);
  return pill('In progress', C.butter, '#7A5200');
}

function statTile(label, big, small, bg) {
  return `<td valign="top" width="33%" style="padding:4px">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${bg};border-radius:16px"><tr><td style="padding:14px 14px 14px">
      <div style="font-family:${BODY};font-size:13px;font-weight:600;color:${C.ink}">${label}</div>
      <div style="font-family:${FONT};font-size:32px;line-height:1.15;font-weight:800;color:${C.ink};padding:6px 0 4px">${big}</div>
      <div style="font-family:${BODY};font-size:12px;line-height:1.4;color:${C.g600}">${small}</div>
    </td></tr></table>
  </td>`;
}

function sectionTitle(text) {
  return `<tr><td style="padding:28px 24px 10px;font-family:${FONT};font-size:18px;font-weight:700;color:${C.ink}">${text}</td></tr>`;
}

/**
 * @param {object} d
 *  company, sender (profile), lessons rows [{title, pct, n}], team [{full_name, done, score}],
 *  notes [{note, who, lesson}], teamScore, total, reportUrl
 */
export function buildReportEmail(d) {
  const { company, sender, rows, team, notes, teamScore, total, reportUrl } = d;
  const weak = rows.filter((r) => r.pct !== null && r.pct < WEAK);
  const untouched = rows.filter((r) => r.pct === null);
  const notStarted = team.filter((p) => !p.done);
  const doneSum = team.reduce((a, p) => a + p.done, 0);
  const possible = team.length * total;
  const teamCompletion = possible ? Math.round((doneSum / possible) * 100) : 0;
  const finishedAll = team.filter((p) => total && p.done >= total).length;
  const date = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

  // Alert banner: the "beware, there's an issue" part
  const issues = [];
  if (weak.length) issues.push(`<strong>${weak.length} lesson${weak.length > 1 ? 's' : ''}</strong> scored under ${WEAK}%: ${weak.map((r) => esc(r.title)).join(', ')}`);
  if (notStarted.length) issues.push(`<strong>${notStarted.length} team member${notStarted.length > 1 ? 's have' : ' has'} not started</strong> any training: ${notStarted.map((p) => esc(p.full_name)).join(', ')}`);
  if (notes.length) issues.push(`<strong>${notes.length} note${notes.length > 1 ? 's' : ''}</strong> from the team about things that were unclear (see below)`);

  const banner = issues.length
    ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${C.pink};border-left:6px solid ${C.red};border-radius:12px"><tr><td style="padding:16px 20px">
        <div style="font-family:${FONT};font-size:16px;font-weight:700;color:${C.redText};padding-bottom:6px">&#9888;&#65039; Heads up: ${issues.length === 1 ? 'one thing needs' : issues.length + ' things need'} your attention</div>
        ${issues.map((t) => `<div style="font-family:${BODY};font-size:14px;line-height:1.55;color:${C.g700};padding:3px 0">&bull;&nbsp; ${t}</div>`).join('')}
      </td></tr></table>`
    : `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${C.mint};border-left:6px solid ${C.mintText};border-radius:12px"><tr><td style="padding:16px 20px">
        <div style="font-family:${FONT};font-size:16px;font-weight:700;color:${C.mintText}">&#10003; All on track</div>
        <div style="font-family:${BODY};font-size:14px;line-height:1.55;color:${C.g700};padding-top:4px">No lessons are flagged and everyone has started their training.</div>
      </td></tr></table>`;

  const lessonRows = rows.map((r, i) => {
    const bad = r.pct !== null && r.pct < WEAK;
    return `<tr style="background:${bad ? '#FFF7F7' : i % 2 ? C.g50 : '#ffffff'}">
      <td style="padding:12px 14px;border-top:1px solid ${C.g200};font-family:${BODY};font-size:14px;font-weight:500;color:${C.ink}">${esc(r.title)}<div style="font-size:12px;font-weight:400;color:${C.g500};padding:2px 0 6px">${r.n} of ${team.length} rated</div>${lessonStatus(r)}</td>
      <td width="40%" style="padding:12px 14px;border-top:1px solid ${C.g200}">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
          <td>${bar(r.pct, bad ? C.red : C.ink)}</td>
          <td width="44" align="right" style="font-family:${BODY};font-size:13px;font-weight:600;color:${bad ? C.redText : C.ink};padding-left:8px">${pctTxt(r.pct)}</td>
        </tr></table>
      </td>
    </tr>`;
  }).join('');

  const teamRows = team.map((p) => {
    const low = p.score !== null && p.score < WEAK;
    const pctDone = total ? Math.round((p.done / total) * 100) : 0;
    const initials = (p.full_name || '?').trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
    return `<tr>
      <td width="44" style="padding:12px 0 12px 14px;border-top:1px solid ${C.g200}">
        <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td width="34" height="34" align="center" valign="middle" style="width:34px;height:34px;border-radius:17px;background:${C.ink};color:${C.amber};font-family:${FONT};font-size:12px;font-weight:700">${esc(initials)}</td></tr></table>
      </td>
      <td style="padding:12px 14px;border-top:1px solid ${C.g200};font-family:${BODY}">
        <div style="font-size:14px;font-weight:600;color:${C.ink}">${esc(p.full_name)}</div>
        <div style="font-size:12px;color:${C.g500};padding:2px 0 6px">${p.done} of ${total} lessons &middot; understanding ${pctTxt(p.score)}</div>
        ${bar(pctDone, low ? C.red : C.amber, 6)}
        <div style="padding-top:8px">${personStatus(p.done, total, p.score)}</div>
      </td>
    </tr>`;
  }).join('');

  const notesBlock = notes.length ? `
    ${sectionTitle('What the team said was unclear')}
    <tr><td style="padding:0 24px">
      ${notes.map((n) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-bottom:8px;background:${C.cream};border-radius:12px"><tr><td style="padding:12px 16px;font-family:${BODY}">
        <div style="font-size:14px;line-height:1.55;color:${C.ink}">&ldquo;${esc(n.note)}&rdquo;</div>
        <div style="font-size:12px;color:${C.g500};padding-top:4px">${esc(n.who)} &middot; ${esc(n.lesson)}</div>
      </td></tr></table>`).join('')}
    </td></tr>` : '';

  const nextSteps = [];
  if (weak.length) nextSteps.push(`Book a refresher on <strong>${esc(weak[0].title)}</strong>${weak.length > 1 ? ` and ${weak.length - 1} other flagged lesson${weak.length > 2 ? 's' : ''}` : ''}.`);
  if (notStarted.length) nextSteps.push(`Nudge ${notStarted.map((p) => esc(p.full_name.split(' ')[0])).join(', ')} to start their training.`);
  if (untouched.length) nextSteps.push(`${untouched.length} lesson${untouched.length > 1 ? 's haven’t' : ' hasn’t'} been rated by anyone yet.`);
  if (notes.length) nextSteps.push('Reply to the questions above, or update the matching SOP or transcript.');

  const html = `<!doctype html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Knowledge report – ${esc(company.name)}</title></head>
<body style="margin:0;padding:0;background:${C.g100}">
<div style="display:none;max-height:0;overflow:hidden">${issues.length ? `${issues.length} item${issues.length > 1 ? 's' : ''} need attention · ` : ''}Team score ${pctTxt(teamScore)} · ${teamCompletion}% of training done</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${C.g100}"><tr><td align="center" style="padding:16px 6px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:640px;background:#ffffff;border-radius:20px;overflow:hidden">

  <tr><td style="background:${C.ink};padding:22px 24px">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
      <td style="font-family:${FONT};font-size:16px;font-weight:700;color:#ffffff">The Penguin Group<span style="color:${C.amber}">.</span></td>
      <td align="right" style="font-family:${BODY};font-size:12px;color:#BDBDB6">Client portal &middot; ${esc(date)}</td>
    </tr></table>
  </td></tr>
  <tr><td style="background:${C.amber};height:4px;font-size:0;line-height:0">&nbsp;</td></tr>

  <tr><td style="padding:28px 24px 4px">
    <div style="font-family:${FONT};font-size:28px;line-height:1.2;font-weight:700;color:${C.ink}">Knowledge report<span style="color:${C.amber}">.</span></div>
    <div style="font-family:${BODY};font-size:15px;line-height:1.6;color:${C.g600};padding-top:6px">Where <strong style="color:${C.ink}">${esc(company.name)}</strong> is up to with training on its new system, sent by ${esc(sender.full_name || sender.email || 'a team member')}.</div>
  </td></tr>

  <tr><td style="padding:18px 24px 4px">${banner}</td></tr>

  <tr><td style="padding:14px 20px 0">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
      ${statTile('Team knowledge score', pctTxt(teamScore), teamScore === null ? 'No ratings yet' : 'Average of every rating', teamScore !== null && teamScore < WEAK ? C.pink : C.lavender)}
      ${statTile('Training completed', teamCompletion + '%', `${doneSum} of ${possible} lessons done across ${team.length} ${team.length === 1 ? 'person' : 'people'}`, C.mint)}
      ${statTile('Finished everything', `${finishedAll}<span style="font-size:18px;font-weight:600;color:${C.g600}"> / ${team.length}</span>`, finishedAll === team.length && team.length ? 'Whole team is done' : 'team members', C.butter)}
    </tr></table>
  </td></tr>

  ${sectionTitle('Where the team is up to')}
  <tr><td style="padding:0 24px">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border:1px solid ${C.g200};border-radius:14px;border-collapse:separate;overflow:hidden">
      ${teamRows || `<tr><td style="padding:16px;font-family:${BODY};font-size:14px;color:${C.g500}">No team members yet.</td></tr>`}
    </table>
  </td></tr>

  ${sectionTitle('Understanding by lesson')}
  <tr><td style="padding:0 24px">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border:1px solid ${C.g200};border-radius:14px;border-collapse:separate;overflow:hidden">
      <tr style="background:${C.g50}">
        <td style="padding:10px 14px;font-family:${BODY};font-size:12px;font-weight:600;color:${C.g600};text-transform:uppercase;letter-spacing:.04em">Lesson</td>
        <td style="padding:10px 14px;font-family:${BODY};font-size:12px;font-weight:600;color:${C.g600};text-transform:uppercase;letter-spacing:.04em">Team understanding</td>
      </tr>
      ${lessonRows || `<tr><td colspan="2" style="padding:16px;font-family:${BODY};font-size:14px;color:${C.g500}">No lessons yet.</td></tr>`}
    </table>
  </td></tr>

  ${notesBlock}

  ${nextSteps.length ? `${sectionTitle('Suggested next steps')}
  <tr><td style="padding:0 24px">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${C.lavender};border-radius:14px"><tr><td style="padding:14px 18px">
      ${nextSteps.map((s, i) => `<div style="font-family:${BODY};font-size:14px;line-height:1.55;color:${C.g700};padding:3px 0"><strong style="color:${C.ink}">${i + 1}.</strong>&nbsp; ${s}</div>`).join('')}
    </td></tr></table>
  </td></tr>` : ''}

  <tr><td align="center" style="padding:28px 24px 8px">
    <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td style="background:${C.ink};border-radius:999px">
      <a href="${esc(reportUrl)}" style="display:inline-block;padding:13px 26px;font-family:${BODY};font-size:14px;font-weight:600;color:#ffffff;text-decoration:none">Open the live report &rarr;</a>
    </td></tr></table>
  </td></tr>

  <tr><td style="padding:16px 24px 28px;font-family:${BODY};font-size:12px;line-height:1.5;color:${C.g500}" align="center">
    Understanding scores come from each person's 1–5 rating after a lesson. Under ${WEAK}% is flagged.<br>Sent from The Penguin Group client portal.
  </td></tr>

</table>
</td></tr></table>
</body></html>`;

  const subject = `${issues.length ? '⚠️ ' : ''}Knowledge report – ${company.name}${issues.length ? ` (${issues.length} to review)` : ''}`;
  return { html, subject };
}

// Copy HTML to the clipboard as rich text, so it pastes formatted into Gmail or Outlook
export async function copyRich(html, text) {
  try {
    if (window.ClipboardItem && navigator.clipboard?.write) {
      await navigator.clipboard.write([new ClipboardItem({
        'text/html': new Blob([html], { type: 'text/html' }),
        'text/plain': new Blob([text], { type: 'text/plain' }),
      })]);
      return true;
    }
  } catch (e) { /* fall through to the older method */ }
  const holder = document.createElement('div');
  holder.contentEditable = 'true';
  holder.style.cssText = 'position:fixed;left:-9999px;top:0;width:640px';
  holder.innerHTML = html.replace(/^[\s\S]*?<body[^>]*>/i, '').replace(/<\/body>[\s\S]*$/i, '');
  document.body.appendChild(holder);
  const range = document.createRange();
  range.selectNodeContents(holder);
  const sel = window.getSelection();
  sel.removeAllRanges(); sel.addRange(range);
  let ok = false;
  try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
  sel.removeAllRanges(); holder.remove();
  return ok;
}

// A draft .eml file: Outlook and Apple Mail open it as a new, fully formatted email ready to send
export function downloadEml({ to, subject, html, text }) {
  const b64 = (s) => btoa(unescape(encodeURIComponent(s))).replace(/.{76}/g, '$&\r\n');
  const boundary = 'tpg-' + Math.random().toString(36).slice(2);
  const eml = [
    `To: ${to}`,
    `Subject: =?UTF-8?B?${btoa(unescape(encodeURIComponent(subject)))}?=`,
    'X-Unsent: 1',
    'MIME-Version: 1.0',
    `Content-Type: multipart/alternative; boundary="${boundary}"`,
    '',
    `--${boundary}`,
    'Content-Type: text/plain; charset="utf-8"',
    'Content-Transfer-Encoding: base64',
    '', b64(text), '',
    `--${boundary}`,
    'Content-Type: text/html; charset="utf-8"',
    'Content-Transfer-Encoding: base64',
    '', b64(html), '',
    `--${boundary}--`, '',
  ].join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([eml], { type: 'message/rfc822' }));
  a.download = 'Knowledge report.eml';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
