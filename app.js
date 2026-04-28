/* ═══════════════════════════════════════════════
   ORIGINAL APP CODE — UNCHANGED
═══════════════════════════════════════════════ */

let state = JSON.parse(localStorage.getItem("ultimate")) || {
  sections: [],
  currency: "₹"
};

let lastDeleted = null;
let chart;
const el = id => document.getElementById(id);

function save() { localStorage.setItem("ultimate", JSON.stringify(state)); }

function calc() {
  let totalCost = 0, totalSell = 0, count = 0;
  let labels = [], profits = [];

  state.sections.forEach(sec => {
    let cost = 0;
    sec.items.forEach(i => { cost += i.qty * i.price; count += i.qty; });
    let sell = sec.sell || 0;
    totalCost += cost; totalSell += sell;
    labels.push(sec.name);
    profits.push(cost ? (((sell - cost) / cost) * 100).toFixed(1) : 0);
  });

  const totalPercent = totalCost ? ((totalSell - totalCost) / totalCost) * 100 : 0;
  el("totalVal").textContent = state.currency + totalCost.toLocaleString();
  el("profitVal").textContent = totalPercent.toFixed(1) + "%";
  el("profitVal").className = totalPercent >= 0 ? "profit-positive" : "profit-negative";
  el("itemCount").textContent = count;
  renderChart(labels, profits);
}

function renderChart(labels, data) {
  const ctx = el("profitChart").getContext('2d');
  if (chart) chart.destroy();
  chart = new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets: [{ data, backgroundColor: '#3b82f6', borderRadius: 5 }]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: { y: { beginAtZero: true, grid: { color: '#222' } }, x: { grid: { display: false } } }
    }
  });
}

function render() {
  const container = el("sections");
  container.innerHTML = "";
  el("empty").style.display = state.sections.length ? "none" : "block";

  state.sections.forEach((sec, i) => {
    let secCost = 0;
    sec.items.forEach(it => secCost += it.qty * it.price);
    const profit = secCost ? ((sec.sell - secCost) / secCost * 100) : 0;

    const div = document.createElement("div");
    div.className = "section";
    div.innerHTML = `
      <div class="section-header">
        <h3>${sec.name}</h3>
        <button class="btn-text" onclick="removeSection(${i})">✕</button>
      </div>
      <p style="font-size:12px; color:var(--text-dim)">Target: ${state.currency}${sec.sell.toLocaleString()} | <span class="${profit >= 0 ? 'profit-positive' : 'profit-negative'}">${profit.toFixed(1)}%</span></p>
      <div class="items">
        ${sec.items.map((item, j) => `
          <div class="item">
            <span>${item.name} (x${item.qty})</span>
            <span>${state.currency}${(item.qty * item.price).toLocaleString()} <button class="delete-btn" onclick="removeItem(${i},${j})">🗑</button></span>
          </div>
        `).join("")}
      </div>
      <button class="btn-side" onclick="openItem(${i})" style="width:100%; margin-top:15px; text-align:center;">+ Add Item</button>
    `;
    container.appendChild(div);
  });
  calc(); save();
}

/* MODALS */
window.openSection = () => el("sectionModal").classList.add("active");
window.openItem = (i) => { el("currentSection").value = i; el("itemModal").classList.add("active"); };
window.closeModals = () => document.querySelectorAll(".modal").forEach(m => m.classList.remove("active"));

/* CRUD */
el("saveSection").onclick = () => {
  const name = el("sectionName").value;
  if(!name) return;
  state.sections.push({ name, sell: +el("sectionSell").value || 0, items: [] });
  closeModals(); render();
};

el("saveItem").onclick = () => {
  const i = el("currentSection").value;
  const name = el("itemName").value;
  if(!name) return;
  state.sections[i].items.push({ name, qty: +el("qty").value || 1, price: +el("price").value || 0 });
  closeModals(); render();
};

window.removeSection = (i) => { lastDeleted = { type: 'sec', data: state.sections[i], index: i }; state.sections.splice(i, 1); render(); };
window.removeItem = (si, ii) => { lastDeleted = { type: 'itm', si, ii, data: state.sections[si].items[ii] }; state.sections[si].items.splice(ii, 1); render(); };
window.undoDelete = () => { if (!lastDeleted) return; if (lastDeleted.type === 'sec') state.sections.splice(lastDeleted.index, 0, lastDeleted.data); else state.sections[lastDeleted.si].items.splice(lastDeleted.ii, 0, lastDeleted.data); lastDeleted = null; render(); };

