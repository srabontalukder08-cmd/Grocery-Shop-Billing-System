/* =========================================================
   SabjiWala — Grocery Shop Billing & Inventory System
   Pure HTML/CSS/JS, data persisted in the browser (localStorage)
   ========================================================= */

const LOW_STOCK_LIMIT = 10;
const STORAGE_KEYS = { products: "gsb_products", sales: "gsb_sales", billCounter: "gsb_bill_counter" };

/* ---------- State ---------- */
let products = loadFromStorage(STORAGE_KEYS.products, seedProducts());
let sales = loadFromStorage(STORAGE_KEYS.sales, []);
let billCounter = loadFromStorage(STORAGE_KEYS.billCounter, 1000);
let cart = []; // { productId, name, price, qty }

/* ---------- Storage helpers ---------- */
function loadFromStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (e) {
    return fallback;
  }
}
function saveProducts() { localStorage.setItem(STORAGE_KEYS.products, JSON.stringify(products)); }
function saveSales() { localStorage.setItem(STORAGE_KEYS.sales, JSON.stringify(sales)); }
function saveBillCounter() { localStorage.setItem(STORAGE_KEYS.billCounter, JSON.stringify(billCounter)); }

function seedProducts() {
  return [
    { id: "p1", name: "Rice (Miniket) 1kg", category: "Grocery", price: 75, qty: 40 },
    { id: "p2", name: "Soybean Oil 1L", category: "Grocery", price: 185, qty: 25 },
    { id: "p3", name: "Red Lentil (Masoor Dal) 1kg", category: "Grocery", price: 120, qty: 18 },
    { id: "p4", name: "Potato 1kg", category: "Vegetable", price: 35, qty: 60 },
    { id: "p5", name: "Onion 1kg", category: "Vegetable", price: 80, qty: 8 },
    { id: "p6", name: "Egg (Dozen)", category: "Dairy", price: 145, qty: 15 },
    { id: "p7", name: "Milk Powder 500g", category: "Dairy", price: 340, qty: 6 },
    { id: "p8", name: "Biscuit Pack", category: "Snacks", price: 25, qty: 50 },
  ];
}

function uid() { return "p" + Math.random().toString(36).slice(2, 9); }

/* =========================================================
   TOASTS  (replaces alert())
   ========================================================= */
function showToast(message, type = "info") {
  const stack = document.getElementById("toast-stack");
  const toast = document.createElement("div");
  toast.className = "toast" + (type === "warn" ? " toast-warn" : type === "success" ? " toast-success" : "");
  toast.textContent = message;
  stack.appendChild(toast);
  setTimeout(() => {
    toast.classList.add("toast-out");
    setTimeout(() => toast.remove(), 200);
  }, 3200);
}

/* =========================================================
   CONFIRM / PROMPT MODAL  (replaces confirm() and prompt())
   ========================================================= */
const confirmOverlay = document.getElementById("confirm-overlay");
const confirmTitle = document.getElementById("confirm-title");
const confirmMessage = document.getElementById("confirm-message");
const confirmInputWrap = document.getElementById("confirm-input-wrap");
const confirmInput = document.getElementById("confirm-input");
const confirmOkBtn = document.getElementById("confirm-ok");
const confirmCancelBtn = document.getElementById("confirm-cancel");

function askConfirm({ title = "Are you sure?", message = "", withInput = false, inputValue = "" } = {}) {
  return new Promise(resolve => {
    confirmTitle.textContent = title;
    confirmMessage.textContent = message;
    confirmInputWrap.style.display = withInput ? "block" : "none";
    confirmInput.value = inputValue;
    confirmOverlay.classList.add("show");
    if (withInput) setTimeout(() => confirmInput.focus(), 50);

    function cleanup(result) {
      confirmOverlay.classList.remove("show");
      confirmOkBtn.removeEventListener("click", onOk);
      confirmCancelBtn.removeEventListener("click", onCancel);
      resolve(result);
    }
    function onOk() { cleanup(withInput ? confirmInput.value : true); }
    function onCancel() { cleanup(withInput ? null : false); }

    confirmOkBtn.addEventListener("click", onOk);
    confirmCancelBtn.addEventListener("click", onCancel);
  });
}

