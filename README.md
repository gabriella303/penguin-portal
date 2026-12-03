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
- **Client user**: sees only their own organisation.
- **Admin**: gets a "Viewing as admin" switcher to open any organisation, plus **Manage content & users**.

## Adding content for a client
Admins can do all of this from **Manage** in the portal. It can also be done in Supabase > Table Editor:
- **companies**: one row per client (name, implementer email, Drive folder link)
- **documents**: title, category (`SOPs` / `Process maps` / `System guides`), purpose, `drive_url` (paste the Google Doc link)
- **lessons**: title, category, length, about, `video_url` (YouTube, Loom, Vimeo or Drive link)
- **profiles**: change a user's `company_id` to move them to the right client

New sign-ups land in **Demo Client Co** by default.

## Database
`supabase/setup.sql` creates every table, the access rules and the sample content. `supabase/002_admin_and_mountview.sql` adds admin access levels and the Mountview Group client. `supabase/005_messages.sql` adds Chat to Penguin (conversations, messages, read tracking, live updates).