/* BACKUP */
window.exportData = () => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify(state)], {type: "application/json"}));
  a.download = "mattrack_backup.json"; a.click();
};
window.importData = () => {
  const input = document.createElement('input'); input.type = 'file';
  input.onchange = e => {
    const reader = new FileReader();
    reader.onload = ev => { state = JSON.parse(ev.target.result); render(); };
    reader.readAsText(e.target.files[0]);
  };
  input.click();
};

/* SEARCH & QTY */
el("search").oninput = e => {
  const term = e.target.value.toLowerCase();
  document.querySelectorAll(".section").forEach(s => s.style.display = s.innerText.toLowerCase().includes(term) ? "block" : "none");
};
el("minus").onclick = () => el("qty").value = Math.max(1, el("qty").value - 1);
el("plus").onclick = () => el("qty").value++;
el("currency").onchange = e => { state.currency = e.target.value; render(); };

/* KEYBOARD */
window.addEventListener('keydown', e => {
  if (e.key === "Escape") closeModals();
  if (e.key === "Enter" && document.querySelector(".modal.active")) {
    const active = document.querySelector(".modal.active");
    active.querySelector("button[id^='save']").click();
  }
});

render();


/* ═══════════════════════════════════════════════
   NEW — MOBILE HAMBURGER & SIDEBAR DRAWER
═══════════════════════════════════════════════ */

(function initMobile() {
  const hamburger   = el("hamburger");
  const sidebar     = el("sidebar");
  const overlay     = el("sidebarOverlay");
  const searchMob   = el("search-mobile");
  const searchDesk  = el("search");

  function openSidebar() {
    sidebar.classList.add("open");
    overlay.classList.add("active");
    hamburger.classList.add("open");
    hamburger.setAttribute("aria-expanded", "true");
  }

  function closeSidebar() {
    sidebar.classList.remove("open");
    overlay.classList.remove("active");
    hamburger.classList.remove("open");
    hamburger.setAttribute("aria-expanded", "false");
  }

  hamburger.addEventListener("click", () => {
    sidebar.classList.contains("open") ? closeSidebar() : openSidebar();
  });

  overlay.addEventListener("click", closeSidebar);

  /* Close sidebar on any sidebar button click on mobile */
  sidebar.querySelectorAll(".btn-side").forEach(btn => {
    btn.addEventListener("click", () => {
      if (window.innerWidth <= 768) closeSidebar();
    });
  });

  /* Sync mobile search → desktop search (same filter logic) */
  searchMob.addEventListener("input", e => {
    const term = e.target.value.toLowerCase();
    searchDesk.value = e.target.value;
    document.querySelectorAll(".section").forEach(s => {
      s.style.display = s.innerText.toLowerCase().includes(term) ? "block" : "none";
    });
  });

  /* Restore saved currency in the select on load */
  const currencySelect = el("currency");
  if (state.currency) {
    Array.from(currencySelect.options).forEach(opt => {
      if (opt.value === state.currency) opt.selected = true;
    });
  }

  /* Close sidebar on Escape */
  window.addEventListener("keydown", e => {
    if (e.key === "Escape") closeSidebar();
  });
})();


/* ═══════════════════════════════════════════════
   NEW — INVENTORY, PURCHASE & PRICE ADJUSTMENT
   Core Features:
     • Inventory tab — shows all purchased records
     • Purchase modal — buy any qty from stock
     • Price/Qty edit modal — adjust anytime
     • XLSX round-trip export/import
     • Dynamic available qty tracking
═══════════════════════════════════════════════ */

