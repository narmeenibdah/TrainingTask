# StockFlow learning guide

## Follow the data

**User input → Validation → State/data update → DOM rendering → Persistence/API.** In local writes, the app validates and persists the transaction before reflecting the updated state in the DOM. If validation or storage fails, the page shows the error. For remote reads, render the loading state before calling the API and render the outcome after resolution.

1. In **Sales & POS**, add a product, choose a customer and enter a discount. The page captures browser events and reads controls via the DOM and FormData.
2. On checkout, the storage module loads the latest records. `sell()` verifies product availability and customer selection. `priceCart()` checks values and calculates the subtotal, discount, tax and total.
3. `sell()` snapshots product and customer values, records stock movements and appends the order. A late validation error discards the draft because the draft was never written to localStorage.
4. On a successful commit the UI redraws the cart, clears temporary session state and links to the saved invoice. The dashboard rereads the same records to compute updated metrics.
5. In Country Explorer, the page starts with an accessible loading state, `fetch()` awaits data, the HTTP wrapper checks `response.ok`, a data module normalizes the JSON, and the renderer filters the returned array.

## Concept map

| Concept | Read |
| --- | --- |
| Constants, primitive values, strings and numbers | `src/js/data/seed.js`, `src/js/utils/format.js` |
| Variables, booleans, comparisons and conditions | `src/js/pages/records.js`, `src/js/core/operations.js` |
| Switch and introductory arithmetic | `src/js/core/operations.js`, `exercises/day-12/J-B01.js` |
| Type checks, loops, function arguments, and guard clauses | `src/js/storage/store.js`, `src/js/core/operations.js` |
| Arrays, objects, arrow functions and callbacks | `src/js/core/metrics.js` |
| map, filter, find, reduce, some, every | `src/js/pages/tasks.js`, `src/js/core/metrics.js`, `src/js/storage/store.js` |
| Destructuring, spread and template literals | `src/js/pages/tasks.js`, `src/js/core/operations.js`, `src/js/components/ui.js` |
| querySelector, querySelectorAll, createElement, textContent and classList | `src/js/pages/tasks.js` |
| addEventListener, preventDefault, forms, and delegated events | `src/js/pages/tasks.js`, `src/js/components/ui.js` |
| JSON parsing, serialization, validation and localStorage | `src/js/storage/store.js` |
| Temporary sessionStorage | `src/js/core/auth.js`, `src/js/pages/sales.js`, `src/js/pages/tasks.js` |
| Promises and IndexedDB request/transaction lifecycle | `src/js/storage/images.js` |
| async/await, fetch, HTTP status and response JSON | `src/js/api/http.js`, `src/js/api/countries.js` |
| try/catch/finally and live UI states | `src/js/pages/countries.js`, `src/js/pages/practice.js` |
| ES module import/export and module separation | `src/js/main.js`, `src/js/api/`, `src/js/components/` |

## Debug one layer at a time

- Inspect the submit event and FormData in the debugger. Check whether native validation prevents the event and whether blank fields are distinguishable from zero.
- Step through the store update. Confirm that checkout rejects stock shortages before a commit. Inspect the Application tab for the saved order and matching movement.
- Use the Network tab to inspect a country request or simulate a failure. Compare a failed network request, an HTTP error response and a successful response with an empty collection. Confirm retry clears loading.
- Use the browser console to watch errors and class changes. Toggle dark mode, change viewport size, and verify keyboard focus after closing the menu or dialog.
- Use the tests as a map to the code. Re-run the smallest failing scenario after a fix, then run the full build and both suites.

## Independent work

Use the [Day 12 study references](exercises/day-12/README.md) to work through at least six challenges, including J-B02, J-B05 and J-B07. Try solving each challenge on your own before reading its AI-assisted solution. Do the Day 13 DOM lab, the Day 14 refactor and debug labs, and the Day 15 assessment questions. Read the separate Day 15 reference notes after attempting the questions. None of these activities records completion of a timed or independent assessment.
