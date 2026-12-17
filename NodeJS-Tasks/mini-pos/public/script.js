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
  const card = element("div", label);
  card.append(element("strong", value));
  return card;
}

function empty(message) {
  return element("p", message, "empty");
}

function showError(message) {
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

const key = "mini-pos.sales";
const products = [
  { name: "Studio Headphones", price: 1495, category: "Audio", stock: 18, image: "images/wireless-headphones.jpg" },
  { name: "Aero Laptop 14", price: 129900, category: "Computers", stock: 7, image: "images/laptop.jpg" },
  { name: "Nova Smartphone", price: 89900, category: "Phones", stock: 12, image: "images/smartphone.jpg" },
  { name: "Mechanical Keyboard", price: 3295, category: "Accessories", stock: 32, image: "images/keyboard.jpg" },
  { name: "Pulse Smartwatch", price: 4599, category: "Wearables", stock: 0, image: "images/smartwatch.jpg" },
  { name: "Mirrorless Camera", price: 64900, category: "Cameras", stock: 5, image: "images/camera.jpg" },
  { name: "Wireless Speaker", price: 2795, category: "Audio", stock: 24, image: "images/speaker.jpg" },
  { name: "Precision Mouse", price: 1895, category: "Accessories", stock: 21, image: "images/mouse.jpg" }
];
let cart = [];
let sales = load([]);
const hasOldSales = sales.some(sale => sale.items?.some(item => ["Classic Notebook","Ceramic Coffee Mug","Canvas Backpack","Graphite Pencil Set","Modern Desk Lamp","Wireless Headphones"].includes(item.name)));
if (!sales.length || hasOldSales) {
  const now = Date.now();
  sales = [
    { id: "INV-1048", date: new Date(now - 35 * 60000).toISOString(), items: [{ name: "Studio Headphones", price: 1495, quantity: 1 }, { name: "Precision Mouse", price: 1895, quantity: 1 }], subtotal: 3390, rate: 10, discount: 339, total: 3051 },
    { id: "INV-1047", date: new Date(now - 2 * 3600000).toISOString(), items: [{ name: "Nova Smartphone", price: 89900, quantity: 1 }], subtotal: 89900, rate: 0, discount: 0, total: 89900 },
    { id: "INV-1046", date: new Date(now - 4 * 3600000).toISOString(), items: [{ name: "Mechanical Keyboard", price: 3295, quantity: 1 }, { name: "Wireless Speaker", price: 2795, quantity: 1 }], subtotal: 6090, rate: 5, discount: 305, total: 5785 }
  ];
  save(sales);
}
const percent = $("#percent");

function showProducts() {
  const categoryNames = ["All Products", ...new Set(products.map(product => product.category))];
  const search = $("#productSearch");
  const filters = $("#categoryFilters");
  if (!filters.dataset.ready) {
    for (const category of categoryNames) {
      const control = button(category, () => {
        filters.dataset.selected = category;
        filters.querySelectorAll("button").forEach(item => item.classList.toggle("active", item === control));
        showProducts();
      }, "category-chip");
      control.classList.toggle("active", category === "All Products");
      filters.append(control);
    }
    filters.dataset.ready = "true";
    search.oninput = showProducts;
  }
  const selected = filters.dataset.selected || "All Products";
  const query = search.value.trim().toLowerCase();
  $("#catalog").replaceChildren();
  for (const product of products) {
    if (selected !== "All Products" && product.category !== selected) continue;
    if (query && !(`${product.name} ${product.category}`).toLowerCase().includes(query)) continue;
    const card = element("article", "", "product");
    const image = element("img", "");
    image.src = product.image;
    image.alt = product.name;
    const availability = element("small", product.stock ? product.stock + " in stock" : "Out of stock",
      product.stock ? "stock" : "stock out");
    const footer = element("div", "", "product-footer");
    footer.append(element("span", money(product.price)),
      button(product.stock ? "Add" : "Unavailable", () => change(product, 1), "product-add"));
    card.append(image, element("small", product.category), element("strong", product.name), availability, footer);
    card.querySelector("button").disabled = !product.stock;
    $("#catalog").append(card);
  }
}

function change(product, delta) {
  const line = cart.find(item => item.name === product.name);
  if (!line) cart.push({ ...product, quantity: 1 });
  else if (line.quantity + delta <= 0) cart = cart.filter(item => item !== line);
  else line.quantity += delta;
  renderCart();
}

function calculate() {
  const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const rate = percent.validity.valid ? percent.valueAsNumber : 0;
  const discount = Math.round(subtotal * Math.round(rate * 100) / 10000);
  return { subtotal, rate, discount, total: subtotal - discount };
}

function line(label, amount) {
  const row = element("div", "", "row");
  row.append(element("span", label, "details"), element("b", money(amount)));
  return row;
}

function totals(data) {
  return [line("Subtotal", data.subtotal), line("Discount (" + data.rate + "%)", -data.discount || 0),
    line("Total", data.total)];
}

function updateTotals() {
  percent.setCustomValidity("");
  $("#totals").replaceChildren(...totals(calculate()));
  $("#checkout").disabled = !cart.length;
  if (!percent.validity.valid) percent.setCustomValidity("Use 0 to 100 with up to two decimal places.");
}

function renderCart() {
  const items = $("#items");
  items.replaceChildren();
  for (const item of cart) {
    const row = line(item.name, item.quantity * item.price);
    if (item.image) {
      const picture = element("img", "", "cart-thumb");
      picture.src = item.image;
      picture.alt = "";
      row.insertBefore(picture, row.firstChild);
    }
    const controls = element("div", "", "adjust");
    controls.append(button("−", () => change(item, -1)), element("b", item.quantity),
      button("+", () => change(item, 1)), button("Remove", () => change(item, -item.quantity), "danger"));
    items.append(row, controls);
  }
  if (!cart.length) items.append(empty("Your cart is empty."));
  updateTotals();
}

function clearCart() {
  cart = [];
  percent.value = 0;
  renderCart();
}

function invoice(sale) {
  const receipt = $("#invoice");
  receipt.replaceChildren(element("h2", "Invoice #" + sale.id), element("small", new Date(sale.date).toLocaleString()));
  for (const item of sale.items) {
    receipt.append(line(item.name + " · " + item.quantity + " × " + money(item.price), item.quantity * item.price));
  }
  receipt.append(element("hr", ""), ...totals(sale));
  $("dialog").showModal();
}

function dailySummary() {
  const today = new Date().toDateString();
  const daily = sales.filter(sale => new Date(sale.date).toDateString() === today);
  const total = daily.reduce((sum, sale) => sum + sale.total, 0);
  $("#stats").replaceChildren(stat("Today's sales", money(total)), stat("Sales completed today", daily.length));
}

function historyList() {
  dailySummary();
  const history = $("#history");
  history.replaceChildren();
  for (const sale of sales) {
    const row = line(new Date(sale.date).toLocaleString(), sale.total);
    row.append(button("View invoice", () => invoice(sale)));
    history.append(row);
  }
  if (!sales.length) history.append(empty("No completed sales yet."));
}

$("#checkout").onclick = () => {
  if (!cart.length || !percent.reportValidity()) return;
  const sale = { id: crypto.randomUUID(), date: new Date().toISOString(), items: cart, ...calculate() };
  if (!save([sale, ...sales])) return;
  sales.unshift(sale);
  clearCart();
  historyList();
  invoice(sale);
};

$("#clear").onclick = clearCart;
percent.oninput = updateTotals;
showProducts();
renderCart();
historyList();
setInterval(dailySummary, 60000);

const mobileMenu = document.querySelector("#mobileMenu");
const workspace = document.querySelector("#workspace");
const shade = document.querySelector("#shade");
function setDrawer(open) {
  workspace.classList.toggle("expanded", open);
  shade.hidden = !open;
  mobileMenu.setAttribute("aria-expanded", String(open));
}
if (mobileMenu) {
  mobileMenu.onclick = () => setDrawer(!workspace.classList.contains("expanded"));
  shade.onclick = () => setDrawer(false);
  workspace.querySelectorAll("a").forEach(link => link.onclick = () => setDrawer(false));
  document.addEventListener("keydown", event => {
    if (event.key === "Escape") setDrawer(false);
  });
}

