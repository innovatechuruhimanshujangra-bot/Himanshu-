# Artrekha

Artrekha is a responsive student marketplace built with React and Vite. Supabase Auth provides real email/password registration, email verification, sign-in, session restoration, sign-out, and password recovery. A Postgres schema with row-level security is provided in `supabase/schema.sql`.

## Set up Supabase

1. Create a Supabase project.
2. In the SQL Editor, run `supabase/schema.sql`.
3. In the SQL Editor, also run `supabase/delivery_tracking.sql`. For an existing installation, run the updated migration again to enable GPS accuracy and pending-order deletion; it refreshes the Supabase API schema cache.
4. In **Authentication → URL Configuration**, set the Site URL to your local app URL (usually `http://localhost:5173`) and add that URL to the redirect allow list. Add your production URL before deploying.
5. In **Authentication → Providers → Email**, enable email/password sign-up and email confirmations. Configure SMTP for reliable production email delivery.
6. In **Authentication → Email Templates**, use a confirmation link that returns the token hash to this app:
   - Confirm signup: `{{ .SiteURL }}/?token_hash={{ .TokenHash }}&type=signup`
   - Reset password: `{{ .SiteURL }}/?token_hash={{ .TokenHash }}&type=recovery`
7. Copy the project URL and **anon/public** key into `.env.local`:

   ```dotenv
   VITE_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
   VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
   ```

8. Restart the Vite dev server after changing environment variables.

To enable a delivery driver, create a normal account, then run this in the Supabase SQL Editor, replacing the example email:

```sql
update public.profiles
set role = 'driver'
where id = (
  select id from auth.users
  where lower(email) = lower('driver@example.com')
);
```

The seller assigns an order using the driver's sign-in email. Drivers must open the site on a phone over HTTPS (or localhost), start location sharing for an assigned delivery, grant browser location permission, and keep the page open during delivery.

The anon key is intended for browser use; never put a Supabase `service_role` key in a `VITE_` variable or ship it to the browser. Database access is restricted by the policies in the SQL schema. To create the first administrator, use the Supabase SQL Editor as the project owner and update that verified user's `profiles.role` to `admin`.

The shopping cart is stored in this browser per signed-in account; one account's cart is not shown to another account. Opening the cart or checkout refreshes the approved catalog and removes listings that are no longer available. Buyers can delete their own pending order requests; accepted and completed orders remain in order history.

## Development

```sh
npm install
npm run dev
```

`npm run build` creates the production frontend bundle, and `npm run lint` checks the source.

## Backend integration status

Account flows use Supabase Auth once the project URL and anon key are configured. Uploaded seller listings publish to the approved catalog after their required assets are stored. Sellers can manage their listings in the dashboard. Product previews are stored in a public image bucket; digital files are stored in a private bucket.

Checkout creates a Cash on Delivery order. A database function verifies current product prices and creates one order per seller. Buyers may share their current location; sellers and assigned drivers can see it only after the seller accepts the order. Sellers assign a driver and estimated delivery date. The buyer dashboard shows the driver's latest location on a map while the driver actively shares GPS; the driver can stop tracking by marking delivery complete. Online payments, courier integrations, external email/WhatsApp notifications, shipping charges, and digital-file fulfillment still require additional provider/backend setup.

When Supabase is not configured, the marketplace shows locally stored illustrative cards so the interface can be explored; they are marked as previews and cannot be purchased.