(function initInventorySystem() {

  /* ─── 1. STATE MIGRATION ─────────────────────
     Ensure existing data has the new fields.      */
  if (!state.inventory) state.inventory = [];
  state.sections.forEach(sec => {
    sec.items.forEach(item => {
      if (item.purchased === undefined) item.purchased = 0;
    });
  });
  save();

  /* ─── 2. TAB SWITCHING ───────────────────────  */
  let _currentTab = 'stock';

  window.switchTab = function(tab) {
    _currentTab = tab;
    document.querySelectorAll('.tab-btn').forEach(b =>
      b.classList.toggle('active', b.dataset.tab === tab)
    );
    const isStock = tab === 'stock';
    el('stockPanel').style.display     = isStock ? '' : 'none';
    el('inventoryPanel').style.display = isStock ? 'none' : '';
    el('mainFab').style.display        = isStock ? '' : 'none';
    if (!isStock) renderInventory();
  };

  /* ─── 3. RENDER OVERRIDE ─────────────────────
     Replace original render() with version that
     shows available qty, price-edit & buy buttons.  */
  window.render = function() {
    const container = el("sections");
    container.innerHTML = "";

    if (_currentTab === 'stock') {
      el("empty").style.display = state.sections.length ? "none" : "block";
    } else {
      el("empty").style.display = "none";
    }

    state.sections.forEach((sec, i) => {
      let secCost = 0;
      sec.items.forEach(it => secCost += it.qty * it.price);
      const profit = secCost ? ((sec.sell - secCost) / secCost * 100) : 0;

      const div = document.createElement("div");
      div.className = "section";

      const itemsHTML = sec.items.map((item, j) => {
        const purchased = item.purchased || 0;
        const avail     = item.qty - purchased;
        const ratio     = item.qty > 0 ? avail / item.qty : 1;
        const badgeCls  = avail === 0 ? 'avail-zero' : ratio <= 0.25 ? 'avail-low' : 'avail-ok';
        const buyBtn    = avail > 0
          ? `<button class="btn-buy"      onclick="openPurchase(${i},${j})" title="Purchase">🛒 Buy</button>`
          : `<button class="btn-buy-done" disabled title="All stock purchased">✓ Done</button>`;

        return `
          <div class="item">
            <div class="item-row-top">
              <span class="item-name-text">${item.name}</span>
              <span class="item-unit-price">${state.currency}${item.price.toLocaleString()}/unit</span>
            </div>
            <div class="item-row-bottom">
              <span class="avail-badge ${badgeCls}">${avail}/${item.qty} avail</span>
              <span class="item-cost">${state.currency}${(item.qty * item.price).toLocaleString()}</span>
              <button class="btn-price-edit" onclick="openPriceEdit(${i},${j})" title="Edit price / qty">✏️ Edit</button>
              ${buyBtn}
              <button class="delete-btn" onclick="removeItem(${i},${j})" title="Delete item">🗑</button>
            </div>
          </div>`;
      }).join("");

      div.innerHTML = `
        <div class="section-header">
          <h3>${sec.name}</h3>
          <button class="btn-text" onclick="removeSection(${i})">✕</button>
        </div>
        <p style="font-size:12px; color:var(--text-dim)">
          Target: ${state.currency}${sec.sell.toLocaleString()} |
          <span class="${profit >= 0 ? 'profit-positive' : 'profit-negative'}">${profit.toFixed(1)}%</span>
        </p>
        <div class="items">${itemsHTML}</div>
        <button class="btn-side" onclick="openItem(${i})" style="width:100%; margin-top:15px; text-align:center;">+ Add Item</button>
      `;
      container.appendChild(div);
    });

    calc(); save();
  };

  /* Ensure newly added items always get purchased:0 */
  const _origSaveItem = el("saveItem").onclick;
  el("saveItem").onclick = () => {
    const i    = el("currentSection").value;
    const name = el("itemName").value;
    if (!name) return;
    state.sections[i].items.push({
      name,
      qty:       +el("qty").value || 1,
      price:     +el("price").value || 0,
      purchased: 0
    });
    closeModals(); render();
  };

  /* ─── 4. PURCHASE MODAL ──────────────────────  */
  let _pSI = null, _pII = null;

  window.openPurchase = function(si, ii) {
    _pSI = si; _pII = ii;
    const item  = state.sections[si].items[ii];
    const avail = item.qty - (item.purchased || 0);
    el('purchaseItemName').textContent    = item.name;
    el('purchaseAvail').textContent       = avail;
    el('purchaseQtyInput').value          = 1;
    el('purchaseQtyInput').max            = avail;
    el('purchaseUnitPrice').textContent   = state.currency + item.price.toLocaleString();
    _updatePurchaseTotal();
    el('purchaseModal').classList.add('active');
    setTimeout(() => el('purchaseQtyInput').focus(), 80);
  };

  function _updatePurchaseTotal() {
    if (_pSI === null) return;
    const item = state.sections[_pSI].items[_pII];
    const qty  = Math.max(1, parseInt(el('purchaseQtyInput').value) || 1);
    el('purchaseTotal').textContent = state.currency + (qty * item.price).toLocaleString();
  }

  el('purchaseQtyInput').addEventListener('input', _updatePurchaseTotal);

  el('purchaseMinus').onclick = () => {
    el('purchaseQtyInput').value = Math.max(1, (parseInt(el('purchaseQtyInput').value) || 1) - 1);
    _updatePurchaseTotal();
  };
  el('purchasePlus').onclick = () => {
    const item  = state.sections[_pSI].items[_pII];
    const avail = item.qty - (item.purchased || 0);
    el('purchaseQtyInput').value = Math.min(avail, (parseInt(el('purchaseQtyInput').value) || 1) + 1);
    _updatePurchaseTotal();
  };

  window.confirmPurchase = function() {
    if (_pSI === null) return;
    const sec   = state.sections[_pSI];
    const item  = sec.items[_pII];
    const avail = item.qty - (item.purchased || 0);
    const qty   = Math.min(Math.max(1, parseInt(el('purchaseQtyInput').value) || 1), avail);
    if (qty <= 0) { showToast("⚠️ No available stock to purchase."); return; }

    item.purchased = (item.purchased || 0) + qty;

    state.inventory.push({
      id:          Date.now() + Math.random(),
      sectionName: sec.name,
      itemName:    item.name,
      qty,
      unitPrice:   item.price,
      totalCost:   qty * item.price,
      purchasedAt: new Date().toISOString()
    });

    closeModals();
    render();
    if (_currentTab === 'inventory') renderInventory();
    showToast(`✅ Purchased ${qty}× ${item.name} → Inventory`);
    _pSI = null; _pII = null;
  };

  /* ─── 5. PRICE / QTY EDIT MODAL ─────────────  */
  let _eSI = null, _eII = null;

  window.openPriceEdit = function(si, ii) {
    _eSI = si; _eII = ii;
    const item = state.sections[si].items[ii];
    const minQty = item.purchased || 0;
    el('editItemName').textContent = item.name;
    el('editPriceInput').value     = item.price;
    el('editQtyInput').value       = item.qty;
    el('editQtyInput').min         = minQty;
    el('editQtyHint').textContent  = minQty > 0 ? `(min ${minQty} — already purchased)` : '';
    el('priceEditModal').classList.add('active');
    setTimeout(() => el('editPriceInput').focus(), 80);
  };

  window.confirmPriceEdit = function() {
    if (_eSI === null) return;
    const item     = state.sections[_eSI].items[_eII];
    const newPrice = parseFloat(el('editPriceInput').value);
    const newQty   = parseInt(el('editQtyInput').value);
    const minQty   = item.purchased || 0;

    if (!isNaN(newPrice) && newPrice >= 0)               item.price = newPrice;
    if (!isNaN(newQty)   && newQty >= minQty && newQty >= 1) item.qty = newQty;

    closeModals();
    render();
    showToast(`✅ ${item.name} updated — ${state.currency}${item.price.toLocaleString()}/unit, qty ${item.qty}`);
    _eSI = null; _eII = null;
  };

  /* ─── 6. INVENTORY RENDER ───────────────────  */
  window.renderInventory = function() {
    const inv = state.inventory;

    /* Stats */
    const totalQty   = inv.reduce((s, r) => s + r.qty, 0);
    const totalValue = inv.reduce((s, r) => s + r.totalCost, 0);
    el('invTotalQty').textContent    = totalQty.toLocaleString();
    el('invTotalValue').textContent  = state.currency + totalValue.toLocaleString();
    el('invRecordCount').textContent = inv.length;

    const list = el('inventoryList');
    if (!inv.length) {
      list.innerHTML = `<div class="empty-state" style="margin-top:60px">
        <div style="font-size:2.5rem; margin-bottom:14px">🏪</div>
        <p>No purchases yet.</p>
        <p style="margin-top:6px; font-size:13px">Switch to <strong>Stock</strong> tab and use the <strong>🛒 Buy</strong> button on any item.</p>
      </div>`;
      return;
    }

    /* Group by section */
    const groups = {};
    inv.forEach(r => {
      if (!groups[r.sectionName]) groups[r.sectionName] = [];
      groups[r.sectionName].push(r);
    });

    list.innerHTML = Object.entries(groups).map(([secName, records]) => {
      const secTotal = records.reduce((s, r) => s + r.totalCost, 0);
      const rows = records.map(r => {
        const dateStr = new Date(r.purchasedAt).toLocaleDateString(undefined, { month:'short', day:'numeric', year:'numeric' });
        return `
          <div class="item inv-item">
            <div class="item-row-top">
              <span class="item-name-text">${r.itemName}</span>
              <span class="inv-date">${dateStr}</span>
            </div>
            <div class="item-row-bottom">
              <span class="avail-badge avail-ok">×${r.qty}</span>
              <span class="item-cost">${state.currency}${r.unitPrice.toLocaleString()}/unit</span>
              <span class="item-cost profit-positive" style="font-weight:600">${state.currency}${r.totalCost.toLocaleString()}</span>
              <button class="delete-btn" onclick="removeInventoryRecord(${r.id})" title="Remove this purchase record">🗑</button>
            </div>
          </div>`;
      }).join('');

      return `
        <div class="section" style="margin-bottom:16px">
          <div class="section-header">
            <h3>📂 ${secName}</h3>
            <span class="inv-section-total">${state.currency}${secTotal.toLocaleString()}</span>
          </div>
          ${rows}
        </div>`;
    }).join('');
  };

  window.removeInventoryRecord = function(id) {
    const idx = state.inventory.findIndex(r => r.id === id);
    if (idx === -1) return;
    const record = state.inventory[idx];

    /* Restore available qty on the source item */
    const sec = state.sections.find(s => s.name === record.sectionName);
    if (sec) {
      const item = sec.items.find(it => it.name === record.itemName);
      if (item) item.purchased = Math.max(0, (item.purchased || 0) - record.qty);
    }

    state.inventory.splice(idx, 1);
    save();
    renderInventory();
    render();
    showToast('🗑 Purchase record removed.');
  };

  /* ─── 7. TOAST HELPER ───────────────────────  */
  window.showToast = function(msg, isError) {
    let toast = el('matToast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'matToast';
      document.body.appendChild(toast);
    }
    toast.textContent = msg;
    toast.style.background = isError ? '#ef4444' : '#10b981';
    toast.classList.add('show');
    clearTimeout(toast._tid);
    toast._tid = setTimeout(() => toast.classList.remove('show'), 2800);
  };

  /* ─── 8. XLSX EXPORT ─────────────────────────
     Exports two sheets:
       "Stock"     — all sections/items with available qty
       "Inventory" — all purchase records
     This format is fully importable back into MatTrack.   */
  window.exportXLSX = function() {
    if (typeof XLSX === 'undefined') {
      showToast('⚠️ XLSX library not loaded.', true); return;
    }
    const wb = XLSX.utils.book_new();

    /* ── Stock sheet ── */
    const stockRows = [
      ['Section', 'Item', 'Total Qty', 'Purchased', 'Available', 'Unit Price', 'Total Value', 'Target Sell']
    ];
    state.sections.forEach((sec, si) => {
      sec.items.forEach((item, ii) => {
        const avail = item.qty - (item.purchased || 0);
        stockRows.push([
          ii === 0 ? sec.name : '',
          item.name,
          item.qty,
          item.purchased || 0,
          avail,
          item.price,
          item.qty * item.price,
          ii === 0 ? sec.sell : ''
        ]);
      });
      if (!sec.items.length) {
        stockRows.push([sec.name, '', 0, 0, 0, 0, 0, sec.sell]);
      }
    });
    const ws1 = XLSX.utils.aoa_to_sheet(stockRows);
    /* Style the header row bold (basic column widths) */
    ws1['!cols'] = [20,22,10,11,11,12,13,13].map(w => ({ wch: w }));
    XLSX.utils.book_append_sheet(wb, ws1, 'Stock');

    /* ── Inventory sheet ── */
    const invRows = [
      ['Item', 'Section', 'Qty Purchased', 'Unit Price', 'Total Cost', 'Purchased At']
    ];
    state.inventory.forEach(r => {
      invRows.push([
        r.itemName,
        r.sectionName,
        r.qty,
        r.unitPrice,
        r.totalCost,
        new Date(r.purchasedAt).toLocaleString()
      ]);
    });
    const ws2 = XLSX.utils.aoa_to_sheet(invRows);
    ws2['!cols'] = [22,20,14,12,12,20].map(w => ({ wch: w }));
    XLSX.utils.book_append_sheet(wb, ws2, 'Inventory');

    XLSX.writeFile(wb, 'mattrack_export.xlsx');
    showToast('📊 Excel file downloaded!');
  };

  /* ─── 9. FULL IMPORT OVERRIDE ────────────────
     Replaces importData() to handle:
       • .json  — original JSON backup (now with inventory)
       • .xlsx  — MatTrack full format  (Stock + Inventory sheets)
       • .xlsx  — Simple format         (each sheet = one section)  */
  window.importData = function() {
    const input    = document.createElement('input');
    input.type     = 'file';
    input.accept   = '.json,.xlsx,.xls';
    input.onchange = e => {
      const file = e.target.files[0];
      if (!file) return;
      const ext = file.name.split('.').pop().toLowerCase();
      (ext === 'xlsx' || ext === 'xls') ? _importExcel(file) : _importJSON(file);
    };
    input.click();
  };

  function _importJSON(file) {
    const reader = new FileReader();
    reader.onload = ev => {
      try {
        const imported = JSON.parse(ev.target.result);
        state = imported;
        if (!state.inventory) state.inventory = [];
        state.sections.forEach(sec =>
          sec.items.forEach(item => { if (item.purchased === undefined) item.purchased = 0; })
        );
        render();
        showToast('📤 JSON backup imported!');
      } catch(err) {
        showToast('⚠️ Failed to parse JSON: ' + err.message, true);
      }
    };
    reader.readAsText(file);
  }

  function _importExcel(file) {
    const reader = new FileReader();
    reader.onload = ev => {
      try {
        const wb = XLSX.read(new Uint8Array(ev.target.result), { type: 'array' });

        /* ── MatTrack full-format (Stock + Inventory sheets) ── */
        if (wb.SheetNames.includes('Stock') && wb.SheetNames.includes('Inventory')) {
          const stockData = XLSX.utils.sheet_to_json(wb.Sheets['Stock'],     { header:1, defval:'' }).slice(1);
          const invData   = XLSX.utils.sheet_to_json(wb.Sheets['Inventory'], { header:1, defval:'' }).slice(1);

          /* Rebuild sections from Stock sheet */
          const secMap = new Map();
          let lastSecName = null;
          stockData.forEach(r => {
            const secName = String(r[0] || '').trim();
            if (secName) {
              lastSecName = secName;
              if (!secMap.has(secName)) {
                secMap.set(secName, {
                  name:  secName,
                  sell:  parseFloat(r[7]) || 0,
                  items: []
                });
              }
            }
            const itemName = String(r[1] || '').trim();
            if (itemName && lastSecName) {
              secMap.get(lastSecName).items.push({
                name:      itemName,
                qty:       parseInt(r[2]) || 1,
                purchased: parseInt(r[3]) || 0,
                price:     parseFloat(r[5]) || 0
              });
            }
          });

          /* Rebuild inventory */
          const inventory = invData
            .filter(r => String(r[0]).trim())
            .map((r, idx) => ({
              id:          Date.now() + idx,
              itemName:    String(r[0]),
              sectionName: String(r[1]),
              qty:         parseInt(r[2])   || 0,
              unitPrice:   parseFloat(r[3]) || 0,
              totalCost:   parseFloat(r[4]) || 0,
              purchasedAt: r[5] ? new Date(r[5]).toISOString() : new Date().toISOString()
            }));

          state.sections = Array.from(secMap.values());
          state.inventory = inventory;
          render();
          showToast(`📊 Imported ${state.sections.length} sections, ${inventory.length} records`);

        } else {
          /* ── Simple format: each sheet = one section ── */
          const importedSections = [];
          wb.SheetNames.forEach(sheetName => {
            const ws      = wb.Sheets[sheetName];
            const rows    = XLSX.utils.sheet_to_json(ws, { header:1, defval:'' });
            const dataRows = rows.slice(1).filter(r => r[0] !== '');
            if (!dataRows.length) return;
            const sellTarget = parseFloat(dataRows[0][3]) || 0;
            const items = dataRows.map(r => ({
              name:      String(r[0] || 'Unnamed'),
              qty:       Math.max(1, parseInt(r[1]) || 1),
              price:     parseFloat(r[2]) || 0,
              purchased: 0
            }));
            importedSections.push({ name: sheetName, sell: sellTarget, items });
          });

          if (!importedSections.length) {
            showToast('⚠️ No data found in Excel file.', true); return;
          }

          state.sections = importedSections;
          state.inventory = [];
          render();
          showToast(`📊 Imported ${importedSections.length} sections from Excel`);
        }
      } catch(err) {
        showToast('⚠️ Failed to parse Excel: ' + err.message, true);
      }
    };
    reader.readAsArrayBuffer(file);
  }

  /* ─── 10. INITIAL RENDER ────────────────────  */
  render();

})();
