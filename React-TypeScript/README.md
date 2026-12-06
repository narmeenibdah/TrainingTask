# Orderline | Operations Dashboard

A React and TypeScript dashboard for managing customers, orders, products, and inventory. The project is based on the Grids Apps Advanced TypeScript + React Workbook exercise.

## Setup

Use Node.js 24 and npm from the project directory.

```sh
npm ci
npm run dev
```

Open the URL printed by Vite, typically `http://localhost:5173`. In PowerShell, use `npm.cmd` if execution policy blocks `npm.ps1`.

```sh
npm run typecheck
npm run lint
npm test
npm run build
```

## Data and assumptions

- The async mock API seeds the workspace with fictional customers, products, orders, and activity. A successful write stores the full snapshot in this browser's `localStorage` under `typed-operations-dashboard.v1`. Clear that key to restore sample data. When an earlier snapshot has no catalog, the mock loads the starter products alongside the existing records and saves them together on the next write. Writes use a browser lock where Web Locks are available. Reload other open tabs to see changes, and use a single tab in browsers without Web Locks.
- Name, company, and a correctly formatted email are required. Email format validation does not check deliverability.
- Orders use USD and accept whole quantities. The optional discount is a whole percentage from 0 to 100. Totals use integer cents and round half up once after applying the discount. Catalog orders capture the product name and price at creation. Later product edits have no effect on the saved order.
- The mock persists each change and its activity entry together. Setting an order to its existing status leaves the feed alone. Activity timestamps are stored in UTC and displayed in the browser's timezone.

## Inventory rules

- An order starts **Pending**. Moving it to **Processing** confirms the order and commits stock. The API combines quantities for repeated products and deducts them only after it has checked every product. A shortage leaves the order, stock, and Activity unchanged.
- Cancelling from **Pending** leaves stock as-is. Cancelling from **Processing** restores the committed quantities. Moving from **Processing** to **Completed** finalizes the deduction. Completed and Cancelled are terminal. Retrying the current status has no effect.
- Legacy orders have no product IDs and never change inventory, even when their item names match catalog products. Their original descriptions, prices, totals, and history stay available.
- Stock of 5 units or fewer is low, including zero. SKUs are trimmed and compared case-insensitively. Available and Processing units are capped at 1,000,000 per product so a later cancellation has room to restore its stock. Product edits keep stock intact. Use **Replenish** to add units after creation.

## Demo walkthrough

1. In **Products**, search for `DESK-01`. In the sample catalog, Desk organizer has 8 available units.
2. In **Orders**, create an order for 4 Desk organizers and apply a discount if you like. Open the order ID to see the captured unit price and total.
3. Change the order to **Processing**. In **Overview**, the pending count drops by one and Desk organizer appears under Low-stock inventory with 4 available. The cards open the corresponding filtered tables. **Activity** records both the status change and the stock deduction.
4. Cancel that Processing order to restore the 4 units and remove Desk organizer from the low-stock list. Then try **Replenish** in Products to record a separate stock addition.

## Start reading here

1. [src/domain.ts](src/domain.ts) defines the entities and total calculation.
2. [src/api.ts](src/api.ts) implements the async mock transport and validates every response as `unknown`. Its parser checks field types, ranges, dates, unique IDs, and order-to-customer references before exposing a typed snapshot.
3. [src/App.tsx](src/App.tsx) owns the authoritative UI snapshot and load/save/error state in a discriminated reducer. Navigation, search, filters, and the active dialog are local UI state.
4. [src/Forms.tsx](src/Forms.tsx) owns draft fields and accessible validation. [src/DataTable.tsx](src/DataTable.tsx) renders customer and order rows through typed column definitions.