/* =========================================================
   Animated stat counters
   ========================================================= */
function animateValue(el, from, to, prefix = "", decimals = 0) {
  const duration = 500;
  const start = performance.now();
  function step(now) {
    const progress = Math.min((now - start) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    const current = from + (to - from) * eased;
    el.textContent = prefix + current.toFixed(decimals);
    if (progress < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

/* ---------- Tabs ---------- */
document.querySelectorAll(".nav-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".nav-btn").forEach(b => b.classList.remove("active"));
    document.querySelectorAll(".tab-panel").forEach(p => p.classList.remove("active"));
    btn.classList.add("active");
    document.getElementById(btn.dataset.tab).classList.add("active");
    if (btn.dataset.tab === "dashboard") renderDashboard();
    if (btn.dataset.tab === "billing") renderProductPickList();
    if (btn.dataset.tab === "stock") renderInventoryTable();
    if (btn.dataset.tab === "history") renderHistoryTable();
  });
});

/* ---------- Clock ---------- */
function tickClock() {
  const now = new Date();
  document.getElementById("clock").textContent = now.toLocaleTimeString();
  document.getElementById("today-date").textContent = now.toLocaleDateString(undefined, { weekday: "short", year: "numeric", month: "short", day: "numeric" });
}
tickClock();
setInterval(tickClock, 1000);

/* =========================================================
   DASHBOARD
   ========================================================= */
function renderDashboard() {
  const totalProducts = products.length;
  const totalUnits = products.reduce((sum, p) => sum + p.qty, 0);
  const todayStr = new Date().toDateString();
  const todaySales = sales.filter(s => new Date(s.date).toDateString() === todayStr)
                           .reduce((sum, s) => sum + s.total, 0);
  const lowStock = products.filter(p => p.qty > 0 && p.qty <= LOW_STOCK_LIMIT);

  const elProducts = document.getElementById("stat-total-products");
  const elUnits = document.getElementById("stat-total-units");
  const elSales = document.getElementById("stat-today-sales");
  const elLow = document.getElementById("stat-low-stock");

  animateValue(elProducts, parseFloat(elProducts.textContent) || 0, totalProducts);
  animateValue(elUnits, parseFloat(elUnits.textContent) || 0, totalUnits);
  animateValue(elSales, parseFloat((elSales.textContent || "").replace("৳", "")) || 0, todaySales, "৳", 2);
  animateValue(elLow, parseFloat(elLow.textContent) || 0, lowStock.length);

  renderSalesChart();

  const lowBody = document.getElementById("low-stock-body");
  lowBody.innerHTML = "";
  if (lowStock.length === 0) {
    lowBody.innerHTML = `<tr><td colspan="2" class="empty-row">All stocked up.</td></tr>`;
  } else {
    lowStock.forEach(p => {
      lowBody.innerHTML += `<tr><td>${escapeHtml(p.name)}</td><td>${p.qty} left</td></tr>`;
    });
  }

  const recentBody = document.getElementById("recent-bills-body");
  recentBody.innerHTML = "";
  const recent = [...sales].reverse().slice(0, 5);
  if (recent.length === 0) {
    recentBody.innerHTML = `<tr><td colspan="3" class="empty-row">No sales yet.</td></tr>`;
  } else {
    recent.forEach(s => {
      recentBody.innerHTML += `<tr><td>#${s.billNo}</td><td>${s.items.length}</td><td>৳${s.total.toFixed(2)}</td></tr>`;
    });
  }
}

function renderSalesChart() {
  const canvas = document.getElementById("sales-chart");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");

  // Match canvas resolution to its displayed size (crisp on any screen)
  const displayWidth = canvas.clientWidth || canvas.parentElement.clientWidth;
  const displayHeight = 160;
  canvas.width = displayWidth;
  canvas.height = displayHeight;

  // Build last 7 days totals
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    days.push({ label: d.toLocaleDateString(undefined, { weekday: "short" }), key: d.toDateString(), total: 0 });
  }
  sales.forEach(s => {
    const dateKey = new Date(s.date).toDateString();
    const day = days.find(d => d.key === dateKey);
    if (day) day.total += s.total;
  });

  const max = Math.max(...days.map(d => d.total), 1);
  const paddingBottom = 26;
  const paddingTop = 10;
  const chartHeight = displayHeight - paddingBottom - paddingTop;
  const barSlot = displayWidth / days.length;
  const barWidth = Math.min(38, barSlot * 0.5);

  ctx.clearRect(0, 0, displayWidth, displayHeight);
  ctx.font = "11px 'Work Sans', sans-serif";
  ctx.textAlign = "center";

  days.forEach((day, idx) => {
    const barHeight = (day.total / max) * chartHeight;
    const x = idx * barSlot + (barSlot - barWidth) / 2;
    const y = paddingTop + chartHeight - barHeight;

    const gradient = ctx.createLinearGradient(0, y, 0, paddingTop + chartHeight);
    gradient.addColorStop(0, "#1971b8");
    gradient.addColorStop(1, "#3a8fd0");
    ctx.fillStyle = gradient;

    const r = 5;
    ctx.beginPath();
    ctx.moveTo(x, y + Math.max(barHeight, 2));
    ctx.lineTo(x, y + r);
    ctx.arcTo(x, y, x + r, y, r);
    ctx.lineTo(x + barWidth - r, y);
    ctx.arcTo(x + barWidth, y, x + barWidth, y + r, r);
    ctx.lineTo(x + barWidth, y + Math.max(barHeight, 2));
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#5b6b57";
    ctx.fillText(day.label, x + barWidth / 2, displayHeight - 8);
  });
}

