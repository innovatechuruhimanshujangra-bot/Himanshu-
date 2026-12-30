# Artrekha

Artrekha is a responsive student marketplace built with React and Vite. Supabase Auth provides real email/password registration, email verification, sign-in, session restoration, sign-out, and password recovery. A Postgres schema with row-level security is provided in `supabase/schema.sql`.

## Set up Supabase

1. Create a Supabase project.
2. In the SQL Editor, run `supabase/schema.sql`.
3. In **Authentication → URL Configuration**, set the Site URL to your local app URL (usually `http://localhost:5173`) and add that URL to the redirect allow list. Add your production URL before deploying.
4. In **Authentication → Providers → Email**, enable email/password sign-up and email confirmations. Configure SMTP for reliable production email delivery.
5. In **Authentication → Email Templates**, use a confirmation link that returns the token hash to this app:
   - Confirm signup: `{{ .SiteURL }}/?token_hash={{ .TokenHash }}&type=signup`
   - Reset password: `{{ .SiteURL }}/?token_hash={{ .TokenHash }}&type=recovery`
6. Copy the project URL and **anon/public** key into `.env.local`:

   ```dotenv
   VITE_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
   VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
   ```

7. Restart the Vite dev server after changing environment variables.

The anon key is intended for browser use; never put a Supabase `service_role` key in a `VITE_` variable or ship it to the browser. Database access is restricted by the policies in the SQL schema. To create the first administrator, use the Supabase SQL Editor as the project owner and update that verified user's `profiles.role` to `admin`.

## Development

```sh
npm install
npm run dev
```

`npm run build` creates the production frontend bundle, and `npm run lint` checks the source.

## Backend integration status

Account flows use Supabase Auth once the project URL and anon key are configured. The app reads approved catalog entries from the seller-name-free `public_products` view and lets signed-in users submit listings for moderation. Product previews are stored in a public image bucket; digital files are stored in a private bucket and the schema restricts downloads to buyers with paid orders. The database also defines private profiles, buyer-owned orders, and order items.

When Supabase is not configured, the marketplace shows locally stored illustrative cards so the interface can be explored; they are marked as previews and cannot be purchased. A server-side Razorpay order-and-signature verification Edge Function, order creation, shipping updates, and secure download URL issuance still need to be implemented before real purchases are possible. Checkout stays disabled; the frontend never marks an order paid.
