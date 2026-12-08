(() => {
  const properties = window.SKYLINE_PROPERTIES || [];
  if (!properties.length) return;

  const isListingPage = document.body.dataset.page === "properties";
  const isDetailPage = document.body.dataset.page === "property-detail";

  function renderCard(item, imgPrefix) {
    const chips = [];
    if (item.floors !== null && item.floors !== undefined) {
      chips.push(`<span class="prop-chip"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.25"><path d="M4 20h16M6 20V8l6-4 6 4v12"/></svg>${item.floors} Floor${item.floors > 1 ? "s" : ""}</span>`);
    }
    if (item.bedrooms !== null && item.bedrooms !== undefined) {
      chips.push(`<span class="prop-chip"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.25"><path d="M3 7v11m18-7v7M3 14h18M6 14v-3a2 2 0 0 1 2-2h3v5m0-5h5a3 3 0 0 1 3 3v2"/></svg>${item.bedrooms} Bedroom${item.bedrooms > 1 ? "s" : ""}</span>`);
    }
    if (item.bathrooms !== null && item.bathrooms !== undefined) {
      chips.push(`<span class="prop-chip"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.25"><path d="M4 12h16v3a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5v-3Zm2 0V6a2 2 0 0 1 4 0"/></svg>${item.bathrooms} Bathroom${item.bathrooms > 1 ? "s" : ""}</span>`);
    }

    const detailHref = isListingPage
      ? `view/?slug=${encodeURIComponent(item.slug)}`
      : `./?slug=${encodeURIComponent(item.slug)}`;

    return `
      <a href="${detailHref}" class="prop-card">
        <div class="prop-card-media">
          <img src="${imgPrefix}${item.image}" alt="${item.title}" loading="lazy" />
          <span class="prop-status-badge">${item.status}</span>
        </div>
        <div class="prop-card-body">
          <div class="prop-card-top">
            <h3 class="prop-card-title">${item.title}</h3>
            <span class="prop-card-price">${item.priceShort}</span>
          </div>
          <div class="prop-card-sub">${item.neighborhood}</div>
          <div class="prop-card-meta">
            <span>Type: ${item.type}</span>
            <span>Size: ${item.landSize}</span>
          </div>
          ${chips.length ? `<div class="prop-card-chips">${chips.join("")}</div>` : ""}
        </div>
      </a>
    `;
  }

  // 1. Listing & Filters Page
  if (isListingPage) {
    const grid = document.getElementById("prop-grid");
    const countEl = document.getElementById("prop-results-count");
    const emptyEl = document.getElementById("prop-empty");
    const searchInput = document.getElementById("prop-search");
    const statusBtns = document.querySelectorAll("[data-filter-status]");
    const bedBtns = document.querySelectorAll("[data-filter-beds]");
    const priceChecks = document.querySelectorAll("[data-filter-price]");
    const typeChecks = document.querySelectorAll("[data-filter-type]");
    const hoodChecks = document.querySelectorAll("[data-filter-hood]");
    const resetBtn = document.getElementById("prop-reset-btn");
    const emptyResetBtn = document.getElementById("prop-empty-reset");

    const state = {
      query: "",
      status: "All",
      minBeds: 0,
      prices: new Set(),
      types: new Set(),
      hoods: new Set(),
    };

    function matchesPrice(p) {
      if (state.prices.size === 0) return true;
      const n = p.priceNum;
      for (const range of state.prices) {
        if (range === "under-1.5m" && n < 1500000) return true;
        if (range === "1.5m-3m" && n >= 1500000 && n < 3000000) return true;
        if (range === "3m-5m" && n >= 3000000 && n < 5000000) return true;
        if (range === "5m-10m" && n >= 5000000 && n < 10000000) return true;
        if (range === "10m-plus" && n >= 10000000) return true;
      }
      return false;
    }

    function applyFilters() {
      const q = state.query.trim().toLowerCase();
      const filtered = properties.filter((p) => {
        if (q) {
          const hay = `${p.title} ${p.address} ${p.neighborhood} ${p.type}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        if (state.status !== "All" && p.status !== state.status) return false;
        if (state.minBeds > 0 && (!p.bedrooms || p.bedrooms < state.minBeds)) return false;
        if (!matchesPrice(p)) return false;
        if (state.types.size > 0 && !state.types.has(p.type)) return false;
        if (state.hoods.size > 0 && !state.hoods.has(p.neighborhood)) return false;
        return true;
      });

      if (countEl) {
        countEl.textContent = `${filtered.length} ${filtered.length === 1 ? "property" : "properties"} shown`;
      }
      if (filtered.length === 0) {
        if (grid) grid.innerHTML = "";
        if (emptyEl) emptyEl.style.display = "block";
      } else {
        if (emptyEl) emptyEl.style.display = "none";
        if (grid) grid.innerHTML = filtered.map((p) => renderCard(p, "../assets/images/properties/")).join("");
      }
    }

    function resetAll() {
      state.query = "";
      state.status = "All";
      state.minBeds = 0;
      state.prices.clear();
      state.types.clear();
      state.hoods.clear();
      if (searchInput) searchInput.value = "";
      statusBtns.forEach((b) => b.classList.toggle("is-active", b.dataset.filterStatus === "All"));
      bedBtns.forEach((b) => b.classList.toggle("is-active", b.dataset.filterBeds === "0"));
      priceChecks.forEach((c) => (c.checked = false));
      typeChecks.forEach((c) => (c.checked = false));
      hoodChecks.forEach((c) => (c.checked = false));
      applyFilters();
    }

    if (searchInput) {
      searchInput.addEventListener("input", (e) => {
        state.query = e.target.value;
        applyFilters();
      });
    }
    statusBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        state.status = btn.dataset.filterStatus;
        statusBtns.forEach((b) => b.classList.toggle("is-active", b === btn));
        applyFilters();
      });
    });
    bedBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        state.minBeds = parseInt(btn.dataset.filterBeds, 10) || 0;
        bedBtns.forEach((b) => b.classList.toggle("is-active", b === btn));
        applyFilters();
      });
    });
    priceChecks.forEach((chk) => {
      chk.addEventListener("change", () => {
        if (chk.checked) state.prices.add(chk.dataset.filterPrice);
        else state.prices.delete(chk.dataset.filterPrice);
        applyFilters();
      });
    });
    typeChecks.forEach((chk) => {
      chk.addEventListener("change", () => {
        if (chk.checked) state.types.add(chk.dataset.filterType);
        else state.types.delete(chk.dataset.filterType);
        applyFilters();
      });
    });
    hoodChecks.forEach((chk) => {
      chk.addEventListener("change", () => {
        if (chk.checked) state.hoods.add(chk.dataset.filterHood);
        else state.hoods.delete(chk.dataset.filterHood);
        applyFilters();
      });
    });
    if (resetBtn) resetBtn.addEventListener("click", resetAll);
    if (emptyResetBtn) emptyResetBtn.addEventListener("click", resetAll);

    applyFilters();
  }

  // 2. Property Detail Page
  if (isDetailPage) {
    const params = new URLSearchParams(window.location.search);
    const slug = params.get("slug") || "marina-vista-residences";
    const prop = properties.find((p) => p.slug === slug) || properties[0];
    const imgPrefix = "../../assets/images/properties/";

    document.title = `${prop.title} (${prop.address}) | Property Digest`;
    const setText = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.textContent = val;
    };

    setText("pd-status", prop.status);
    setText("pd-title", prop.title);
    setText("pd-address", prop.address);
    setText("pd-price", prop.priceFull);

    // Gallery
    const mainImg = document.getElementById("pd-main-img");
    const thumbsWrap = document.getElementById("pd-thumbs");
    if (mainImg && prop.gallery.length) {
      mainImg.src = imgPrefix + prop.gallery[0];
      mainImg.alt = prop.title;
    }
    if (thumbsWrap && prop.gallery.length) {
      thumbsWrap.innerHTML = prop.gallery
        .map(
          (g, idx) =>
            `<button type="button" class="pd-thumb ${idx === 0 ? "is-active" : ""}" data-thumb-src="${imgPrefix}${g}" aria-label="View photo ${idx + 1}"><img src="${imgPrefix}${g}" alt="${prop.title} view ${idx + 1}" /></button>`
        )
        .join("");
      thumbsWrap.querySelectorAll(".pd-thumb").forEach((btn) => {
        btn.addEventListener("click", () => {
          if (mainImg) mainImg.src = btn.dataset.thumbSrc;
          thumbsWrap.querySelectorAll(".pd-thumb").forEach((b) => b.classList.remove("is-active"));
          btn.classList.add("is-active");
        });
      });
    }

    // Quick Specs (6 cards)
    const specs = [
      { label: "Size", val: prop.landSize },
      { label: "Home Style", val: prop.type },
      { label: "Bedroom", val: prop.bedrooms !== null ? `${prop.bedrooms} Bedroom${prop.bedrooms > 1 ? "s" : ""}` : "N/A" },
      { label: "Bathroom", val: prop.bathrooms !== null ? `${prop.bathrooms} Bathroom${prop.bathrooms > 1 ? "s" : ""}` : "N/A" },
      { label: "Total Floor", val: prop.floors !== null ? `${prop.floors} Floor${prop.floors > 1 ? "s" : ""}` : "Lot" },
      { label: "Parking", val: prop.parking ? `${prop.parking} Parking` : "Street / Garage" },
    ];
    const specsEl = document.getElementById("pd-specs");
    if (specsEl) {
      specsEl.innerHTML = specs
        .map((s) => `<div class="pd-spec-card"><div class="pd-spec-label">${s.label}</div><div class="pd-spec-val">${s.val}</div></div>`)
        .join("");
    }

    // Description
    setText("pd-desc-headline", prop.headline);
    const descBody = document.getElementById("pd-desc-body");
    if (descBody) {
      descBody.innerHTML = prop.description.map((p) => `<p class="lead">${p}</p>`).join("");
    }

    // Features Checklist
    const featuresEl = document.getElementById("pd-features");
    if (featuresEl) {
      featuresEl.innerHTML = prop.features
        .map(
          (f) =>
            `<div class="pd-feature-item"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="m5 12 5 5L20 7"/></svg><span>${f}</span></div>`
        )
        .join("");
    }

    // Nearby Places
    const nearbyEl = document.getElementById("pd-nearby");
    if (nearbyEl) {
      nearbyEl.innerHTML = prop.nearby
        .map(
          (n) =>
            `<div class="pd-nearby-card"><div class="pd-nearby-name">${n.place}</div><div class="pd-nearby-meta">${n.meta}</div></div>`
        )
        .join("");
    }

    // Property Details Table
    const detailsRows = [
      ["Reference ID", prop.id],
      ["Developer / Timeline", prop.yearBuilt],
      ["Cooling & HVAC", prop.hvac],
      ["Laundry", prop.laundry],
      ["Pets", prop.pets],
      ["Yield / Notes", prop.charges],
    ];
    const detailsEl = document.getElementById("pd-details-table");
    if (detailsEl) {
      detailsEl.innerHTML = detailsRows
        .map(
          ([k, v]) =>
            `<div class="floor-spec-row"><span class="floor-spec-key">${k}</span><span class="floor-spec-val">${v}</span></div>`
        )
        .join("");
    }

    // Map Pin Label
    setText("pd-map-pin", prop.title);

    // Related Properties ("More Homes Worth Discovering")
    const relatedEl = document.getElementById("pd-related");
    if (relatedEl) {
      const related = properties.filter((p) => p.slug !== prop.slug).slice(0, 4);
      relatedEl.innerHTML = related.map((p) => renderCard(p, imgPrefix)).join("");
    }
  }
})();