window.addEventListener("resize", () => {
  if (document.getElementById("dashboard").classList.contains("active")) renderSalesChart();
});

/* =========================================================
   BILLING COUNTER
   ========================================================= */
const productSearchInput = document.getElementById("product-search");
productSearchInput.addEventListener("input", renderProductPickList);

function renderProductPickList() {
  const query = productSearchInput.value.trim().toLowerCase();
  const list = document.getElementById("product-pick-list");
  const filtered = products.filter(p => p.name.toLowerCase().includes(query));
  list.innerHTML = "";

  if (filtered.length === 0) {
    list.innerHTML = `<p class="empty-row">No matching products.</p>`;
    return;
  }

  filtered.forEach(p => {
    const outOfStock = p.qty <= 0;
    const div = document.createElement("div");
    div.className = "pick-item" + (outOfStock ? " disabled" : "");
    div.innerHTML = `
      <div>
        <div class="pick-name">${escapeHtml(p.name)}</div>
        <div class="pick-meta">${escapeHtml(p.category || "General")} · ${outOfStock ? "Out of stock" : p.qty + " in stock"}</div>
      </div>
      <div class="pick-price">৳${p.price.toFixed(2)}</div>
    `;
    if (!outOfStock) {
      div.addEventListener("click", () => addToCart(p.id));
    }
    list.appendChild(div);
  });
}

function addToCart(productId) {
  const product = products.find(p => p.id === productId);
  if (!product) return;

  const existing = cart.find(c => c.productId === productId);
  const currentQtyInCart = existing ? existing.qty : 0;

  if (currentQtyInCart + 1 > product.qty) {
    showToast(`Only ${product.qty} unit(s) of "${product.name}" left in stock.`, "warn");
    return;
  }

  if (existing) {
    existing.qty += 1;
  } else {
    cart.push({ productId, name: product.name, price: product.price, qty: 1 });
  }
  renderCart();
}

