# StockFlow

StockFlow is an inventory management and simulated sales workspace for the JavaScript Foundation Track. It uses semantic HTML, Tailwind CSS v4, vanilla ES modules, and a Vite multipage build.

## Run locally

Use Node.js 20.19+ or 22.12+ and npm. Node.js 24 was used for verification.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite and select **Sign in**. Enter the fictional administrator credentials below to test the admin workspace. To test the customer storefront, choose **Create a customer account** and register with a fictional name, email, and password.

| Fictional administrator field | Value |
| --- | --- |
| Email | `demo@stockflow.example` |
| Password | `Stockflow123!` |

**Educational simulation only.** Role checks, authentication, and order ownership run in the browser. Anyone with access to developer tools can inspect or change browser storage, source code, or session state. The fixed administrator credentials are public test fixtures bundled with the app. Customer passwords use salted PBKDF2 digests through Web Crypto, which requires localhost or HTTPS, and customer accounts are saved locally with application records. Keep real credentials, customer information, and payment details out of this project. A production system needs server-side authentication, authorization, and storage. All sales and refunds are simulated.

An unqualified sign-in opens the dashboard for an administrator and the shop for a customer. Protected links resume after sign-in when the destination matches the account's role. The session and customer cart are tab-scoped and cleared on sign-out. A customer is linked to a newly created directory record and can only open orders assigned to that record through the app. Removing that customer from the admin directory revokes their account. Workspace backups include the customer account records and password digests. Resetting the workspace or restoring a backup that omits an account removes access for that account.

```sh
npm test
npm run build
npm run preview
npm run test:browser
```

Run the browser suite after the build. It uses Microsoft Edge by default on Windows. Set `STOCKFLOW_BROWSER` to the full path of a compatible Chromium executable if Edge is unavailable. The suite starts its own local preview server and saves screenshots. Run the standalone [Day 12 study references](exercises/day-12/README.md) directly with Node.js.

## Pages

| Page | Location | Workflow |
| --- | --- | --- |
| Public landing | `index.html` | Introduces the demo and links to sign-in |
| Login | `pages/login.html` | Role-based sign-in and password visibility toggle |
| Customer registration | `pages/register.html` | Fictional customer account creation and duplicate email checks |
| Customer shop | `pages/shop.html` | Searchable catalog with category and stock filters |
| Product details | `pages/shop-product.html` | Product photography, availability, and add to cart |
| Customer cart | `pages/shop-cart.html` | Quantity changes, tax totals, and simulated checkout |
| Customer order history | `pages/shop-orders.html` | Orders belonging to the signed-in customer |
| Customer order and invoice | `pages/shop-order.html` | Order details and printable invoice |
| Customer profile | `pages/shop-profile.html` | Name and phone edits for future orders |
| Dashboard Overview | `pages/dashboard.html` | Record-derived metrics, date filters, recent work, charts and quick actions |
| Products | `pages/products.html` | Catalog CRUD, details, filters, grid/table views and image editing |
| Inventory | `pages/inventory.html` | Stock in/out, absolute adjustments, balances and history |
| Categories | `pages/categories.html` | Category CRUD and linked product counts |
| Suppliers | `pages/suppliers.html` | Contact CRUD, countries and associated products |
| Customers | `pages/customers.html` | Contact CRUD, purchase history and total spending |
| Sales & POS | `pages/sales.html` | Cart, customer selection, discount, tax and simulated checkout |
| Orders | `pages/orders.html` | Order details, fulfillment, cancellation and CSV |
| Invoices | `pages/invoices.html` | Saved invoice snapshots, print styling and CSV |
| Analytics | `pages/analytics.html` | Revenue, gross profit, monthly sales, suppliers and popular products |
| Reports | `pages/reports.html` | Date filters, CSV and print layouts |
| Country Explorer | `pages/countries.html` | Public country data, offline sample, and supplier country handoff |
| Task Manager | `pages/tasks.html` | In-place task CRUD, completion, priority and filters |
| Settings | `pages/settings.html` | Theme, tax, JSON backup, import and demo reset |
| User Profile | `pages/profile.html` | Contact/profile edits and sign-out |
| JavaScript Practice Center | `pages/practice.html` | Exercises, test downloads and a mock HTTP console |

