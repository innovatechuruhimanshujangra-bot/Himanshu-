# Artrekha

Artrekha is a responsive student marketplace built with React and Vite. Supabase Auth provides real email/password registration, email verification, sign-in, session restoration, sign-out, and password recovery. A Postgres schema with row-level security is provided in `supabase/schema.sql`.

## Set up Supabase

1. Create a Supabase project.
2. In the SQL Editor, run `supabase/schema.sql`.
3. In the SQL Editor, also run `supabase/delivery_tracking.sql`. For an existing installation, rerun the updated migration to add delivery tracking columns and enable order cancellation/deletion, seller-managed delivery, delivery completion confirmation, and route tracking; it refreshes the Supabase API schema cache.
4. In the SQL Editor, run `supabase/account_admin_reviews.sql` after the schema and delivery migration. It adds admin account controls, marketplace bans, and verified-order ratings.
5. In **Authentication → URL Configuration**, set the Site URL to your local app URL (usually `http://localhost:5173`) and add that URL to the redirect allow list. Add your production URL before deploying.
6. In **Authentication → Providers → Email**, enable email/password sign-up and email confirmations. Configure SMTP for reliable production email delivery.
7. In **Authentication → Email Templates**, use a confirmation link that returns the token hash to this app:
   - Confirm signup: `{{ .SiteURL }}/?token_hash={{ .TokenHash }}&type=signup`
   - Reset password: `{{ .SiteURL }}/?token_hash={{ .TokenHash }}&type=recovery`
8. Copy the project URL and **anon/public** key into `.env.local`:

   ```dotenv
   VITE_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
   VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
   ```

8. Restart the Vite dev server after changing environment variables.

There is no separate delivery-driver account or assignment. After accepting an order, the seller can see the buyer's delivery details and optional location, set an estimated delivery date, and start delivery from the seller dashboard. To share live progress, the seller must grant browser location permission and keep the site open during delivery. Location samples are sent on a best-effort five-second cadence; browser GPS may update less often.

The anon key is intended for browser use; never put a Supabase `service_role` key in a `VITE_` variable or ship it to the browser. Database access is restricted by the policies in the SQL schema. The admin dashboard is available only to an authenticated account whose profile role is `admin`; database row-level security remains the authority for all admin data and actions. Admins can inspect account email/profile details and order/listing counts, change buyer/seller roles, and ban or unban marketplace access. Only seller accounts can create listings; existing listing owners are promoted to seller when the account-control migration runs. A banned account is signed out by the app and database writes are blocked; Supabase Auth credentials themselves are not deleted. Buyers can rate a seller once an order is marked complete. To promote a verified account, run this in the Supabase SQL Editor as the project owner:

```sql
update public.profiles
set role = 'admin'
where id = (
  select id from auth.users where email = 'YOUR_ADMIN_EMAIL'
);
```

Never put an account password in source code, SQL, or frontend environment variables.

The shopping cart is stored in this browser per signed-in account; one account's cart is not shown to another account. Opening the cart or checkout refreshes the approved catalog and removes listings that are no longer available. Buyers can cancel orders until dispatch and delete pending, cancelled, or completed orders from their history. After a delivery is marked delivered, the buyer can confirm receipt to mark the order complete. Seller/buyer in-app order alerts poll while the site is open and are not browser push notifications.

## Development

```sh
npm install
npm run dev
```

`npm run build` creates the production frontend bundle, and `npm run lint` checks the source.

## Backend integration status

Account flows use Supabase Auth once the project URL and anon key are configured. Uploaded seller listings publish to the approved catalog after their required assets are stored. Sellers can manage their listings in the dashboard. Product previews are stored in a public image bucket; digital files are stored in a private bucket.

Checkout creates a Cash on Delivery order. A database function verifies current product prices and creates one order per seller. Buyers may share their current location; the seller can see it only after accepting the order. Buyers reveal tracking on demand from the order card. Road route requests use the public OSRM routing endpoint and share the route's start and destination coordinates with that service. The route and ETA are estimates; location refresh is best-effort and can be delayed by device GPS, browser permission, or connectivity. Online payments, courier integrations, external email/WhatsApp or browser push notifications, shipping charges, and digital-file fulfillment still require additional provider/backend setup.

When Supabase is not configured, the marketplace shows locally stored illustrative cards so the interface can be explored; they are marked as previews and cannot be purchased.
