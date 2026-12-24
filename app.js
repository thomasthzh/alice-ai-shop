(function () {
  "use strict";

  const DATA = window.ALICE_SHOP_DATA;
  if (!DATA) return;

  const state = {
    category: "ALL",
    mode: "ALL",
    priceRange: "ALL",
    query: "",
    onlyFeatured: false,
    sort: "default",
    view: "grid",
    drawerItemKey: null,
    drawerQty: 1,
    cmdIndex: 0
  };

  // DOM References
  const metricSkuCount = document.getElementById("metricSkuCount");
  const facetCats = document.getElementById("facetCats");
  const searchInput = document.getElementById("searchInput");
  const onlyFeaturedEl = document.getElementById("onlyFeatured");
  const sortSelect = document.getElementById("sortSelect");
  const viewGridBtn = document.getElementById("viewGridBtn");
  const viewListBtn = document.getElementById("viewListBtn");
  const gridContainer = document.getElementById("gridContainer");
  const listContainer = document.getElementById("listContainer");
  const emptyState = document.getElementById("emptyState");
  const resultSummary = document.getElementById("resultSummary");
  const resetFiltersBtn = document.getElementById("resetFiltersBtn");
  const emptyResetBtn = document.getElementById("emptyResetBtn");
  const themeToggle = document.getElementById("themeToggle");
  const themeIcon = document.getElementById("themeIcon");
  const drawerBackdrop = document.getElementById("drawerBackdrop");
  const checkoutDrawer = document.getElementById("checkoutDrawer");
  const drawerContent = document.getElementById("drawerContent");
  const openCmdBtn = document.getElementById("openCmdBtn");
  const cmdBackdrop = document.getElementById("cmdBackdrop");
  const cmdInput = document.getElementById("cmdInput");
  const cmdResults = document.getElementById("cmdResults");
  const toastRegion = document.getElementById("toastRegion");

  metricSkuCount.textContent = String(DATA.items.length);

  function showToast(msg) {
    const el = document.createElement("div");
    el.className = "toast";
    el.textContent = msg;
    toastRegion.appendChild(el);
    setTimeout(() => el.remove(), 2500);
  }

  function copyWechat() {
    const wx = DATA.shop.wechat;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(wx).then(() => showToast("已复制爱丽丝客服微信：" + wx));
    } else {
      showToast("客服微信号：" + wx);
    }
  }

  document.getElementById("copyWechatNav").addEventListener("click", copyWechat);
  document.getElementById("copyWechatFooter").addEventListener("click", copyWechat);

  // Zero-flicker Dark/Light Theme Switch
  function applyTheme(next) {
    document.documentElement.classList.add("is-theme-switching");
    document.documentElement.setAttribute("data-theme", next);
    themeIcon.textContent = next === "dark" ? "☀" : "☾";
    try { localStorage.setItem("alice_modern_theme", next); } catch (_) {}
    requestAnimationFrame(() => requestAnimationFrame(() => {
      document.documentElement.classList.remove("is-theme-switching");
    }));
  }

  try {
    const saved = localStorage.getItem("alice_modern_theme");
    if (saved === "light" || saved === "dark") applyTheme(saved);
  } catch (_) {}

  themeToggle.addEventListener("click", () => {
    const cur = document.documentElement.getAttribute("data-theme") || "dark";
    applyTheme(cur === "dark" ? "light" : "dark");
  });

  // Facet Accordion Toggles
  document.querySelectorAll(".facet-toggle").forEach((btn) => {
    btn.addEventListener("click", () => {
      const expanded = btn.getAttribute("aria-expanded") === "true";
      btn.setAttribute("aria-expanded", String(!expanded));
      const body = btn.nextElementSibling;
      if (body) body.hidden = expanded;
    });
  });

  function escapeHtml(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  const COVER_MAP = {
    "🔥 OpenAI / Codex 官方直充": "./covers/cover_01.png",
    "🤖 OpenAI / Codex 质保成品号": "./covers/cover_02.png",
    "🎭 克劳德 官方代充与Max专区": "./covers/cover_03.png",
    "✨ 克劳德 质保成品号": "./covers/cover_04.png",
    "💎 哈基米 官方代充专区": "./covers/cover_05.png",
    "🚀 xAI / 格洛克官方代充": "./covers/cover_06.png",
    "⚡ Kiro / 视频生成 / 中转额度": "./covers/cover_07.png",
    "🎬 影音社媒 / 创作与效率工具": "./covers/cover_08.png",
    "💳 海外虚拟卡 / 云服 / 纯净IP": "./covers/cover_09.png",
    "📱 海外实卡手机验证": "./covers/cover_10.png",
    "📖 免费干货教程【勿拍直接看】": "./covers/cover_11.png"
  };

  function getCover(catName) {
    return COVER_MAP[catName] || "./covers/cover_01.png";
  }

  function extractIcon(catName) {
    const first = Array.from(catName)[0];
    return first || "✦";
  }

  function stripIcon(catName) {
    return catName.replace(/^[^\u4e00-\u9fa5A-Za-z0-9]+/, "").trim();
  }

  function getStockCap(item) {
    const raw = String(item.stock || "").trim();
    const m = raw.match(/^(\d+)/);
    if (m) {
      const n = parseInt(m[1], 10);
      return Number.isFinite(n) && n > 0 ? Math.min(999, n) : 1;
    }
    return 999;
  }

  function calcBill(unitPrice, qty, isGuide) {
    if (isGuide) return { subtotal: 0, couponOff: 0, fee: 0, total: 0 };
    const unitCents = Math.round(Number(unitPrice) * 100);
    const subtotalCents = unitCents * qty;
    let offCents = 0;
    for (const c of DATA.shop.coupons) {
      const minCents = Math.round(Number(c.min) * 100);
      const cOffCents = Math.round(Number(c.off) * 100);
      if (subtotalCents >= minCents && cOffCents > offCents) offCents = cOffCents;
    }
    const afterCents = Math.max(0, subtotalCents - offCents);
    const rateBps = Math.round(Number(DATA.shop.platformFeeRate) * 10000);
    const feeCents = Math.round((afterCents * rateBps) / 10000);
    const totalCents = afterCents + feeCents;
    return {
      subtotal: subtotalCents / 100,
      couponOff: offCents / 100,
      fee: feeCents / 100,
      total: totalCents / 100
    };
  }

  function renderCategoryFacet() {
    const counts = { ALL: DATA.items.length };
    for (const it of DATA.items) counts[it.category] = (counts[it.category] || 0) + 1;

    const list = [{ id: "ALL", label: "✦ 全部严选商品", cnt: counts.ALL }].concat(
      DATA.categories.map((c) => ({ id: c, label: c, cnt: counts[c] || 0 }))
    );

    facetCats.innerHTML = list
      .map(
        (c) => `
        <button type="button" class="cat-item ${state.category === c.id ? "is-active" : ""}" data-cat="${escapeHtml(c.id)}">
          <span class="cat-item__label">${escapeHtml(c.label)}</span>
          <span class="cat-item__cnt">${c.cnt}</span>
        </button>`
      )
      .join("");

    facetCats.querySelectorAll(".cat-item").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.category = btn.getAttribute("data-cat");
        renderCatalog();
      });
    });
  }

  function matchPriceRange(price, range) {
    if (range === "ALL") return true;
    if (range === "0-50") return price < 50;
    if (range === "50-300") return price >= 50 && price < 300;
    if (range === "300-1000") return price >= 300 && price < 1000;
    if (range === "1000+") return price >= 1000;
    return true;
  }

  function isDirectRecharge(item) {
    const cat = String(item.category || "");
    const title = String(item.title || "");
    if (item.mode === "免费干货" || item.mode === "人工协助") return false;
    if (/质保成品号|成品号|手机验证/.test(cat)) return false;
    if (/成品号|成品|拼享|拼车|共享|家庭组|独享号|母号|资格号|白号|普号|接验|手机验证|邮箱|虚拟卡|visa|服务器|azure|纯净环境ip/i.test(title)) {
      return false;
    }
    return /直充|直冲|官方充值|官方正价|代充|卡充|卡冲|自助充值|额度|续费码|激活码|官充|官冲|月充|年卡|cdk/i.test(title + " " + cat);
  }

  function itemTierRank(item) {
    if (item.mode === "免费干货") return 4;
    if (isDirectRecharge(item)) return 1;
    if (item.mode === "人工协助") return 3;
    return 2;
  }

  function matchesQuery(it, rawQ) {
    const q = rawQ.trim().toLowerCase();
    if (!q) return true;
    const key = String(it.key || "").toLowerCase();
    if (q.startsWith("#")) return key.includes(q.slice(1));
    const hay = (String(it.title || "") + " " + String(it.category || "")).toLowerCase();
    if (hay.includes(q)) return true;
    return q.length >= 4 && key.includes(q);
  }

  function getFiltered() {
    const q = state.query.trim().toLowerCase();
    let arr = DATA.items.filter((it) => {
      if (state.category !== "ALL" && it.category !== state.category) return false;
      if (state.mode !== "ALL" && it.mode !== state.mode) return false;
      if (!matchPriceRange(it.price, state.priceRange)) return false;
      if (state.onlyFeatured && !it.featured) return false;
      if (q && !matchesQuery(it, q)) return false;
      return true;
    });
    if (state.sort === "price-asc") {
      arr = arr.slice().sort((a, b) => a.price - b.price);
    } else if (state.sort === "price-desc") {
      arr = arr.slice().sort((a, b) => b.price - a.price);
    } else {
      // Default: Direct Recharge first -> lower price first (within same category or global)
      arr = arr.slice().sort((a, b) => {
        const ra = itemTierRank(a);
        const rb = itemTierRank(b);
        if (ra !== rb) return ra - rb;
        return a.price - b.price;
      });
    }
    return arr;
  }

  function renderCatalog() {
    renderCategoryFacet();
    const list = getFiltered();
    const hasFilter =
      state.category !== "ALL" ||
      state.mode !== "ALL" ||
      state.priceRange !== "ALL" ||
      state.onlyFeatured ||
      state.query.trim() !== "" ||
      state.sort !== "default";
    resetFiltersBtn.hidden = !hasFilter;
    resultSummary.textContent = `显示 ${list.length} / ${DATA.items.length} 款在售现货`;

    emptyState.hidden = list.length > 0;
    gridContainer.hidden = list.length === 0 || state.view !== "grid";
    listContainer.hidden = list.length === 0 || state.view !== "list";

    if (list.length === 0) return;

    if (state.view === "grid") {
      gridContainer.innerHTML = list
        .map((it) => {
          const isGuide = it.mode === "免费干货";
          const isManual = it.mode === "人工协助";
          const coverSrc = getCover(it.category);
          return `
            <article class="sku-card" data-key="${escapeHtml(it.key)}">
              <div class="sku-card__cover-wrap">
                <img src="${escapeHtml(coverSrc)}" alt="${escapeHtml(it.title)}" class="sku-card__cover" loading="lazy" />
                <div class="sku-card__cover-badges">
                  ${it.featured ? `<span class="pill-tag pill-tag--hot">主推</span>` : ""}
                  <span class="pill-tag ${isManual ? "pill-tag--manual" : "pill-tag--auto"}">${escapeHtml(it.mode)}</span>
                </div>
              </div>
              <div class="sku-card__body">
                <div>
                  <h3 class="sku-card__title" style="margin-top:0;">${escapeHtml(it.title)}</h3>
                  <p class="sku-card__sub">
                    <span>${escapeHtml(stripIcon(it.category))}</span>
                    <span>·</span>
                    <span class="mono">库存 ${escapeHtml(it.stock)}</span>
                  </p>
                </div>
                <div class="sku-card__foot">
                  <span class="price-num">${isGuide ? "免费看" : "￥" + it.price.toFixed(2).replace(/\.00$/, "")} ${it.minQty > 1 ? `<small>${it.minQty}件起</small>` : ""}</span>
                  <span class="card-cta">试算 / 提卡 →</span>
                </div>
              </div>
            </article>
          `;
        })
        .join("");

      gridContainer.querySelectorAll(".sku-card").forEach((card) => {
        card.addEventListener("mousemove", (e) => {
          const r = card.getBoundingClientRect();
          card.style.setProperty("--mx", e.clientX - r.left + "px");
          card.style.setProperty("--my", e.clientY - r.top + "px");
        });
        card.addEventListener("click", () => openDrawer(card.getAttribute("data-key")));
      });
    } else {
      listContainer.innerHTML = list
        .map((it) => {
          const isGuide = it.mode === "免费干货";
          const isManual = it.mode === "人工协助";
          const est = calcBill(it.price, it.minQty || 1, isGuide);
          return `
            <div class="list-row" data-key="${escapeHtml(it.key)}">
              <div class="list-row__main">
                <div class="list-row__title">
                  <span>${escapeHtml(it.title)}</span>
                  ${it.featured ? `<span class="pill-tag pill-tag--hot">主推</span>` : ""}
                  <span class="pill-tag ${isManual ? "pill-tag--manual" : "pill-tag--auto"}">${escapeHtml(it.mode)}</span>
                </div>
                <div class="list-row__meta">
                  <span>${escapeHtml(it.category)}</span>
                  <span>·</span>
                  <span class="mono">库存 ${escapeHtml(it.stock)}</span>
                  <span>·</span>
                  <span class="mono">#${escapeHtml(it.key.toUpperCase())}</span>
                </div>
              </div>
              <div class="list-row__right">
                <div class="list-row__price">
                  <span class="price-num" style="font-size:17px;">${isGuide ? "免费" : "￥" + it.price.toFixed(2).replace(/\.00$/, "")}</span>
                  <span class="list-row__est">${isGuide ? "点开阅读" : "含费实付 ￥" + est.total.toFixed(2)}</span>
                </div>
                <span class="card-cta">提卡 →</span>
              </div>
            </div>
          `;
        })
        .join("");

      listContainer.querySelectorAll(".list-row").forEach((row) => {
        row.addEventListener("click", () => openDrawer(row.getAttribute("data-key")));
      });
    }
  }

  // --- Slide-Over Checkout Drawer ---
  function openDrawer(key) {
    const item = DATA.items.find((x) => x.key === key);
    if (!item) return;
    state.drawerItemKey = item.key;
    state.drawerQty = item.minQty || 1;
    renderDrawer();
    drawerBackdrop.hidden = false;
    checkoutDrawer.classList.add("is-open");
    checkoutDrawer.setAttribute("aria-hidden", "false");
  }

  function closeDrawer() {
    checkoutDrawer.classList.remove("is-open");
    checkoutDrawer.setAttribute("aria-hidden", "true");
    drawerBackdrop.hidden = true;
  }

  drawerBackdrop.addEventListener("click", closeDrawer);

  function renderDrawer() {
    const item = DATA.items.find((x) => x.key === state.drawerItemKey);
    if (!item) return;
    const isGuide = item.mode === "免费干货";
    const isManual = item.mode === "人工协助";
    const minQ = item.minQty || 1;
    const maxQ = getStockCap(item);
    state.drawerQty = Math.max(minQ, Math.min(maxQ, state.drawerQty));
    const bill = calcBill(item.price, state.drawerQty, isGuide);
    const isShopHomeLink = !/\/item\/[a-z0-9]+$/i.test(String(item.url || ""));

    drawerContent.innerHTML = `
      <div class="drawer__header">
        <div style="display:flex;align-items:center;gap:12px;">
          <span class="squircle-icon">${escapeHtml(extractIcon(item.category))}</span>
          <div>
            <div style="font-size:12px;color:var(--muted);">${escapeHtml(stripIcon(item.category))}</div>
            <div class="mono" style="font-size:11px;color:var(--faint);">SKU #${escapeHtml(item.key.toUpperCase())}</div>
          </div>
        </div>
        <button type="button" class="drawer__close" id="closeDrawerBtn" aria-label="关闭抽屉">✕</button>
      </div>

      <img src="${escapeHtml(getCover(item.category))}" alt="${escapeHtml(item.title)}" class="drawer__cover" />

      <h2 class="drawer__title">${escapeHtml(item.title)}</h2>

      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <span class="pill-tag ${isManual ? "pill-tag--manual" : "pill-tag--auto"}">${isManual ? "👩‍💻 拍前先加微信确认在线" : (isGuide ? "📖 点开弹窗免费阅读" : "⚡ 24H 自动发卡秒提")}</span>
        <span class="pill-tag" style="background:var(--bg-subtle);color:var(--text-2);">库存：${escapeHtml(item.stock)}</span>
      </div>

      ${isShopHomeLink ? `<div class="drawer-warn">提示：该 SKU 暂未记录独立直达链接，点击下方按钮将打开店铺主页，请按标题「${escapeHtml(item.title)}」下单。</div>` : ""}

      <div class="billing-panel">
        <div class="billing-row" style="padding-top:0;margin-bottom:8px;border-bottom:1px solid var(--border);padding-bottom:10px;">
          <strong style="font-size:13px;">透明收银试算（含券与通道费）</strong>
          ${
            isGuide
              ? `<span class="mono" style="font-size:11.5px;">免费科普</span>`
              : `<div class="qty-pill">
                  <button type="button" id="dQtyDec">−</button>
                  <input type="number" id="dQtyVal" value="${state.drawerQty}" min="${minQ}" max="${maxQ}" />
                  <button type="button" id="dQtyInc">+</button>
                </div>`
          }
        </div>
        ${!isGuide && maxQ < 999 ? `<div class="stock-cap-note">已按当前现货库存限制上限：${maxQ} 件</div>` : ""}
        <div class="billing-row">
          <span>商品标价 × ${state.drawerQty}</span>
          <strong class="mono">${isGuide ? "￥0.00" : "￥" + bill.subtotal.toFixed(2)}</strong>
        </div>
        <div class="billing-row ${bill.couponOff > 0 ? "billing-row--discount" : ""}">
          <span>最优店铺满减券</span>
          <strong class="mono">${bill.couponOff > 0 ? "−￥" + bill.couponOff.toFixed(2) : "￥0.00"}</strong>
        </div>
        <div class="billing-row">
          <span>链动聚合支付通道费 (3%)</span>
          <strong class="mono">+￥${bill.fee.toFixed(2)}</strong>
        </div>
        <div class="billing-total">
          <span style="color:var(--text-2);font-weight:500;">预计实付总额</span>
          <span class="billing-total__num">${isGuide ? "免费" : "￥" + bill.total.toFixed(2)}</span>
        </div>
      </div>

      <div class="billing-panel" style="font-size:12.5px;color:var(--muted);line-height:1.7;">
        <strong style="color:var(--text);display:block;margin-bottom:4px;">履约与售后保障</strong>
        • 支付方式：支付宝 / 微信支付（链动小铺官方直清担保）<br />
        • 提卡方式：付款后凭「联系方式 + 安全密码」自动弹出卡密<br />
        • 售后客服：微信 <code class="mono-pill">${escapeHtml(DATA.shop.wechat)}</code>（备注订单号优先处理）<br />
        • 结算说明：链动收银台不接收预填数量，请进入后再次核对件数与优惠券
      </div>

      <div class="drawer__footer">
        <a href="${escapeHtml(item.url)}" target="_blank" rel="noopener" class="btn-primary-pill" style="width:100%;height:44px;">
          ${isGuide ? "📖 打开商品详情免费阅读 ↗" : (isShopHomeLink ? "打开链动店铺主页选单 ↗" : "⚡ 前往链动收银台立即提卡 ↗")}
        </a>
        <button type="button" class="btn-ghost-pill" id="drawerCopyWx" style="width:100%;">
          💬 复制客服微信：${escapeHtml(DATA.shop.wechat)}
        </button>
      </div>
    `;

    document.getElementById("closeDrawerBtn").addEventListener("click", closeDrawer);
    document.getElementById("drawerCopyWx").addEventListener("click", copyWechat);

    const dec = document.getElementById("dQtyDec");
    const inc = document.getElementById("dQtyInc");
    const valEl = document.getElementById("dQtyVal");
    if (dec && inc && valEl) {
      dec.addEventListener("click", () => {
        state.drawerQty = Math.max(minQ, state.drawerQty - 1);
        renderDrawer();
      });
      inc.addEventListener("click", () => {
        state.drawerQty = Math.min(maxQ, state.drawerQty + 1);
        renderDrawer();
      });
      valEl.addEventListener("change", () => {
        const n = parseInt(valEl.value, 10);
        state.drawerQty = isNaN(n) ? minQ : Math.max(minQ, Math.min(maxQ, n));
        renderDrawer();
      });
    }
  }

  // --- ⌘K Command Palette ---
  function openCmd() {
    cmdBackdrop.hidden = false;
    cmdInput.value = "";
    state.cmdIndex = 0;
    renderCmdList("");
    setTimeout(() => cmdInput.focus(), 10);
  }

  function closeCmd() {
    cmdBackdrop.hidden = true;
  }

  function renderCmdList(q) {
    const term = q.trim().toLowerCase();
    const matches = DATA.items
      .filter((it) => matchesQuery(it, term))
      .slice(0, 12);

    if (matches.length === 0) {
      cmdResults.innerHTML = `<div style="padding:20px;text-align:center;color:var(--muted);font-size:13px;">未找到匹配项</div>`;
      return;
    }

    state.cmdIndex = Math.min(state.cmdIndex, matches.length - 1);
    cmdResults.innerHTML = matches
      .map(
        (it, i) => `
        <button type="button" class="cmd-item ${i === state.cmdIndex ? "is-focused" : ""}" data-key="${escapeHtml(it.key)}">
          <div style="min-width:0;">
            <div style="font-size:13.5px;font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(it.title)}</div>
            <div style="font-size:11.5px;color:var(--muted);">${escapeHtml(it.category)} · 库存 ${escapeHtml(it.stock)}</div>
          </div>
          <span class="mono" style="font-size:13.5px;font-weight:600;flex-shrink:0;">${it.mode === "免费干货" ? "免费" : "￥" + it.price.toFixed(2).replace(/\.00$/, "")}</span>
        </button>`
      )
      .join("");

    cmdResults.querySelectorAll(".cmd-item").forEach((btn) => {
      btn.addEventListener("click", () => {
        closeCmd();
        openDrawer(btn.getAttribute("data-key"));
      });
    });
  }

  openCmdBtn.addEventListener("click", openCmd);
  cmdBackdrop.addEventListener("click", (e) => {
    if (e.target === cmdBackdrop) closeCmd();
  });
  cmdInput.addEventListener("input", () => {
    state.cmdIndex = 0;
    renderCmdList(cmdInput.value);
  });

  // Controls
  searchInput.addEventListener("input", () => {
    state.query = searchInput.value;
    renderCatalog();
  });

  document.querySelectorAll('input[name="modeFilter"]').forEach((r) => {
    r.addEventListener("change", () => {
      state.mode = r.value;
      renderCatalog();
    });
  });

  document.querySelectorAll('input[name="priceFilter"]').forEach((r) => {
    r.addEventListener("change", () => {
      state.priceRange = r.value;
      renderCatalog();
    });
  });

  onlyFeaturedEl.addEventListener("change", () => {
    state.onlyFeatured = onlyFeaturedEl.checked;
    renderCatalog();
  });

  sortSelect.addEventListener("change", () => {
    state.sort = sortSelect.value;
    renderCatalog();
  });

  viewGridBtn.addEventListener("click", () => {
    state.view = "grid";
    viewGridBtn.classList.add("is-active");
    viewListBtn.classList.remove("is-active");
    renderCatalog();
  });

  viewListBtn.addEventListener("click", () => {
    state.view = "list";
    viewListBtn.classList.add("is-active");
    viewGridBtn.classList.remove("is-active");
    renderCatalog();
  });

  function resetAll() {
    state.category = "ALL";
    state.mode = "ALL";
    state.priceRange = "ALL";
    state.query = "";
    state.onlyFeatured = false;
    state.sort = "default";
    searchInput.value = "";
    onlyFeaturedEl.checked = false;
    sortSelect.value = "default";
    document.querySelector('input[name="modeFilter"][value="ALL"]').checked = true;
    document.querySelector('input[name="priceFilter"][value="ALL"]').checked = true;
    renderCatalog();
  }

  resetFiltersBtn.addEventListener("click", resetAll);
  emptyResetBtn.addEventListener("click", resetAll);

  const filterSidebar = document.getElementById("filterSidebar");
  const mobileFilterToggle = document.getElementById("mobileFilterToggle");
  if (filterSidebar && mobileFilterToggle) {
    const syncMobileFilter = () => {
      if (window.innerWidth <= 960) {
        filterSidebar.classList.add("is-mobile-collapsed");
        mobileFilterToggle.setAttribute("aria-expanded", "false");
        mobileFilterToggle.textContent = "展开筛选";
      } else {
        filterSidebar.classList.remove("is-mobile-collapsed");
        mobileFilterToggle.setAttribute("aria-expanded", "true");
        mobileFilterToggle.textContent = "筛选";
      }
    };
    syncMobileFilter();
    mobileFilterToggle.addEventListener("click", () => {
      const collapsed = filterSidebar.classList.toggle("is-mobile-collapsed");
      mobileFilterToggle.setAttribute("aria-expanded", String(!collapsed));
      mobileFilterToggle.textContent = collapsed ? "展开筛选" : "收起筛选";
    });
  }

  // Global Keyboard Shortcuts
  document.addEventListener("keydown", (e) => {
    const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : "";
    const isTyping = tag === "input" || tag === "textarea" || tag === "select" || (e.target && e.target.isContentEditable);
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      if (cmdBackdrop.hidden) openCmd();
      else closeCmd();
    } else if (e.key === "/" && !isTyping && cmdBackdrop.hidden) {
      e.preventDefault();
      searchInput.focus();
      searchInput.select();
    } else if (e.key === "Escape") {
      if (!cmdBackdrop.hidden) closeCmd();
      else if (checkoutDrawer.classList.contains("is-open")) closeDrawer();
    } else if (!cmdBackdrop.hidden) {
      const items = cmdResults.querySelectorAll(".cmd-item");
      if (!items.length) return;
      if (e.key === "ArrowDown") {
        e.preventDefault();
        state.cmdIndex = (state.cmdIndex + 1) % items.length;
        renderCmdList(cmdInput.value);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        state.cmdIndex = (state.cmdIndex - 1 + items.length) % items.length;
        renderCmdList(cmdInput.value);
      } else if (e.key === "Enter") {
        e.preventDefault();
        const focused = cmdResults.querySelector(".cmd-item.is-focused");
        if (focused) focused.click();
      }
    }
  });

  renderCatalog();
})();
