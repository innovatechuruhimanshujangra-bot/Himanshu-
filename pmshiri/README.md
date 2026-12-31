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

The shopping cart is stored in this browser per signed-in account; one account's cart is not shown to another account.

## Development

```sh
npm install
npm run dev
```

`npm run build` creates the production frontend bundle, and `npm run lint` checks the source.

## Backend integration status

Account flows use Supabase Auth once the project URL and anon key are configured. Uploaded seller listings publish to the approved catalog after their required assets are stored. Sellers can manage their listings in the dashboard. Product previews are stored in a public image bucket; digital files are stored in a private bucket.

Checkout creates a manual order request, not a payment. A database function verifies current product prices and creates one request per seller. Sellers see the buyer's name and ordered products in their dashboard; buyer phone and delivery address are returned only after the seller accepts. The dashboard refreshes order requests periodically. Online payments, external email/WhatsApp notifications, shipping charges, and digital-file fulfillment still require provider/backend setup; the app never marks an order paid.

When Supabase is not configured, the marketplace shows locally stored illustrative cards so the interface can be explored; they are marked as previews and cannot be purchased.