function changeCartQty(productId, delta) {
  const item = cart.find(c => c.productId === productId);
  const product = products.find(p => p.id === productId);
  if (!item || !product) return;

  const newQty = item.qty + delta;
  if (newQty <= 0) {
    cart = cart.filter(c => c.productId !== productId);
  } else if (newQty > product.qty) {
    showToast(`Only ${product.qty} unit(s) of "${product.name}" available.`, "warn");
    return;
  } else {
    item.qty = newQty;
  }
  renderCart();
}

function removeFromCart(productId) {
  cart = cart.filter(c => c.productId !== productId);
  renderCart();
}

function renderCart() {
  const body = document.getElementById("cart-body");
  body.innerHTML = "";

  if (cart.length === 0) {
    body.innerHTML = `<tr><td colspan="6" class="empty-row">Cart is empty. Add products from the left.</td></tr>`;
  } else {
    cart.forEach((item, idx) => {
      const subtotal = item.price * item.qty;
      const row = document.createElement("tr");
      row.innerHTML = `
        <td>${idx + 1}</td>
        <td>${escapeHtml(item.name)}</td>
        <td>
          <div class="qty-stepper">
            <button data-action="minus">−</button>
            <span>${item.qty}</span>
            <button data-action="plus">+</button>
          </div>
        </td>
        <td class="num">${item.price.toFixed(2)}</td>
        <td class="num">${subtotal.toFixed(2)}</td>
        <td><button class="cart-remove" title="Remove">✕</button></td>
      `;
      row.querySelector('[data-action="minus"]').addEventListener("click", () => changeCartQty(item.productId, -1));
      row.querySelector('[data-action="plus"]').addEventListener("click", () => changeCartQty(item.productId, 1));
      row.querySelector(".cart-remove").addEventListener("click", () => removeFromCart(item.productId));
      body.appendChild(row);
    });
  }

  const totalItems = cart.reduce((sum, c) => sum + c.qty, 0);
  const totalAmount = cart.reduce((sum, c) => sum + c.qty * c.price, 0);
  document.getElementById("cart-item-count").textContent = totalItems;
  document.getElementById("cart-total").textContent = "৳" + totalAmount.toFixed(2);
  document.getElementById("receipt-bill-no").textContent = "Bill No. #" + (billCounter + 1);
}

document.getElementById("clear-cart-btn").addEventListener("click", () => {
  cart = [];
  renderCart();
});

document.getElementById("checkout-btn").addEventListener("click", () => {
  if (cart.length === 0) {
    showToast("Add at least one product to the cart before checking out.", "warn");
    return;
  }

  // Deduct stock
  cart.forEach(item => {
    const product = products.find(p => p.id === item.productId);
    if (product) product.qty -= item.qty;
  });
  saveProducts();

  billCounter += 1;
  saveBillCounter();

  const total = cart.reduce((sum, c) => sum + c.qty * c.price, 0);
  const sale = {
    billNo: billCounter,
    date: new Date().toISOString(),
    customer: document.getElementById("customer-name").value.trim() || "Walk-in Customer",
    items: cart.map(c => ({ name: c.name, qty: c.qty, price: c.price, subtotal: c.qty * c.price })),
    total
  };
  sales.push(sale);
  saveSales();

  showBillModal(sale);
  showToast(`Bill #${sale.billNo} generated — ৳${sale.total.toFixed(2)}`, "success");

  const receiptEl = document.getElementById("receipt");
  receiptEl.classList.add("checkout-flash");
  setTimeout(() => receiptEl.classList.remove("checkout-flash"), 500);

  cart = [];
  document.getElementById("customer-name").value = "";
  renderCart();
  renderProductPickList();
});

/* =========================================================
   STOCK MANAGER
   ========================================================= */
const stockForm = document.getElementById("stock-form");
const stockFormTitle = document.getElementById("stock-form-title");
const stockFormSubmit = document.getElementById("stock-form-submit");
const stockFormCancel = document.getElementById("stock-form-cancel");
const inventorySearch = document.getElementById("inventory-search");

