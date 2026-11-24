# GlowSpace

GlowSpace is a Vite and Tailwind CSS v4 frontend for demonstrating beauty studio administration and customer bookings. Run `npm run dev` to open it locally, or `npm run build` to create a production build.

## Account access

Sign in on the Login page. The predefined administrator credentials are shared separately. Public registration creates a customer account using a fictional email on a reserved example domain and a unique practice password of at least eight characters. A customer logs in with the password they chose at registration.

The marketing navigation shows the appropriate workspace link after login. Log out before signing in to a different account. The workspace records, profiles, and theme preferences remain in the browser after logout.

## Demonstrating the shared workflow

1. Register a customer account, book a treatment, and place an order from the shop. Bookings begin as Pending. Checkout deducts stock and displays a confirmation.
2. Log out and sign in as the administrator in the same browser. The request appears in **Appointments** and the purchase in **Orders**. Update either status.
3. Log back in as the same customer to view the updated records. The customer portal filters bookings and orders by account ownership.

The availability check includes overlapping bookings for the selected specialist and customer. Checkout rechecks prices and stock before saving the order. Cancelling a customer order restores stock for products still in the catalog.

## Authentication limitations

Authentication and role checks are browser-local simulations. The administrator verifier is part of the client bundle. The app stores salted password verifiers and session data in localStorage. Browser users can inspect or modify the bundle and local data, so these controls cannot secure accounts or records. Use fictional details and a disposable practice password. Password checks use Web Crypto, which requires localhost or HTTPS.

Sessions are shared across tabs on the same origin. Earlier demo sessions have been invalidated. Previous profiles and business records are preserved, but old customer profiles created with shared credentials cannot sign in because they have no individual password verifier. Register with a different fictional address to continue as a customer. Password recovery only explains this project's limits. Email delivery, real authentication, and payments would require backend services.

## Catalog images and business settings

Administrator product, service, and profile forms accept image uploads or an optional HTTP(S) image URL. Uploads accept JPEG, PNG, and WebP files up to 12 MB. The app validates and decodes each file and scales large uploads to fit within 1,400 pixels. Uploaded images stay in IndexedDB for the current browser and origin. Clearing browser site data removes them. The development and preview servers use different origins when run on different ports.

Business hours control booking availability. Currency changes presentation only and does not perform currency conversion. The confirmed workspace reset restores the fictional business records and catalog. It preserves account profiles and sign-in details.
