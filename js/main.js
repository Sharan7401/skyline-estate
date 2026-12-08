(() => {
  const hasGSAP = typeof gsap !== "undefined" && typeof ScrollTrigger !== "undefined";
  if (hasGSAP) {
    gsap.registerPlugin(ScrollTrigger);
  }

  // Smooth anchor links (native smooth scroll)
  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener("click", (e) => {
      const id = anchor.getAttribute("href");
      if (!id || id === "#") return;
      const target = document.querySelector(id);
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: "smooth" });
      }
    });
  });

  // 1. Header Scroll State & Mobile Drawer (zero-reflow cached threshold)
  const header = document.querySelector(".site-header");
  const heroWrapper = document.querySelector(".hero-wrapper");
  const isHome = document.body.dataset.page === "home";
  let headerSolidThreshold = 0;

  function computeHeaderThreshold() {
    if (!heroWrapper || !header) return;
    headerSolidThreshold = Math.max(0, heroWrapper.offsetHeight - header.offsetHeight - 1);
  }

  function updateHeader() {
    if (!header) return;
    if (!isHome || !heroWrapper) {
      header.classList.add("is-solid");
      return;
    }
    if (window.scrollY >= headerSolidThreshold) {
      header.classList.add("is-solid");
    } else {
      header.classList.remove("is-solid");
    }
  }

  computeHeaderThreshold();
  updateHeader();

  const menuBtn = document.querySelector(".mobile-menu-btn");
  const drawer = document.querySelector(".mobile-drawer");
  if (menuBtn && drawer) {
    menuBtn.addEventListener("click", () => {
      drawer.classList.toggle("is-open");
    });
    drawer.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => drawer.classList.remove("is-open"));
    });
  }

  // 1b. Properties 3-Partition Header Mega-Dropdown
  const propNavLink = Array.from(document.querySelectorAll(".nav-links a")).find(
    (a) => a.textContent.trim().toLowerCase() === "properties"
  );
  if (header && propNavLink) {
    const iconHref = document.querySelector('link[rel="icon"]')?.getAttribute("href") || "assets/images/favicon.png";
    const rootPrefix = iconHref.replace("assets/images/favicon.png", "");

    propNavLink.classList.add("nav-prop-trigger");
    propNavLink.innerHTML = `Properties <svg class="nav-prop-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><path d="m6 9 6 6 6-6"/></svg>`;

    const megaMenu = document.createElement("div");
    megaMenu.className = "prop-mega-menu";
    megaMenu.setAttribute("aria-label", "Properties menu");
    megaMenu.innerHTML = `
      <div class="container">
        <div class="prop-mega-grid">
          <a href="${rootPrefix}properties/" class="prop-mega-card">
            <div class="prop-mega-media">
              <img src="${rootPrefix}assets/images/properties/nav-buy-rent.png" alt="Buy or rent a property" />
            </div>
            <div class="prop-mega-title">Buy or rent a property</div>
            <div class="prop-mega-sub">Browse Every Listing</div>
          </a>
          <a href="${rootPrefix}contact/?intent=sell" class="prop-mega-card">
            <div class="prop-mega-media">
              <img src="${rootPrefix}assets/images/properties/nav-sell.png" alt="Sell your property" />
            </div>
            <div class="prop-mega-title">Sell your property</div>
            <div class="prop-mega-sub">Valuation And Listing</div>
          </a>
          <a href="${rootPrefix}contact/?intent=maintain" class="prop-mega-card">
            <div class="prop-mega-media">
              <img src="${rootPrefix}assets/images/properties/nav-maintain.png" alt="Maintain your property" />
            </div>
            <div class="prop-mega-title">Maintain your property</div>
            <div class="prop-mega-sub">Repairs And Upkeep</div>
          </a>
        </div>
      </div>
    `;
    document.body.appendChild(megaMenu);

    let closeTimer = null;
    function openMega() {
      clearTimeout(closeTimer);
      megaMenu.classList.add("is-open");
      header.classList.add("has-prop-menu");
    }
    function scheduleClose() {
      closeTimer = setTimeout(() => {
        megaMenu.classList.remove("is-open");
        header.classList.remove("has-prop-menu");
      }, 140);
    }

    propNavLink.addEventListener("mouseenter", openMega);
    propNavLink.addEventListener("mouseleave", scheduleClose);
    megaMenu.addEventListener("mouseenter", openMega);
    megaMenu.addEventListener("mouseleave", scheduleClose);

    // Touch / click support: first tap opens dropdown if closed, second tap navigates
    propNavLink.addEventListener("click", (e) => {
      if (!megaMenu.classList.contains("is-open")) {
        e.preventDefault();
        openMega();
      }
    });

    document.addEventListener("click", (e) => {
      if (!megaMenu.contains(e.target) && !propNavLink.contains(e.target)) {
        megaMenu.classList.remove("is-open");
        header.classList.remove("has-prop-menu");
      }
    });
  }

  // 2. Hero Scroll Sequence (75 frames: 0 = dense cloud poster, 1..74 = cloud-parting + descent)
  const heroCanvas = document.getElementById("hero-sequence-canvas");
  if (heroWrapper && heroCanvas) {
    const ctx = heroCanvas.getContext("2d", { alpha: false });
    const frameCount = 75;
    const frames = new Array(frameCount).fill(null);
    let drawnIndex = -1;
    let scrollableHeight = Math.max(1, heroWrapper.offsetHeight - window.innerHeight);
    let rafPending = false;

    // Native frame dimensions; CSS object-fit: cover scales on GPU
    heroCanvas.width = 1280;
    heroCanvas.height = 720;

    function drawFrame(index) {
      const idx = Math.max(0, Math.min(frameCount - 1, index));
      if (idx === drawnIndex) return;
      const source = frames[idx];
      if (!source) return;
      drawnIndex = idx;
      ctx.drawImage(source, 0, 0, 1280, 720);
    }

    function loadSingleFrame(i) {
      return new Promise((resolve) => {
        const img = new Image();
        img.decoding = "async";
        img.src =
          i === 0
            ? "assets/images/hero-fallback.jpg"
            : `assets/images/hero-seq/frame-${String(i).padStart(2, "0")}.jpg`;

        img.onload = () => {
          if (typeof createImageBitmap === "function") {
            createImageBitmap(img)
              .then((bmp) => {
                frames[i] = bmp;
                if (i === 0 && drawnIndex === -1) drawFrame(0);
                resolve();
              })
              .catch(() => {
                frames[i] = img;
                if (i === 0 && drawnIndex === -1) drawFrame(0);
                resolve();
              });
          } else {
            frames[i] = img;
            if (i === 0 && drawnIndex === -1) drawFrame(0);
            resolve();
          }
        };
        img.onerror = () => resolve();
      });
    }

    // Load frame 0 immediately, then preload remaining 74 frames in small batches of 4
    loadSingleFrame(0).then(async () => {
      const batchSize = 4;
      for (let start = 1; start < frameCount; start += batchSize) {
        const batch = [];
        for (let i = start; i < Math.min(frameCount, start + batchSize); i++) {
          batch.push(loadSingleFrame(i));
        }
        await Promise.all(batch);
      }
    });

    function onScroll() {
      if (rafPending) return;
      rafPending = true;
      requestAnimationFrame(() => {
        rafPending = false;
        updateHeader();
        const progress = Math.min(1, Math.max(0, window.scrollY / scrollableHeight));
        const targetIndex = Math.round(progress * (frameCount - 1));
        drawFrame(targetIndex);
      });
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener(
      "resize",
      () => {
        scrollableHeight = Math.max(1, heroWrapper.offsetHeight - window.innerHeight);
        computeHeaderThreshold();
        updateHeader();
      },
      { passive: true }
    );
  } else {
    window.addEventListener("scroll", updateHeader, { passive: true });
  }

  // 3. GSAP Scroll-Reveal Headings & Parallax Effects
  const revealHeadings = document.querySelectorAll("[data-reveal-heading]");
  revealHeadings.forEach((heading) => {
    const words = heading.textContent.trim().split(/\s+/);
    heading.innerHTML = words.map((w) => `<span class="reveal-word">${w}</span>`).join(" ");
    const wordEls = heading.querySelectorAll(".reveal-word");

    if (hasGSAP) {
      gsap.fromTo(
        wordEls,
        { opacity: 0.12, filter: "blur(6px)", y: 8 },
        {
          opacity: 1,
          filter: "blur(0px)",
          y: 0,
          duration: 0.85,
          stagger: 0.032,
          ease: "power3.out",
          scrollTrigger: {
            trigger: heading,
            start: "top 86%",
            once: true,
          },
        }
      );
    }
  });

  if (hasGSAP) {
    // Parallax image scale-down on scroll
    document.querySelectorAll("[data-scroll-scale]").forEach((img) => {
      const maxScale = parseFloat(img.dataset.scrollScale) || 1.12;
      gsap.fromTo(
        img,
        { scale: maxScale },
        {
          scale: 1,
          ease: "none",
          scrollTrigger: {
            trigger: img.parentElement || img,
            start: "top bottom",
            end: "bottom top",
            scrub: 0.5,
          },
        }
      );
    });

    // Services rows focus animation
    document.querySelectorAll(".service-row").forEach((row) => {
      gsap.fromTo(
        row,
        { opacity: 0.28, scale: 0.96 },
        {
          opacity: 1,
          scale: 1,
          ease: "none",
          scrollTrigger: {
            trigger: row,
            start: "top 92%",
            end: "center 52%",
            scrub: 0.4,
          },
        }
      );
    });

    // Subtle entrance on Voices photo & Design portrait
    document.querySelectorAll(".voices-photo img, .design-portrait img").forEach((el) => {
      gsap.fromTo(
        el,
        { y: 24, opacity: 0.85 },
        {
          y: 0,
          opacity: 1,
          duration: 1,
          ease: "power3.out",
          scrollTrigger: {
            trigger: el,
            start: "top 85%",
            once: true,
          },
        }
      );
    });
  }

  // 4. Side-by-Side Project Comparison (#compare)
  const compareProjects = {
    bay2: {
      name: "The Bay 2, Yas Island",
      tag: "Growth-Driven Asset",
      location: "Yas Island, Abu Dhabi",
      price: "AED 3,100,000",
      priceNum: 3100000,
      sqft: "AED 1,500",
      sqftNum: 1500,
      gross: "6.5%",
      grossNum: 6.5,
      net: "5.8%",
      handover: "Q4 2027",
      note: "Higher activity · event-driven upside",
    },
    anantara: {
      name: "Anantara Sharjah Residences",
      tag: "Branded Beachfront Asset",
      location: "Al Riffa, Sharjah",
      price: "AED 2,500,000",
      priceNum: 2500000,
      sqft: "AED 2,200",
      sqftNum: 2200,
      gross: "5.5%",
      grossNum: 5.5,
      net: "4.4%",
      handover: "Q2 2028",
      note: "Lower volatility · brand-backed demand",
    },
    marina: {
      name: "Marina Vista, Dubai Marina",
      tag: "Prime Waterfront",
      location: "Dubai Marina",
      price: "AED 2,750,000",
      priceNum: 2750000,
      sqft: "AED 2,050",
      sqftNum: 2050,
      gross: "6.5%",
      grossNum: 6.5,
      net: "5.6%",
      handover: "Ready",
      note: "Established demand · strong liquidity",
    },
    jvc: {
      name: "JVC Central Residences",
      tag: "High-Yield Emerging",
      location: "Jumeirah Village Circle",
      price: "AED 980,000",
      priceNum: 980000,
      sqft: "AED 1,180",
      sqftNum: 1180,
      gross: "8.0%",
      grossNum: 8.0,
      net: "6.8%",
      handover: "Q1 2027",
      note: "Accessible entry · strong gross yield",
    },
  };

  const selA = document.getElementById("compare-select-a");
  const selB = document.getElementById("compare-select-b");
  const cardA = document.getElementById("compare-card-a");
  const cardB = document.getElementById("compare-card-b");

  function renderCompareCard(el, p) {
    if (!el || !p) return;
    el.innerHTML = `
      <span class="compare-tag">${p.tag}</span>
      <h3 class="compare-title">${p.name}</h3>
      <div class="compare-loc">${p.location}</div>
      <div class="floor-spec-table" style="margin-bottom: 0;">
        <div class="floor-spec-row"><span class="floor-spec-key">Starting price</span><span class="floor-spec-val">${p.price}</span></div>
        <div class="floor-spec-row"><span class="floor-spec-key">Price / sqft</span><span class="floor-spec-val">${p.sqft}</span></div>
        <div class="floor-spec-row"><span class="floor-spec-key">Gross yield</span><span class="floor-spec-val">${p.gross}</span></div>
        <div class="floor-spec-row"><span class="floor-spec-key">Net yield</span><span class="floor-spec-val">${p.net}</span></div>
        <div class="floor-spec-row"><span class="floor-spec-key">Handover</span><span class="floor-spec-val">${p.handover}</span></div>
      </div>
      <div class="compare-note">${p.note}</div>
    `;
  }

  function updateCompare() {
    if (!selA || !selB) return;
    const a = compareProjects[selA.value];
    const b = compareProjects[selB.value];
    Array.from(selA.options).forEach((o) => (o.disabled = o.value === selB.value));
    Array.from(selB.options).forEach((o) => (o.disabled = o.value === selA.value));
    renderCompareCard(cardA, a);
    renderCompareCard(cardB, b);

    if (a && b) {
      const setT = (id, t) => {
        const el = document.getElementById(id);
        if (el) el.textContent = t;
      };
      const setW = (id, pct) => {
        const el = document.getElementById(id);
        if (el) el.style.width = `${Math.max(12, Math.min(100, pct))}%`;
      };
      setT("glance-yield-a", a.gross);
      setT("glance-yield-b", b.gross);
      setW("bar-yield-a", (a.grossNum / 8.0) * 100);
      setW("bar-yield-b", (b.grossNum / 8.0) * 100);

      const maxSqft = Math.max(a.sqftNum, b.sqftNum);
      setT("glance-sqft-a", a.sqft);
      setT("glance-sqft-b", b.sqft);
      setW("bar-sqft-a", (a.sqftNum / maxSqft) * 100);
      setW("bar-sqft-b", (b.sqftNum / maxSqft) * 100);

      const maxPrice = Math.max(a.priceNum, b.priceNum);
      setT("glance-price-a", a.price);
      setT("glance-price-b", b.price);
      setW("bar-price-a", (a.priceNum / maxPrice) * 100);
      setW("bar-price-b", (b.priceNum / maxPrice) * 100);
    }
  }

  if (selA && selB) {
    selA.addEventListener("change", updateCompare);
    selB.addEventListener("change", updateCompare);
    updateCompare();
  }

  // 5. Interactive Rental Yield Calculator (#calculator)
  const calcPrice = document.getElementById("calc-price");
  const calcRent = document.getElementById("calc-rent");
  const calcCosts = document.getElementById("calc-costs");

  function updateCalculator() {
    if (!calcPrice || !calcRent || !calcCosts) return;
    const price = parseFloat(calcPrice.value) || 1500000;
    const rent = parseFloat(calcRent.value) || 105000;
    const costs = parseFloat(calcCosts.value) || 0;

    const grossYield = (rent / price) * 100;
    const netIncome = Math.max(0, rent - costs);
    const netYield = (netIncome / price) * 100;
    const payback = netIncome > 0 ? price / netIncome : 0;

    const fmtAED = (n) => `AED ${Math.round(n).toLocaleString("en-US")}`;
    const setT = (id, t) => {
      const el = document.getElementById(id);
      if (el) el.textContent = t;
    };

    setT("calc-price-val", fmtAED(price));
    setT("calc-rent-val", fmtAED(rent));
    setT("calc-costs-val", fmtAED(costs));
    setT("calc-gross-out", `${grossYield.toFixed(2)}%`);
    setT("calc-net-out", `${netYield.toFixed(2)}%`);
    setT("calc-income-out", fmtAED(netIncome));
    setT("calc-payback-out", payback > 0 ? `${payback.toFixed(1)} yrs` : "—");
  }

  if (calcPrice && calcRent && calcCosts) {
    [calcPrice, calcRent, calcCosts].forEach((el) => el.addEventListener("input", updateCalculator));
    updateCalculator();
  }

  // 6. Private Viewing Form
  const viewingForms = document.querySelectorAll("[data-viewing-form]");
  viewingForms.forEach((form) => {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const success = form.querySelector(".form-success");
      if (success) {
        success.classList.add("is-visible");
      }
      form.reset();
    });
  });
})();
