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

function stat(label, value) {
  const card = element("div","");
  card.append(element("span",label));
  card.append(element("strong", value));
  return card;
}

function empty(message) {
  return element("p", message, "empty");
}

function showError(message) {
  if ($("dialog")?.open) {
    $("#issue").textContent = message;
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

const key = "inventory-management.stock";
const categories = ["Electronics", "Accessories", "Audio", "Cameras", "Office", "Other"];
let { records, movements } = load({ records: [], movements: [] });
const photoMap = {
  "Studio Headphones":"images/wireless-headphones.jpg",
  "Aero Laptop 14":"images/laptop.jpg",
  "Nova Smartphone":"images/smartphone.jpg",
  "Mechanical Keyboard":"images/keyboard.jpg",
  "Pulse Smartwatch":"images/smartwatch.jpg",
  "Wireless Speaker":"images/speaker.jpg",
  "Mirrorless Camera":"images/camera.jpg",
  "Precision Mouse":"images/mouse.jpg"
};
for (const record of records) {
  if (photoMap[record.title]) record.image = photoMap[record.title];
}
const hasOldCatalog = records.some(item => ["Classic Notebook","Ceramic Coffee Mug","Canvas Backpack","Graphite Pencil Set","Modern Desk Lamp","Wireless Headphones"].includes(item.title));
const hasOldMovements = movements.some(item => ["Wireless Headphones","Canvas Backpack"].includes(item.title));
if (!records.length || hasOldCatalog || hasOldMovements) {
  const demo = [
    ["Studio Headphones", 1495, "Electronics", 18, 5, "images/wireless-headphones.jpg"],
    ["Aero Laptop 14", 129900, "Electronics", 7, 3, "images/laptop.jpg"],
    ["Nova Smartphone", 89900, "Electronics", 12, 4, "images/smartphone.jpg"],
    ["Mechanical Keyboard", 3295, "Accessories", 32, 10, "images/keyboard.jpg"],
    ["Pulse Smartwatch", 4599, "Electronics", 0, 6, "images/smartwatch.jpg"],
    ["Wireless Speaker", 2795, "Audio", 24, 8, "images/speaker.jpg"],
    ["Mirrorless Camera", 64900, "Electronics", 5, 2, "images/camera.jpg"],
    ["Precision Mouse", 1895, "Accessories", 21, 7, "images/mouse.jpg"]
  ];
  records = demo.map(([title, price, category, quantity, threshold, image]) => ({
    id: crypto.randomUUID(), title, price, category, quantity, threshold, image
  }));
  movements = [
    { id: crypto.randomUUID(), title: "Studio Headphones", date: new Date().toISOString(), type: "Stock in", units: 18 },
    { id: crypto.randomUUID(), title: "Aero Laptop 14", date: new Date(Date.now() - 3600000).toISOString(), type: "Stock out", units: 2 },
    { id: crypto.randomUUID(), title: "Nova Smartphone", date: new Date(Date.now() - 7200000).toISOString(), type: "Stock in", units: 12 }
  ];
  save({ records, movements });
}

function statusOf(item) {
  if (!item.quantity) return "Out of Stock";
  return item.quantity <= item.threshold ? "Low Stock" : "In Stock";
}

// Keep the quantity and its movement in the same storage write.
function commit(updated, item, quantity) {
  const difference = quantity - item.quantity;
  const history = [...movements];
  if (difference) {
    history.unshift({
      id: crypto.randomUUID(), title: item.title, date: new Date().toISOString(),
      type: difference > 0 ? "Stock in" : "Stock out", units: Math.abs(difference)
    });
  }
  const value = updated.reduce((sum, row) => sum + row.quantity * row.price, 0);
  if (!Number.isSafeInteger(value)) {
    showError("Inventory value is too large. Reduce the quantity or price.");
    return false;
  }
  if (!save({ records: updated, movements: history })) return false;
  records = updated;
  movements = history;
  render();
  return true;
}

function saveProduct(updated, item) {
  const previous = records.find(row => row.id === item.id);
  return commit(updated, { ...item, quantity: previous?.quantity || 0 }, item.quantity);
}

function controls(item) {
  const group = element("div", "", "adjust");
  const amount = element("input", "");
  amount.type = "number";
  amount.min = 1;
  amount.value = 1;
  amount.required = true;
  amount.setAttribute("aria-label", "Units to adjust for " + item.title);

  function adjust(direction) {
    if (!amount.reportValidity()) return;
    const quantity = item.quantity + direction * amount.valueAsNumber;
    if (quantity < 0) return showError("Cannot remove more units than are in stock.");
    if (quantity > 999999) return showError("Maximum stock is 999,999 units per product.");
    const updated = records.map(row => row.id === item.id ? { ...item, quantity } : row);
    if (commit(updated, item, quantity) && editing === item.id) $("#quantity").value = quantity;
  }

  group.append(button("−", () => adjust(-1)), amount, button("+", () => adjust(1)));
  return group;
}

function summary() {
  const units = records.reduce((sum, item) => sum + item.quantity, 0);
  const value = records.reduce((sum, item) => sum + item.quantity * item.price, 0);
  const low = records.filter(item => item.quantity <= item.threshold).length;
  $("#stats").replaceChildren(stat("Products", records.length), stat("Available units", units),
    stat("Inventory value", money(value)), stat("Low or out of stock", low));

  const history = $("#history");
  history.replaceChildren();
  for (const move of movements) {
    const line = element("article", "", "row");
    line.append(element("strong", move.title, "details"), element("span", (move.type === "Stock in" ? "↗ Stock in +" : "↘ Stock out −") + move.units, move.type === "Stock in" ? "green" : "red"),
      element("small", new Date(move.date).toLocaleString()));
    history.append(line);
  }
  if (!movements.length) history.append(empty("No stock movements yet."));
}

const entry = $("#entry");
let editing = null;

for (const category of categories) {
  $("#category").add(new Option(category, category));
  $("#filter").add(new Option(category, category));
}

function clearForm() {
  editing = null;
  entry.reset();
  $("#submit").textContent = "Add Product";
  $("#issue").textContent = "";
  $("#heading").textContent = "Add Product";
  setImage("");
  $("dialog").close();
}

function edit(item) {
  editing = item.id;
  $("#title").value = item.title;
  $("#price").value = (item.price / 100).toFixed(2);
  $("#category").value = item.category;
  $("#quantity").value = item.quantity;
  $("#threshold").value = item.threshold;
  $("#submit").textContent = "Save";
  $("#heading").textContent = "Edit Product";
  setImage(item.image || "");
  $("dialog").showModal();
  $("#title").focus();
}

$("#close").onclick = $("#cancel").onclick = clearForm;
$("dialog").oncancel = clearForm;
$("#add").onclick = () => {
  clearForm();
  $("dialog").showModal();
  $("#title").focus();
};

let photo = "";
let revision = 0;
function setImage(url) {
  revision++;
  photo = url;
  $("#preview").hidden = $("#discard").hidden = !url;
  if (url) $("#preview").src = url;
  else $("#preview").removeAttribute("src");
  $("#submit").disabled = false;
}
$("#discard").onclick = () => {
  $("#photo").value = "";
  setImage("");
};
$("#photo").onchange = async event => {
  const file = event.target.files[0];
  const current = ++revision;
  $("#issue").textContent = "";
  $("#submit").disabled = true;
  try {
    const bitmap = await createImageBitmap(file);
    if (revision !== current) return bitmap.close();
    const canvas = document.createElement("canvas");
    const scale = Math.min(1,480 / Math.max(bitmap.width, bitmap.height));
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    canvas.getContext("2d").drawImage(bitmap,0,0,canvas.width,canvas.height);
    bitmap.close();
    setImage(canvas.toDataURL("image/webp",.78));
  } catch {
    if (revision !== current) return;
    $("#photo").value = "";
    $("#submit").disabled = false;
    showError("Choose a valid product image.");
  }
};

entry.onsubmit = event => {
  event.preventDefault();
  const item = {
    image: photo,
    id: editing || crypto.randomUUID(),
    title: $("#title").value.trim(),
    price: Math.round($("#price").valueAsNumber * 100),
    category: $("#category").value,
    quantity: $("#quantity").valueAsNumber,
    threshold: $("#threshold").valueAsNumber
  };
  const updated = editing
    ? records.map(record => record.id === editing ? item : record)
    : [item, ...records];
  if (saveProduct(updated, item)) {
    clearForm();
    resetFilters();
  }
};

function remove(item) {
  const updated = records.filter(record => record.id !== item.id);
  if (commit(updated, item, 0) && editing === item.id) clearForm();
}

function resetFilters() {
  for (const field of document.querySelectorAll(".filters input, .filters select")) {
    field.value = "";
  }
  render();
}

$(".filters").oninput = render;
$("#reset").onclick = resetFilters;

let table = false;
$("#grid").onclick = () => { table = false; render(); };
$("#table").onclick = () => { table = true; render(); };

function picture(item) {
  if (!item.image) return $(".identity svg").cloneNode(true);
  const img = element("img","");
  img.alt = "";
  img.src = item.image;
  return img;
}

function actions(item) {
  const menu = element("details","");
  menu.name = "actions";
  const toggle = element("summary","•••");
  toggle.setAttribute("aria-label","Actions for " + item.title);
  const options = element("div","","panel");
  options.append(button("Edit",()=>{ menu.open=false; edit(item); }),
    button("Delete",()=>remove(item),"danger"));
  menu.append(toggle,options);
  return menu;
}
document.addEventListener("click",event=>{
  if (!event.target.closest("details")) $("details[open]")?.removeAttribute("open");
});

function render() {
  summary();
  const list = $("#list");
  list.replaceChildren();
  $("#grid").setAttribute("aria-pressed",!table);
  $("#table").setAttribute("aria-pressed",table);
  list.className = table ? "table-wrap" : "grid";
  const sheet = element("table","");
  const header = sheet.createTHead().insertRow();
  for (const name of ["Product","Category","Price","Units","Adjust","Status","Value","Actions"]) header.append(element("th",name));
  const body = sheet.createTBody();
  let count = 0;
  for (const item of records) {
    if ($("#filter").value && item.category !== $("#filter").value) continue;
    if (!item.title.toLowerCase().includes($("#search").value.trim().toLowerCase())) continue;
    if ($("#status").value && statusOf(item) !== $("#status").value) continue;
    count++;
    const color = !item.quantity ? "red" : item.quantity <= item.threshold ? "amber" : "green";
    const badge = element("span",statusOf(item),"badge " + color);
    const title = element("strong",item.title);
    const image = picture(item);
    const category = element("small",item.category);
    const price = element("b",money(item.price));
    if (table) {
      const row = body.insertRow();
      row.insertCell().append(image,title);
      for (const value of [category,price,String(item.quantity),controls(item),badge,money(item.price * item.quantity),actions(item)]) row.insertCell().append(value);
    } else {
      const card = element("article","","panel");
      const top = element("div","","bar");
      top.append(badge,actions(item));
      const cover = element("div","","cover");
      cover.append(image);
      const inventory = element("div","","inventory-info");
      const quantity = element("div","","quantity-block");
      quantity.append(element("span","Available"),element("strong",String(item.quantity)));
      const threshold = element("div","","threshold-block");
      threshold.append(element("span","Low-stock threshold"),element("strong",String(item.threshold)));
      inventory.append(quantity,threshold);
      const bottom = element("div","","stock-controls");
      bottom.append(controls(item));
      card.append(top,cover,category,title,price,inventory,bottom);
      list.append(card);
    }
  }
  $(".count").textContent = count;
  if (count && table) list.append(sheet);
  if (!count) {
    const state = empty(records.length ? "No matching products" : "No products yet");
    state.prepend(picture({}));
    if (!records.length) state.append(element("small","Add a product to start tracking stock."),button("Add Product",$("#add").onclick,"primary"));
    list.append(state);
  }
}

render();
