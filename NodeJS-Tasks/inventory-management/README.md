# Inventory Management

Manage stock levels and track changes in product quantities.

## Features

- Add, edit and delete products. Search by name and filter by category and stock status.
- Enter a positive unit count between the minus and plus buttons to adjust stock.
- Review dated stock movements, including opening quantities and stock removed on deletion.
- Monitor units, product count, inventory value and products at or below their threshold.

## Technology and storage

Node.js and Express serve static HTML5, CSS3 and vanilla JavaScript.
The browser saves products and movement history under `inventory-management.stock` in Local Storage. Data is specific to this browser profile and origin. Clearing site data removes it. Prices use USD and are stored in cents.

## Project layout

```text
inventory-management/
  public/
    index.html
    style.css
    script.js
  server.js
  package.json
  package-lock.json
  .gitignore
  README.md
```

## Install and run

Install Node.js 18 or later with npm. From this project's directory run

```sh
npm install
npm start
```

Open [Inventory Management](http://localhost:3002). Stop the server with Ctrl+C.

Use Grid or Table to browse stock. Add Product and the product menu open a side panel. Optional photos are resized locally and stored with the records in browser storage. Large collections can reach the browser quota.
