const $ = selector => document.querySelector(selector);
const money = cents => (cents / 100).toLocaleString("en-US", {
  style: "currency", currency: "USD"
});

function element(tag, text, className = "") {
  const node = document.createElement(tag);
  node.textContent = text;
  node.className = className;
  return node;
}

function button(label, action, style = "") {
  const control = element("button", label, style);
  control.type = "button";
  control.onclick = action;
  return control;
}

function showError(message) {
  if ($("dialog").open) {
    $("#save-error").textContent = message;
    return;
  }
  $("#error").textContent = message;
  $("#error").scrollIntoView({ block: "nearest" });
}

function save(data) {
  try {
    localStorage.setItem(key, JSON.stringify(data));
    $("#error").textContent = "";
    return true;
  } catch {
    showError("Could not save changes. Check browser storage.");
    return false;
  }
}

function load(fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    showError("Stored data is unavailable. Check browser storage before continuing.");
    throw new Error("Unable to read records");
  }
}

const key = "expense-tracker.expenses";
const categories = ["Food", "Transportation", "Shopping", "Education", "Bills", "Entertainment", "Health", "Other"];
let records = load([]);
if (!records.length) {
  const iso = offset => new Date(Date.now() - offset * 86400000).toISOString().slice(0, 10);
  records = [
    { id: crypto.randomUUID(), title: "Weekly groceries", price: 8460, category: "Food", date: iso(1) },
    { id: crypto.randomUUID(), title: "Apartment utilities", price: 12500, category: "Bills", date: iso(3) },
    { id: crypto.randomUUID(), title: "Metro pass", price: 4200, category: "Transportation", date: iso(4) },
    { id: crypto.randomUUID(), title: "Online course", price: 6800, category: "Education", date: iso(6) },
    { id: crypto.randomUUID(), title: "Pharmacy", price: 3150, category: "Health", date: iso(8) },
    { id: crypto.randomUUID(), title: "Cinema with friends", price: 2700, category: "Entertainment", date: iso(10) },
    { id: crypto.randomUUID(), title: "Office supplies", price: 2350, category: "Shopping", date: iso(12) }
  ];
  save(records);
}

function commit(updated) {
  if (!save(updated)) return false;
  records = updated;
  render();
  return true;
}

function svg(pathData) {
  const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  icon.setAttribute("viewBox", "0 0 24 24");
  icon.setAttribute("aria-hidden", "true");
  const path = document.createElementNS(icon.namespaceURI, "path");
  path.setAttribute("d", pathData);
  icon.append(path);
  return icon;
}

function categoryIcon(category) {
  const paths = {
    Food: "M4 3v7h6V3M7 3v18M19 21V3q-5 1-5 11h5",
    Transportation: "M5 18V5q0-3 7-3t7 3v13zM5 11h14M8 15h1m6 0h1M7 18v3m10-3v3M6 6h12",
    Shopping: "M4 7h16l1 14H3zM9 10V5a3 3 0 0 1 6 0v5",
    Education: "M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14",
    Bills: "M5 3h14v18l-4-2-3 2-3-2-4 2zM9 8h6m-6 5h4",
    Entertainment: "M3 3h18v18H3zM7 3v18M17 3v18M3 8h4m10 0h4M3 16h4m10 0h4M7 12h10",
    Health: "M9 3h6v6h6v6h-6v6H9v-6H3V9h6z",
    Other: "M4 4h16v16H4zM4 12h16M12 4v16"
  };
  const box = element("span", "", "icon");
  box.append(svg(paths[category]));
  return box;
}

const palette = {
  Food: "#B77945", Transportation: "#657D8C", Shopping: "#8A7A91", Education: "#777B67",
  Bills: "#526B4E", Entertainment: "#A99357", Health: "#6F8668", Other: "#73776F"
};

$("#today").textContent = new Date().toLocaleDateString("en-US", {
  month: "short", day: "numeric", year: "numeric"
});

function summary() {
  const total = records.reduce((sum, item) => sum + item.price, 0);
  $("#total").textContent = money(total);
  $("#count").textContent = records.length;
  const highest = records.reduce((max, item) => Math.max(max, item.price), 0);
  $("#highest").textContent = money(highest);

  const groups = $("#groups");
  groups.replaceChildren();
  const slices = [];
  let start = 0;
  const categoryTotals = categories.map(category => {
    const amount = records.filter(item => item.category === category)
      .reduce((sum, item) => sum + item.price, 0);
    return { category, amount };
  }).filter(item => item.amount).sort((a,b) => b.amount - a.amount);
  for (const {category, amount} of categoryTotals) {
    const end = start + amount / total * 100;
    slices.push(palette[category] + " " + start + "% " + end + "%");
    start = end;
    const line = element("div", category, "legend");
    line.style.setProperty("--color", palette[category]);
    line.append(element("b", money(amount)), element("span", (amount / total * 100).toFixed(1) + "%"));
    line.style.setProperty("--share", amount / total * 100 + "%");
    groups.append(line);
  }
  $("#ring").style.background = total ? "conic-gradient(" + slices.join(",") + ")" : "";
  $("#number").textContent = money(total);
  $("#ring").hidden = !records.length;
  if (!records.length) {
    groups.append(element("strong", "No spending recorded"),
      element("p", "Your category totals will appear here after your first expense."));
  }
}