stockForm.addEventListener("submit", e => {
  e.preventDefault();
  const editId = document.getElementById("edit-product-id").value;
  const name = document.getElementById("p-name").value.trim();
  const category = document.getElementById("p-category").value.trim();
  const price = parseFloat(document.getElementById("p-price").value);
  const qty = parseInt(document.getElementById("p-qty").value, 10);

  if (!name || isNaN(price) || isNaN(qty)) return;

  if (editId) {
    const product = products.find(p => p.id === editId);
    if (product) {
      product.name = name;
      product.category = category;
      product.price = price;
      product.qty = qty;
    }
  } else {
    products.push({ id: uid(), name, category, price, qty });
  }

  saveProducts();
  resetStockForm();
  renderInventoryTable();
  renderDashboard();
});

function resetStockForm() {
  stockForm.reset();
  document.getElementById("edit-product-id").value = "";
  stockFormTitle.textContent = "Add New Product";
  stockFormSubmit.textContent = "Add Product";
  stockFormCancel.style.display = "none";
}

stockFormCancel.addEventListener("click", resetStockForm);

function editProduct(id) {
  const product = products.find(p => p.id === id);
  if (!product) return;
  document.getElementById("edit-product-id").value = product.id;
  document.getElementById("p-name").value = product.name;
  document.getElementById("p-category").value = product.category || "";
  document.getElementById("p-price").value = product.price;
  document.getElementById("p-qty").value = product.qty;
  stockFormTitle.textContent = "Edit Product";
  stockFormSubmit.textContent = "Save Changes";
  stockFormCancel.style.display = "inline-block";
  window.scrollTo({ top: 0, behavior: "smooth" });
}

async function deleteProduct(id) {
  const product = products.find(p => p.id === id);
  if (!product) return;
  const ok = await askConfirm({
    title: "Remove product?",
    message: `"${product.name}" will be removed from inventory. This can't be undone.`
  });
  if (!ok) return;
  products = products.filter(p => p.id !== id);
  saveProducts();
  renderInventoryTable();
  renderDashboard();
  showToast(`Removed "${product.name}" from inventory.`, "warn");
}

async function restockProduct(id) {
  const product = products.find(p => p.id === id);
  if (!product) return;
  const amount = await askConfirm({
    title: "Add stock",
    message: `How many units of "${product.name}" are you adding?`,
    withInput: true,
    inputValue: "10"
  });
  if (amount === null) return;
  const n = parseInt(amount, 10);
  if (isNaN(n) || n <= 0) {
    showToast("Enter a valid quantity greater than 0.", "warn");
    return;
  }
  product.qty += n;
  saveProducts();
  renderInventoryTable();
  renderDashboard();
  showToast(`Added ${n} unit(s) to "${product.name}".`, "success");
}

inventorySearch.addEventListener("input", renderInventoryTable);

function renderInventoryTable() {
  const query = inventorySearch.value.trim().toLowerCase();
  const body = document.getElementById("inventory-body");
  body.innerHTML = "";

  const filtered = products.filter(p => p.name.toLowerCase().includes(query));

  if (filtered.length === 0) {
    body.innerHTML = `<tr><td colspan="7" class="empty-row">No products found.</td></tr>`;
    return;
  }

  filtered.forEach((p, idx) => {
    let statusHtml;
    if (p.qty <= 0) statusHtml = `<span class="status-pill status-out">Out of stock</span>`;
    else if (p.qty <= LOW_STOCK_LIMIT) statusHtml = `<span class="status-pill status-low">Low stock</span>`;
    else statusHtml = `<span class="status-pill status-ok">In stock</span>`;

    const row = document.createElement("tr");
    row.innerHTML = `
      <td>${idx + 1}</td>
      <td>${escapeHtml(p.name)}</td>
      <td>${escapeHtml(p.category || "—")}</td>
      <td>৳${p.price.toFixed(2)}</td>
      <td>${p.qty}</td>
      <td>${statusHtml}</td>
      <td>
        <div class="row-actions">
          <button class="icon-btn" data-act="restock">+ Stock</button>
          <button class="icon-btn" data-act="edit">Edit</button>
          <button class="icon-btn danger" data-act="delete">Delete</button>
        </div>
      </td>
    `;
    row.querySelector('[data-act="restock"]').addEventListener("click", () => restockProduct(p.id));
    row.querySelector('[data-act="edit"]').addEventListener("click", () => editProduct(p.id));
    row.querySelector('[data-act="delete"]').addEventListener("click", () => deleteProduct(p.id));
    body.appendChild(row);
  });
}