## Structure

```text
JavaScript-Project/
  index.html
  pages/                 24 standalone HTML entry points
  src/
    assets/images/       Local catalog photos, retail photography, and interface previews
    css/                 One Tailwind entry, a semantic theme, and styles by experience
    js/
      main.js            Workspace and storefront initialization
      home-entry.js      Homepage initialization
      public-entry.js    Sign-in and registration initialization
      api/               Fetch wrapper, mock requests and country normalization
      components/        Shared HTML shells, brand, theme, controls, charts and image views
      core/              Login, stock, sales, orders and analytics calculations
      data/              Fictional data, country fallback and challenge metadata
      pages/             Page-specific DOM rendering and event handlers
      storage/           Validated records and IndexedDB image transactions
      utils/             Formatting, escaping, CSV and downloads
  exercises/             Days 12, 13, 14 and 15
  tests/                 Node and browser suites
  screenshots/           Browser captures of verified layouts
  vite.config.js
  package.json
  package-lock.json
  README.md
  LEARNING-GUIDE.md
  PHOTO-CREDITS.md
  DELIVERY-REPORT.md
```

## Records and behavior

| Model | Fields and relationships |
| --- | --- |
| Product | ID, name, SKU, description, category and supplier IDs, cost, selling price, quantity, reorder level, image, status, creation date |
| Category | ID, name and description. Products reference its ID |
| Supplier | ID, name, country, email and phone. Products reference its ID |
| Customer | ID, name, company, email and phone. Orders reference its ID and retain a contact snapshot |
| Order | ID, unique number, customer snapshot, immutable item snapshots, discount, sales tax, total, payment status, order status, timestamp |
| Inventory movement | ID, product ID/name, signed delta, resulting balance, type, note and timestamp |
| Task | ID, name, priority and completion |
| Activity, profile, preferences | User-visible audit messages, display/contact details, theme and default tax |

A category or supplier with linked products must be reassigned before deletion. A product in a processing order must remain available to restore stock if the order is cancelled. Completed orders are final. Cancelling a processing order restores inventory once and records a simulated refund. Invoice snapshots survive later customer/catalog edits. Revenue excludes tax and cancelled orders. Gross profit subtracts historical item costs. Inventory value uses current cost × quantity.

A localStorage record is seeded when absent. Unreadable data is held under `stockflow.records.v1.recovery` before loading demo data. Modified drafts are validated as a whole before commit. Web Locks serialize writes across supported tabs. Documents keep their current view until refreshed or an action redraws it. IndexedDB holds uploaded images. JSON file exports can embed those uploads and import creates new image IDs. The login, cart, and temporary task status filter use sessionStorage.

Country Explorer uses a key-free REST Countries community mirror. API Practice uses JSONPlaceholder. The latter simulates edits without storing them. Flags and live API requests need connectivity. On country request failure, the user can retry or choose the eight-country sample. [REST Countries community service](https://restcountries.conventus.de/) · [JSONPlaceholder guide](https://jsonplaceholder.typicode.com/guide/)

## Learning and limitations

See the [learning guide](LEARNING-GUIDE.md) for the application data flow, ES module boundaries, debugging, and the concept-to-file map. See the [delivery report](DELIVERY-REPORT.md) for verification and coverage. [Photo credits](PHOTO-CREDITS.md) lists each photo's creator and source.

- The demo is scoped to one browser origin. Different browser profiles, ports, or hosts have independent records. There is no shared backend, multi-user authorization, or payment service.
- The browser can clear or deny storage. Image data uses additional disk space. Undo for imported or reset data depends on exporting a backup first.
- Analytics uses USD, one flat configurable tax rate and a 24-month maximum chart history. Current inventory metrics remain snapshots when sales dates change.
- Actual API uptime and external flag availability depend on their providers. The offline sample contains illustrative populations.
- Day 12 contains completed study references. Day 15 practice reference material is separate from the assessment questions.
