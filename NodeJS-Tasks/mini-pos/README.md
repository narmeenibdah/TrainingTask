# Mini POS

Practice checkout using six everyday products. No real payments are processed.

## Features

- Add products, adjust quantities, remove items or clear the cart.
- Apply a percentage discount from 0 to 100. Discounts round to the nearest cent.
- Complete a sale to generate an itemized invoice and reopen it later from sales history.
- Review today's sales count and total using the browser's local date.

## Technology and storage

Node.js and Express serve static HTML5, CSS3 and vanilla JavaScript.
The browser saves completed sales (excluding the active cart) under `mini-pos.sales` in Local Storage. Data is specific to this browser profile and origin. Clearing site data removes it. Prices use USD and are stored in cents.

## Project layout

```text
mini-pos/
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

Open [Mini POS](http://localhost:3003). Stop the server with Ctrl+C.
