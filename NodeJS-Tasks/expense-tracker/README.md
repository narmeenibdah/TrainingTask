# Expense Tracker

Record personal spending and review expense history.

## Features

- Add, edit and delete expenses with a title, amount, category and date.
- Filter by category and exact date together, or reset both filters.
- Review the count, total and category breakdown across all expenses. Filters only change the history list.

## Technology and storage

Node.js and Express serve static HTML5, CSS3 and vanilla JavaScript.
The browser saves expenses under `expense-tracker.expenses` in Local Storage. Data is specific to this browser profile and origin. Clearing site data removes it. Prices use USD and are stored in cents.

## Project layout

```text
expense-tracker/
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

Open [Expense Tracker](http://localhost:3001). Stop the server with Ctrl+C.

## Dashboard

Use Add Expense or the pencil action to open the form. The all-time summary shows the total, count and largest single expense. Category shares and bars reflect all stored records. Filters apply to the history table only.
