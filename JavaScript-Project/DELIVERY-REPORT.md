# StockFlow redesign delivery report

StockFlow runs locally as a Vite multipage application with HTML5, Tailwind CSS v4, and vanilla JavaScript. The public site, administrator workspace, and customer store share one brand and theme. Each experience has its own layout and navigation.

## Structure and design system

- `index.html` is the public landing page. The 24 entries under `pages/` provide separate account, administrator, and customer URLs. Vite builds all 25 entries.
- `src/css/stockflow.css` is the shared Tailwind entry. `design-tokens.css` defines the Graphite and Muted Plum palette, semantic status colors, Manrope typography, spacing, radii, and shadows with Tailwind v4 theme tokens. `components.css` supplies shared wordmarks, buttons and focus states. The homepage, account pages, admin workspace, and storefront have separate component stylesheets.
- `src/js/components/` holds the shared account, admin, and storefront HTML shells, brand mark, theme controls, charts, tables, and dialogs. Feature renderers remain in `src/js/pages/`. Authentication, transactions, persistence and API clients retain their existing module boundaries and storage keys.
- Removed two stylesheet files after confirming they had no import or runtime references. Consolidated duplicate admin rules and connected the chart colors to the active theme.

## Redesigned experiences

- **Public site.** A centered introduction sits above a sample inventory dashboard and product photograph. The page includes a sticky header, a collapsible mobile menu, a keyboard-operable workflow walkthrough, a section connecting physical and online sales, a sign-up call to action, and a footer organized by purpose.
- **Accounts.** Sign-in and registration use a shared centered layout. Both include form validation, password visibility controls, links between forms, a home link and the shared theme switch. The password and confirmation controls on registration work independently.
- **Admin workspace.** The shared shell provides a grouped sidebar, a sticky toolbar, product search and compact mobile navigation. Dashboard KPIs, themed charts, filters, tabular records, forms and status badges use the common styles across inventory, products, sales, orders, invoices, directories, analytics, reports, settings, profile, tasks, countries and Practice Center.
- **Customer store.** A retail catalog introduction, photography, product cards, category and stock filters and a dedicated storefront header support product browsing. Product detail, cart, checkout, order history, invoice and customer profile retain their existing URLs and workflows.

## Photography and previews

The homepage uses locally bundled keyboard and French press photographs. The storefront uses a newly downloaded retail display photograph by Rachel Claire, stored as a compressed 960px-wide JPEG. The workflow screens are new captures of the running application with fictional data, in both light and dark. See [photo credits](PHOTO-CREDITS.md) for the individual source links and license.

## Portfolio review

- The homepage gives visitors a sample stock list they can open with a mouse or keyboard. Opening the mobile menu moves focus to the first link.
- Sign-in and registration preserve the requested destination when visitors switch forms. The submit button shows progress, and editing the form clears stale errors.
- The dashboard links directly to low-stock and out-of-stock inventory views. Storefront search, filters, and price sorting are stored in the URL so the view survives reloads and can be shared. Clearing filters returns focus to search.
- Fixed a shared button style that exposed the admin mobile menu at desktop widths. The menu remains available at tablet and phone widths.
- Cart quantity changes keep keyboard focus on the corresponding control. Uploaded photos that fail to decode fall back to the product placeholder.

## Verification

See the [README](README.md) for local commands and demo access. The existing fictional browser data is scoped to its origin. Browser verification uses separate test contexts.

- `npm test` passed all 12 unit tests for inventory calculations, checkout, cancellations, record validation, analytics, CSV, country data and mock HTTP behavior.
- `npm run test:browser` passed all 11 scenarios in headless Microsoft Edge. They exercise admin and customer sign-in, registration, role routing, CRUD, stock movements, checkout, invoices, theme persistence, keyboard navigation, image uploads, backups, country states and mock requests. No unexpected console errors or uncaught page exceptions were reported.
- The responsive sweep opened all 25 routes in both themes and found no document-level horizontal overflow at 320, 390, 768, 1024, or 1440 CSS pixels. All 50 desktop route and theme combinations were visually reviewed. Wide management tables can scroll within their own container.
- `npm run build` passed and generated the production output in `dist/`.

Full-page desktop captures from Microsoft Edge are available for the [homepage](screenshots/landing-desktop.png), [sign-in](screenshots/login-desktop.png), [registration](screenshots/register-desktop.png), [admin dashboard](screenshots/overview-desktop.png), and [storefront](screenshots/storefront-desktop.png). Additional dashboard captures show [mobile light mode](screenshots/overview-mobile.png) and [tablet dark mode](screenshots/overview-tablet-dark.png).

## Limits

- Browser-only authentication, checkout, payment and refunds are educational simulations. The app stores records in the browser and has no backend account service or shared database.
- Country Explorer and Practice Center network cases use controlled browser fixtures. Real external availability can vary.
- Browser checks used the installed Microsoft Edge executable with emulated viewport sizes. The interactive Edge handoff was unavailable because the browser access host could not be reached. Physical devices and printers were outside the verification scope.
- Day 12 has AI-assisted study references. Days 13–15 remain student work. The redesign was kept in the local workspace.
