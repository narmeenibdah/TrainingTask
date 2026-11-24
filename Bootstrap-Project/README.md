# Tech Point — Bootstrap Training Project

A responsive, fictional software-company website built for the Day 06–08 Bootstrap exercises.

## Pages (11 HTML pages)
- `index.html` — Home, hero, services, pricing, FAQ, contact modal
- `dashboard.html` — Dashboard topbar/sidebar, KPI cards, projects table
- `login.html` — Admin login validation demo (no real authentication)
- `about.html`, `services.html`, `pricing.html`, `products.html`, `projects.html`, `blog.html`, `faq.html`, `contact.html`

## Technologies
HTML5, CSS3, Bootstrap 5.3.8 CDN, vanilla JavaScript.

## Run locally
Extract the ZIP and open `index.html` in a browser with an internet connection for the Bootstrap CDN. For best results, use VS Code Live Server.

## Exercises
- Day 06: Bootstrap hero, responsive cards, pricing B01, dashboard B03, custom stylesheet.
- Day 07: offcanvas navigation, contact modal, FAQ accordion, validation.
- Day 08: 11 linked HTML pages, multiple JS-driven Bootstrap components, README.

## Important demo limitations
- Prices, company statistics, projects, and contact information are sample data.
- Contact forms validate on the client only; no messages are sent.
- Login validates form input only; no authentication is implemented.
- Project View/Edit modal is an explanatory demo, not a data editor.
- Git commits and live deployment must be performed in your own GitHub repository; they cannot be included as authentic history in a ZIP.

## Suggested manual QA
1. Test navbar and offcanvas on phone and desktop.
2. Check 3/2/1-column cards and dashboard 4/2/1-column cards.
3. Scroll the project table on narrow screens.
4. Open/close contact modal and accordion; submit invalid and valid form input.
5. Tab through links and buttons; check browser console for errors.
6. Verify all page links and GitHub Pages deployment.

## Suggested commit sequence (run yourself)
`git add . && git commit -m "Set up Bootstrap responsive pages"`
`git add . && git commit -m "Add interactive components and dashboard"`
`git add . && git commit -m "Complete multi-page site and documentation"`

## Exit Ticket draft — personalize before submitting
**What did I build?** A responsive Tech Point website with Bootstrap cards, pricing, dashboard, navigation, forms, and FAQ.

**What difficulty did I solve?** I separated the dashboard from the marketing homepage and adapted its layout for smaller screens.

**What concept can I explain?** Bootstrap containers, rows, columns, gutters, responsive breakpoints, and JS components.

**What remains incomplete?** Real authentication, backend form submission, GitHub publishing, and final browser QA (if not completed yet).