/* =========================================================
   SALES HISTORY
   ========================================================= */
document.getElementById("clear-history-btn").addEventListener("click", async () => {
  if (sales.length === 0) return;
  const ok = await askConfirm({
    title: "Clear sales history?",
    message: "This will permanently clear all recorded sales history. This can't be undone."
  });
  if (!ok) return;
  sales = [];
  saveSales();
  renderHistoryTable();
  renderDashboard();
  showToast("Sales history cleared.", "warn");
});

function renderHistoryTable() {
  const body = document.getElementById("history-body");
  body.innerHTML = "";
  const reversed = [...sales].reverse();

  if (reversed.length === 0) {
    body.innerHTML = `<tr><td colspan="6" class="empty-row">No transactions recorded yet.</td></tr>`;
    return;
  }

  reversed.forEach(s => {
    const dateStr = new Date(s.date).toLocaleString();
    const row = document.createElement("tr");
    row.innerHTML = `
      <td>#${s.billNo}</td>
      <td>${dateStr}</td>
      <td>${escapeHtml(s.customer)}</td>
      <td>${s.items.length} item(s)</td>
      <td>৳${s.total.toFixed(2)}</td>
      <td><button class="icon-btn" data-act="view">View Bill</button></td>
    `;
    row.querySelector('[data-act="view"]').addEventListener("click", () => showBillModal(s));
    body.appendChild(row);
  });
}

/* =========================================================
   RECEIPT MODAL
   ========================================================= */
const modalOverlay = document.getElementById("modal-overlay");
document.getElementById("modal-close").addEventListener("click", () => modalOverlay.classList.remove("show"));
modalOverlay.addEventListener("click", e => {
  if (e.target === modalOverlay) modalOverlay.classList.remove("show");
});

function showBillModal(sale) {
  const body = document.getElementById("modal-body");
  const dateStr = new Date(sale.date).toLocaleString();

  let rows = "";
  sale.items.forEach((it, idx) => {
    rows += `
      <tr>
        <td>${idx + 1}</td>
        <td>${escapeHtml(it.name)}</td>
        <td>${it.qty}</td>
        <td class="num">${it.price.toFixed(2)}</td>
        <td class="num">${it.subtotal.toFixed(2)}</td>
      </tr>`;
  });

  body.innerHTML = `
    <div class="receipt">
      <div class="receipt-top">
        <h3>SabjiWala</h3>
        <p>Grocery Shop — Cash Receipt</p>
        <p class="receipt-meta">Bill No. #${sale.billNo}</p>
        <p>${dateStr}</p>
        <p>Customer: ${escapeHtml(sale.customer)}</p>
      </div>
      <div class="receipt-dash"></div>
      <table class="receipt-table">
        <thead><tr><th>#</th><th>Item</th><th>Qty</th><th>Price</th><th>Amt</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
      <div class="receipt-dash"></div>
      <div class="receipt-totals">
        <div class="grand"><span>Total</span><span>৳${sale.total.toFixed(2)}</span></div>
      </div>
    </div>
  `;
  modalOverlay.classList.add("show");
}

/* ---------- Utility ---------- */
function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/* ---------- Init ---------- */
renderDashboard();
renderProductPickList();
renderCart();
renderInventoryTable();
renderHistoryTable();
