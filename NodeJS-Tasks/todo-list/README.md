# TaskFlow

A responsive Kanban board with three lists, To Do, Pending and Completed. The Express server serves HTML, CSS and vanilla JavaScript. Cards stay in the browser.

## Run locally

Install Node.js 18 or later. From the `todo-list` directory run

```sh
npm install
npm start
```

Open [TaskFlow](http://localhost:3000). Press Ctrl+C to stop the server.

## Using the board

- **Create Task** opens a form with To Do selected. Choose any destination before creating the card.
- **Add a card** starts inline entry in the selected list. Enter saves and keeps the form open. Shift+Enter adds a line. Escape cancels.
- Click a card or focus it and press Enter to edit its title, description, list, labels, due date and checklist. Choose **Save changes** to apply edits. Escape, the close button and a click outside dismiss unsaved changes.
- Name any of six colored labels and check the ones to show. Filters use label colors. Upcoming includes today and future dates on unfinished cards.
- **Duplicate** creates a separate card from the current form. Deleting requires confirmation.
- Drag a card to the dashed position. Hold near the board edges to scroll horizontally or near the top and bottom of a list to scroll vertically. Press Escape to cancel a drag.
- With a card focused, use Alt+Up or Alt+Down to reorder it, and Alt+Left or Alt+Right to move between lists.
- Check a card to complete it. Unchecking restores its previous unfinished list, or To Do when unknown.
- Combine title search with list, label and date filters. The three-dot menu adds a card or sorts visible cards alphabetically.

## Storage

TaskFlow keeps the original Local Storage key `todo-list.tasks`. Earlier unfinished cards load in Pending and finished cards load in Completed. Existing IDs and relative order are retained. Missing IDs and metadata are filled in when loading, then persisted on the next saved change. Array order determines each card's position in its list.

Data belongs to the current browser profile and origin. It does not sync between devices. Clearing site data removes saved cards.

The sidebar filters cards by date or label. Use the bottom control to collapse it on desktop or the top menu on mobile. Keyboard shortcuts are available in the expanded sidebar.
