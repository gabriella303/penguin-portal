# The Penguin Group – Client Portal

A client portal where each client signs in and sees their own documents, training, assistant and knowledge report.

- **Hosting:** Netlify (deploys automatically when this repo changes)
- **Database and logins:** Supabase (project `Penguin-Group-Customer-Portal`)
- **Code:** plain HTML, CSS and JavaScript, so there's no build step

## Pages
| File | Screen |
|---|---|
| `index.html` | Sign in, create account and reset password |
| `home.html` | Home tiles and knowledge score |
| `documents.html` | SOPs, process maps and system guides (embeds the Google Drive doc) |
| `training.html` | Video lessons, 1–5 understanding rating and notes |
| `chat.html` | Penguin Assistant, which answers from the client's own documents and lessons |
| `messages.html` | Chat to Penguin: conversations with the implementer or Penguin team, shared with the client's team; admins see every client |
| `certificate.html` | Printable certificate for a finished module (`?module=Name`) or all training (`?module=all`) |
| `report.html` | Knowledge report: personal, lesson and team scores, plus email to implementer |
| `manage.html` | Admins only: add, edit and delete documents and lessons, add organisations, and set each person's organisation and access level |

## Access levels
- **User**: sees the portal for the organisations they've been given (a switcher appears if they have more than one).
- **Admin**: a user who can also manage documents, training, messages and users for their organisations.
- **Super admin**: everything, in every organisation; the only role that can add organisations and admins.

People are added in **Settings → People & access → + Add person**: pick a role and tick their organisations, and they're emailed a link to set their password (Supabase Edge Function `supabase/functions/invite-user`). Invite emails only reach people outside the Supabase team once custom SMTP is set up in Supabase (Authentication → Emails → SMTP settings).

## Adding content for a client
Admins can do all of this from **Manage** in the portal. It can also be done in Supabase > Table Editor:
- **companies**: one row per client (name, implementer email, Drive folder link)
- **documents**: title, category (`SOPs` / `Process maps` / `System guides`), purpose, `drive_url` (paste the Google Doc link)
- **lessons**: title, category, length, about, `video_url` (YouTube, Loom, Vimeo or Drive link)
- **profiles**: change a user's `company_id` to move them to the right client

New sign-ups land in **Demo Client Co** by default.

## Database
`supabase/setup.sql` creates every table, the access rules and the sample content. `supabase/002_admin_and_mountview.sql` adds admin access levels and the Mountview Group client. `supabase/005_messages.sql` adds Chat to Penguin (conversations, messages, read tracking, live updates). `supabase/006_roles_and_access.sql` adds super admin / admin / user roles and access to several organisations.
