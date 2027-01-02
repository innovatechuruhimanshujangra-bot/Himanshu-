# Artrekha

Student marketplace built with React, Vite, and Supabase.

## Setup

1. Create a Supabase project.
2. Run these files in the SQL Editor, in order:
   - `supabase/schema.sql`
   - `supabase/delivery_tracking.sql`
   - `supabase/account_admin_reviews.sql`

   For an existing installation, rerun the updated SQL files.
   Listings and orders are stored in Supabase. The delivery migration adds seller ETA/progress, buyer receipt confirmation, and secure order-item image data for buyers; the account migration adds public app ratings.
3. In **Authentication → URL Configuration**, set the local app URL (`http://localhost:5173`) and add your production URL when deploying.
4. Enable email/password sign-up and email confirmations in **Authentication → Providers → Email**.
5. Set the email templates to:
   - Signup: `{{ .SiteURL }}/?token_hash={{ .TokenHash }}&type=signup`
   - Password reset: `{{ .SiteURL }}/?token_hash={{ .TokenHash }}&type=recovery`
6. Add your Supabase URL and anon key to `.env.local`:

   ```dotenv
   VITE_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
   VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
   ```

7. Restart the dev server after changing environment variables.

## Run

```sh
npm install
npm run dev
```

```sh
npm run build
npm run lint
```

Never expose a Supabase `service_role` key in frontend code or a `VITE_` variable. If Supabase is not configured, preview listings are shown but cannot be purchased.
