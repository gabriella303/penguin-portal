// Supabase Edge Function: invite-user
// Adds a person to the portal and emails them a link to set their password (super admins only).
// Also: "resend" (send the set-password email again) and "delete" (remove their login).
//
// Deploy: Supabase dashboard > Edge Functions > Deploy a new function > Via editor,
// name it "invite-user" and paste this file. Keep "Verify JWT" switched on.
// It uses the project's own built-in secrets (SUPABASE_URL, SUPABASE_SECRET_KEYS), so
// there's nothing to configure. The service key never leaves Supabase.
import { createClient } from 'npm:@supabase/supabase-js@2';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  try {
    // Service key: prefer the project's new "secret" key; fall back to the classic service_role key
    let serviceKey = '';
    try { serviceKey = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') || '{}').default || ''; } catch { /* ignore */ }
    if (!serviceKey) serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
    const admin = createClient(Deno.env.get('SUPABASE_URL')!, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    // Who is asking? Must be a signed-in admin or super admin.
    const token = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
    const { data: { user }, error: authErr } = await admin.auth.getUser(token);
    if (authErr || !user) return reply({ error: 'Please sign in again.' }, 401);
    const { data: me, error: meErr } = await admin.from('profiles').select('id, role').eq('id', user.id).single();
    if (meErr) return reply({ error: 'Could not check your access: ' + meErr.message }, 500);
    if (!me || !['admin', 'super_admin'].includes(me.role)) return reply({ error: 'Only admins can manage people.' }, 403);
    const isSuper = me.role === 'super_admin';

    // Organisations the caller manages
    let managed: string[];
    if (isSuper) {
      const { data } = await admin.from('companies').select('id');
      managed = (data || []).map((c) => c.id);
    } else {
      const { data } = await admin.from('memberships').select('company_id').eq('user_id', me.id);
      managed = (data || []).map((m) => m.company_id);
    }

    const body = await req.json();
    const action = body.action || 'invite';
    const redirectTo = typeof body.redirect_to === 'string' ? body.redirect_to : undefined;

    // Can the caller manage this existing person?
    const canManageUser = async (id: string) => {
      if (isSuper) return true;
      const { data: p } = await admin.from('profiles').select('role').eq('id', id).single();
      if (!p || p.role !== 'client') return false;
      const { data: ms } = await admin.from('memberships').select('company_id').eq('user_id', id);
      return (ms || []).some((m) => managed.includes(m.company_id));
    };

    if (action === 'invite') {
      if (!isSuper) return reply({ error: 'Only super admins can add people.' }, 403);
      const email = String(body.email || '').trim().toLowerCase();
      const fullName = String(body.full_name || '').trim();
      const role = String(body.role || 'client');
      const orgs: string[] = Array.isArray(body.company_ids) ? body.company_ids : [];
      if (!/^\S+@\S+\.\S+$/.test(email)) return reply({ error: 'Please enter a valid email address.' }, 400);
      if (!fullName) return reply({ error: 'Please enter their name.' }, 400);
      if (!['client', 'admin', 'super_admin'].includes(role)) return reply({ error: 'Unknown role.' }, 400);
      if (!isSuper && role !== 'client') return reply({ error: 'Only a super admin can add admins.' }, 403);
      if (role !== 'super_admin' && !orgs.length) return reply({ error: 'Pick at least one organisation.' }, 400);
      if (orgs.some((o) => !managed.includes(o))) return reply({ error: "You can't give access to an organisation you don't manage." }, 403);

      const { data: invited, error } = await admin.auth.admin.inviteUserByEmail(email, {
        data: { full_name: fullName }, redirectTo,
      });
      if (error) {
        if (/already|registered|exists/i.test(error.message)) {
          return reply({ error: 'That email already has an account. Find them in the list and edit their access instead.' }, 409);
        }
        if (/not authorized|authorised/i.test(error.message)) {
          return reply({ error: "Supabase won't email this address yet: set up custom SMTP in Supabase (Authentication > Emails > SMTP settings) so invites can go to anyone." }, 400);
        }
        return reply({ error: error.message }, 400);
      }
      const id = invited.user.id;
      // The sign-up trigger has just created their profile in Demo Client Co; set it up properly.
      await admin.from('memberships').delete().eq('user_id', id);
      if (orgs.length) await admin.from('memberships').insert(orgs.map((company_id) => ({ user_id: id, company_id })));
      const { error: pErr } = await admin.from('profiles').upsert({
        id, email, full_name: fullName, role, company_id: orgs[0] ?? null, invited_by: me.id,
      });
      if (pErr) return reply({ error: 'Invite sent, but saving their access failed: ' + pErr.message }, 500);
      return reply({ ok: true, id });
    }

    if (action === 'resend') {
      const id = String(body.user_id || '');
      if (!(await canManageUser(id))) return reply({ error: "You can't manage this person." }, 403);
      const { data: { user: target } } = await admin.auth.admin.getUserById(id);
      if (!target?.email) return reply({ error: 'Person not found.' }, 404);
      // Never signed in: send the invite again. Otherwise: a reset-password email.
      const neverSignedIn = !target.last_sign_in_at;
      const { error } = neverSignedIn
        ? await admin.auth.admin.inviteUserByEmail(target.email, { redirectTo })
        : await admin.auth.resetPasswordForEmail(target.email, { redirectTo });
      if (error && neverSignedIn && /already|registered/i.test(error.message)) {
        const { error: e2 } = await admin.auth.resetPasswordForEmail(target.email, { redirectTo });
        if (e2) return reply({ error: e2.message }, 400);
      } else if (error) return reply({ error: error.message }, 400);
      return reply({ ok: true });
    }

    if (action === 'delete') {
      if (!isSuper) return reply({ error: 'Only super admins can remove people.' }, 403);
      const id = String(body.user_id || '');
      if (id === me.id) return reply({ error: "You can't delete your own account." }, 400);
      if (!(await canManageUser(id))) return reply({ error: "You can't manage this person." }, 403);
      if (!isSuper) {
        // Admins can only delete people who belong to nothing outside their organisations
        const { data: ms } = await admin.from('memberships').select('company_id').eq('user_id', id);
        if ((ms || []).some((m) => !managed.includes(m.company_id))) {
          return reply({ error: 'This person also belongs to an organisation you don\'t manage. Untick your organisations instead, or ask a super admin.' }, 403);
        }
      }
      const { error } = await admin.auth.admin.deleteUser(id);
      if (error) return reply({ error: error.message }, 400);
      return reply({ ok: true });
    }

    return reply({ error: 'Unknown action.' }, 400);
  } catch (e) {
    return reply({ error: (e as Error).message || 'Something went wrong.' }, 500);
  }
});