const entry = $("#entry");
let editing = null;

for (const category of categories) {
  $("#category").add(new Option(category, category));
  $("#filter").add(new Option(category, category));
}

const modal = $("dialog");
const messages = {
  title: "Enter an expense title.",
  price: "Enter a positive amount up to $99,999,999 with at most two decimal places.",
  category: "Select a category.",
  date: "Choose a valid date."
};

function validate(field) {
  const valid = field.value.trim() !== "" && field.validity.valid;
  field.setAttribute("aria-invalid", String(!valid));
  $("#" + field.id + "-error").textContent = valid ? "" : messages[field.id];
  return valid;
}

function openForm(item = null) {
  editing = item?.id ?? null;
  entry.reset();
  $("#save-error").textContent = "";
  for (const id of Object.keys(messages)) {
    $("#" + id).removeAttribute("aria-invalid");
    $("#" + id + "-error").textContent = "";
  }
  $("#mode").textContent = item ? "Edit Expense" : "Add Expense";
  $("#submit").textContent = item ? "Save Changes" : "Add Expense";
  if (item) {
    $("#title").value = item.title;
    $("#price").value = (item.price / 100).toFixed(2);
    $("#category").value = item.category;
    $("#date").value = item.date;
  }
  modal.showModal();
  $("#title").focus();
}

$("#first").onclick = $("#add").onclick = () => openForm();
$("#close").onclick = $("#cancel").onclick = () => modal.close();
entry.oninput = event => {
  if (event.target.hasAttribute("aria-invalid")) validate(event.target);
};

entry.onsubmit = event => {
  event.preventDefault();
  const invalid = Object.keys(messages).map(id => $("#" + id)).filter(field => !validate(field));
  if (invalid.length) {
    invalid[0].focus();
    return;
  }
  const item = {
    id: editing || crypto.randomUUID(),
    title: $("#title").value.trim(),
    price: Math.round($("#price").valueAsNumber * 100),
    category: $("#category").value,
    date: $("#date").value
  };
  const updated = editing
    ? records.map(record => record.id === editing ? item : record)
    : [item, ...records];
  if (commit(updated)) {
    modal.close();
    resetFilters();
    const row = Array.from($("#list").rows).find(row => row.dataset.id === String(item.id));
    if (editing) row.querySelector("button").focus();
    else $("#add").focus();
  }
};

function remove(item) {
  const updated = records.filter(record => record.id !== item.id);
  commit(updated);
}

function resetFilters() {
  for (const field of document.querySelectorAll(".filters input, .filters select")) {
    field.value = "";
  }
  render();
}

$(".filters").oninput = render;
$("#clear").onclick = $("#reset").onclick = resetFilters;

function actionButton(label, path, action) {
  const control = button("", action, "plain " + label.toLowerCase());
  control.title = label;
  control.setAttribute("aria-label", label);
  control.append(svg(path));
  return control;
}

const formatDate = new Intl.DateTimeFormat("en-US", {
  month: "short", day: "numeric", year: "numeric"
});

function render() {
  summary();
  const list = $("#list");
  list.replaceChildren();
  $("#blank").hidden = records.length > 0;
  for (const item of records) {
    if ($("#filter").value && item.category !== $("#filter").value) continue;
    if ($("#day").value && item.date !== $("#day").value) continue;
    const row = list.insertRow();
    row.dataset.id = item.id;
    row.style.setProperty("--color", palette[item.category]);
    const details = element("div", "", "details");
    details.append(categoryIcon(item.category), element("strong", item.title));
    row.insertCell().append(details);
    row.insertCell().append(element("span", item.category, "badge"));
    row.insertCell().textContent = formatDate.format(new Date(item.date + "T12:00:00"));
    row.insertCell().textContent = money(item.price);
    const actions = element("div", "", "actions");
    actions.append(
      actionButton("Edit", "M4 16 17 3l4 4L8 20l-5 1zM14 6l4 4", () => openForm(item)),
      actionButton("Delete", "M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7", () => remove(item))
    );
    row.insertCell().append(actions);
  }
  $("table").hidden = !list.rows.length;
  $("#no-match").hidden = !records.length || list.rows.length > 0;
}

render();
