# RT Academy starter

A first deployable React + Vite + Supabase starter for RIWAZIOS TRADES Academy.

## Included
- Dark RT Academy interface with Home, Learn, Progress and Profile navigation.
- Supabase email/password sign-in.
- Published course and lesson reading.
- Basic owner workspace for creating courses and lessons, uploading videos, and publishing/unpublishing.
- SQL schema and starter RLS policies.

## Before using
This is a starter build, not a finished production platform. Progress tracking, quizzes/exams, student management, announcements, lesson rich-text/image editing, and secure private video playback are not implemented yet.

## Setup
1. Create `.env` from `.env.example`.
2. Add your Supabase URL, publishable/anon key, and exact owner email.
3. In Supabase SQL Editor, replace `REPLACE_WITH_ADMIN_EMAIL` twice in `supabase/schema.sql` with the same owner email, then run the SQL.
4. In Supabase Auth, create the owner account using that email. Disable public sign-up in Auth settings after creating any intended student accounts, or add an invite-only flow before launch.
5. For local testing: `npm install` then `npm run dev`.
6. For Netlify: import this GitHub repository; build command `npm run build`, publish directory `dist`. Add the three `VITE_...` environment variables in Netlify and redeploy.

## Security
- Never put a Supabase service-role key in frontend code or Netlify `VITE_` variables.
- The publishable key is intended for browser use only when RLS is enabled.
- Admin access must be enforced by SQL RLS policies. The admin email check in the UI is only for navigation/visibility.
- The starter video bucket is public so published videos can play by URL. Upload is restricted by the SQL policy. Do not upload private recordings until private playback and signed URLs are implemented.
- The SQL owner email placeholder MUST be replaced before running.
