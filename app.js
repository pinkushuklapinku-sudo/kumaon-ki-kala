(function () {
  const products = window.KUMAON_PRODUCTS || [];
  const STORAGE_KEY = "kumaon_ki_kala_cart_v1";

  let activeCategory = "all";
  let searchQuery = "";
  let cart = loadCart();

  const productGrid = document.getElementById("productGrid");
  const cartCountEl = document.getElementById("cartCount");
  const cartItemsEl = document.getElementById("cartItems");
  const cartTotalEl = document.getElementById("cartTotal");
  const dmPreviewEl = document.getElementById("dmPreview");
  const cartDrawer = document.getElementById("cartDrawer");
  const drawerBackdrop = document.getElementById("drawerBackdrop");
  const toastEl = document.getElementById("toast");

  function loadCart() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  function saveCart() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage errors in restricted contexts
    }
  }

  function showToast(message) {
    toastEl.textContent = message;
    toastEl.classList.add("show");
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => {
      toastEl.classList.remove("show");
    }, 2400);
  }

  function formatINR(amount) {
    return "₹" + Number(amount).toLocaleString("en-IN");
  }

  function renderProducts() {
    const query = searchQuery.trim().toLowerCase();
    const filtered = products.filter((item) => {
      const matchesCat = activeCategory === "all" || item.category === activeCategory;
      const matchesQuery =
        !query ||
        item.name.toLowerCase().includes(query) ||
        item.description.toLowerCase().includes(query) ||
        item.categoryLabel.toLowerCase().includes(query);
      return matchesCat && matchesQuery;
    });

    if (filtered.length === 0) {
      productGrid.innerHTML = `
        <div style="grid-column: 1 / -1; text-align: center; padding: 2.5rem; background: #fff; border-radius: 16px; border: 1px solid var(--border);">
          <p style="margin: 0 0 0.75rem; font-weight: 600;">No matching handcrafted pieces found.</p>
          <button class="btn btn-secondary btn-sm" type="button" id="resetFilterBtn">Show All Pieces</button>
        </div>
      `;
      const resetBtn = document.getElementById("resetFilterBtn");
      if (resetBtn) {
        resetBtn.addEventListener("click", () => {
          activeCategory = "all";
          searchQuery = "";
          document.getElementById("searchInput").value = "";
          syncFilterTabs();
          renderProducts();
        });
      }
      return;
    }

    productGrid.innerHTML = filtered
      .map(
        (item) => `
        <article class="product-card">
          <div class="product-media">
            <img src="${item.image}" alt="${item.name}" loading="lazy" />
            <span class="product-badge">${item.badge}</span>
          </div>
          <div class="product-body">
            <span class="product-cat">${item.categoryLabel}</span>
            <h3 class="product-title">${item.name}</h3>
            <p class="product-desc">${item.description}</p>
            <div class="product-meta">
              <div class="price-block">
                <strong>${formatINR(item.price)}</strong>
                <span>${item.priceNote}</span>
              </div>
              <button class="btn btn-primary btn-sm" type="button" data-add-id="${item.id}">
                Add to Bag
              </button>
            </div>
          </div>
        </article>
      `
      )
      .join("");
  }

  function addToCart(productId, customEntry) {
    if (customEntry) {
      cart.push(customEntry);
      saveCart();
      renderCart();
      showToast("Custom request added to Order Bag");
      return;
    }

    const product = products.find((p) => p.id === productId);
    if (!product) return;

    const existing = cart.find((c) => c.id === product.id && !c.isCustom);
    if (existing) {
      existing.qty += 1;
    } else {
      cart.push({
        id: product.id,
        name: product.name,
        price: product.price,
        image: product.image,
        note: product.defaultNote,
        qty: 1,
        isCustom: false,
      });
    }
    saveCart();
    renderCart();
    showToast(`${product.name} added to bag`);
  }

  function updateQty(index, delta) {
    if (!cart[index]) return;
    cart[index].qty += delta;
    if (cart[index].qty <= 0) {
      cart.splice(index, 1);
    }
    saveCart();
    renderCart();
  }

  function buildOrderBrief() {
    if (cart.length === 0) {
      return "Add items to generate your Instagram DM order brief.";
    }
    const lines = [
      "Namaste Kumaon Ki Kala! I would like to order:",
      "",
      ...cart.map((item, idx) => {
        const pricePart = item.price ? ` (~${formatINR(item.price * item.qty)})` : " (Custom Quote)";
        return `${idx + 1}. ${item.name} x${item.qty}${pricePart}\n   Note: ${item.note}`;
      }),
      "",
      `Estimated Total: ${cartTotalEl.textContent}`,
      "Please confirm availability, final price, and shipping details!",
    ];
    return lines.join("\n");
  }

  function renderCart() {
    const totalCount = cart.reduce((sum, item) => sum + item.qty, 0);
    const totalPrice = cart.reduce((sum, item) => sum + (item.price || 0) * item.qty, 0);

    cartCountEl.textContent = String(totalCount);
    cartTotalEl.textContent = formatINR(totalPrice);

    if (cart.length === 0) {
      cartItemsEl.innerHTML = `
        <p style="color: var(--ink-muted); text-align: center; margin: 2rem 0;">
          Your Order Bag is empty. Add any Aipan, Lippan, or Macramé piece to get started!
        </p>
      `;
    } else {
      cartItemsEl.innerHTML = cart
        .map(
          (item, index) => `
          <div class="cart-item">
            <img src="${item.image}" alt="${item.name}" />
            <div>
              <div class="cart-item-title">${item.name}</div>
              <p class="cart-item-note">${item.note}</p>
              <div class="qty-row">
                <strong>${item.price ? formatINR(item.price * item.qty) : "Custom Quote"}</strong>
                <div class="qty-controls">
                  <button type="button" data-qty-idx="${index}" data-delta="-1" aria-label="Decrease quantity">-</button>
                  <span>${item.qty}</span>
                  <button type="button" data-qty-idx="${index}" data-delta="1" aria-label="Increase quantity">+</button>
                </div>
              </div>
            </div>
          </div>
        `
        )
        .join("");
    }

    dmPreviewEl.textContent = buildOrderBrief();
  }

  function openCart() {
    cartDrawer.classList.add("open");
    drawerBackdrop.classList.add("open");
  }

  function closeCart() {
    cartDrawer.classList.remove("open");
    drawerBackdrop.classList.remove("open");
  }

  function syncFilterTabs() {
    document.querySelectorAll(".filter-tab").forEach((tab) => {
      tab.classList.toggle("active", tab.dataset.category === activeCategory);
    });
  }

  async function copyText(text, successMsg) {
    try {
      await navigator.clipboard.writeText(text);
      showToast(successMsg);
    } catch {
      showToast("Select and copy the brief from the box");
    }
  }

  // Event listeners
  document.querySelectorAll(".filter-tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      activeCategory = tab.dataset.category;
      syncFilterTabs();
      renderProducts();
    });
  });

  document.querySelectorAll("[data-filter-jump]").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeCategory = btn.dataset.filterJump;
      syncFilterTabs();
      renderProducts();
      document.getElementById("shop").scrollIntoView({ behavior: "smooth" });
    });
  });

  document.getElementById("searchInput").addEventListener("input", (e) => {
    searchQuery = e.target.value;
    renderProducts();
  });

  productGrid.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-add-id]");
    if (btn) {
      addToCart(btn.dataset.addId);
    }
  });

  cartItemsEl.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-qty-idx]");
    if (btn) {
      updateQty(Number(btn.dataset.qtyIdx), Number(btn.dataset.delta));
    }
  });

  document.getElementById("openCartBtn").addEventListener("click", openCart);
  document.getElementById("closeCartBtn").addEventListener("click", closeCart);
  drawerBackdrop.addEventListener("click", closeCart);

  document.getElementById("copyOrderBtn").addEventListener("click", () => {
    if (cart.length === 0) {
      showToast("Add items to your Order Bag first");
      return;
    }
    copyText(buildOrderBrief(), "Order brief copied! Paste in Instagram DM");
  });

  const customOrderForm = document.getElementById("customOrderForm");
  function getCustomBriefText() {
    const name = document.getElementById("custName").value.trim() || "Customer";
    const art = document.getElementById("custArt").value;
    const item = document.getElementById("custItem").value;
    const colors = document.getElementById("custColors").value.trim() || "Artist's choice";
    const details = document.getElementById("custDetails").value.trim() || "Standard customization";
    return `Namaste Kumaon Ki Kala! Custom Order Request from ${name}:\n• Art: ${art}\n• Item: ${item}\n• Colors: ${colors}\n• Details: ${details}`;
  }

  customOrderForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const item = document.getElementById("custItem").value;
    const art = document.getElementById("custArt").value;
    const colors = document.getElementById("custColors").value.trim() || "Custom palette";
    const details = document.getElementById("custDetails").value.trim();

    addToCart(null, {
      id: "custom-" + Date.now(),
      name: `Custom ${item} (${art})`,
      price: 0,
      image: art.includes("Lippan")
        ? "images/lippan-art.jpg"
        : art.includes("Macramé")
        ? "images/macrame-mirror.jpg"
        : "images/hero-aipan.jpg",
      note: `${colors} — ${details}`,
      qty: 1,
      isCustom: true,
    });
    customOrderForm.reset();
    openCart();
  });

  document.getElementById("copyCustomBtn").addEventListener("click", () => {
    copyText(getCustomBriefText(), "Custom DM brief copied!");
  });

  renderProducts();
  renderCart();
})();
