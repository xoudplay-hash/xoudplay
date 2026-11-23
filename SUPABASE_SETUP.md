# Supabase setup

The app now uses Supabase Auth for email/password login and Supabase Postgres for application data. The `main` branch is connected to the Supabase project; SQL migrations in `supabase/migrations/` are applied to production by that integration after a pull request is merged into `main`.

## Runtime environment

Copy `.env.example` to `.env` for local development and set:

- `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`: project URL and public anon/publishable key. These are browser-safe values.
- `SUPABASE_URL` and `SUPABASE_ANON_KEY`: the same values for backend JWT verification.
- `DATABASE_URL`: the PostgreSQL connection string from the Supabase project. Keep it server-only; use the session pooler connection string when the app host cannot use direct connections.
- `OWNER_OPEN_ID` (optional): the Supabase Auth user UUID that should receive the app admin role.

Do not put the database password or a `service_role` key in any `VITE_` variable or commit either value.

## Supabase Auth

In **Authentication → URL Configuration**, set the Site URL to the deployed app origin and add each exact login/recovery redirect origin to Redirect URLs. For local development, allow `http://localhost:3000/**` and `http://127.0.0.1:3000/**`. Enable email/password signups and choose whether new accounts must confirm their email.

## Database

The GitHub integration applies `supabase/migrations/20261123171913_initial_supabase_schema.sql` and `20261123171914_chat_realtime_rls.sql` to the production branch. For a local Supabase instance, start it with the Supabase CLI and run `pnpm db:migrate`. The Realtime migration enables row-level security on app tables and grants message subscriptions only to authenticated participants in a conversation.

The Node backend uses the server-only `DATABASE_URL` and performs authorization in protected tRPC procedures. Browser clients use Supabase Auth only; chat messages are read and written through the backend, with Realtime used to receive change notifications.
