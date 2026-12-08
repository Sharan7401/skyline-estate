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

  // 4. District Yield Profiles Selector
  const residencesData = {
    bay: {
      name: "Downtown Dubai",
      plan: "assets/images/plan-bay.jpg",
      interior: "assets/images/interior-bay.jpg",
      bedrooms: "5.5 – 6.0%",
      bathrooms: "4.8 – 5.2%",
      interiorArea: "Prime Stability",
      terrace: "Emaar / Meraas",
      price: "From AED 3.2M",
    },
    corner: {
      name: "Business Bay",
      plan: "assets/images/plan-corner.jpg",
      interior: "assets/images/interior-corner.jpg",
      bedrooms: "6.0 – 7.0%",
      bathrooms: "5.2 – 6.0%",
      interiorArea: "Central Yields",
      terrace: "DAMAC / Omniyat",
      price: "From AED 1.65M",
    },
    sky: {
      name: "Jumeirah Village Circle",
      plan: "assets/images/plan-sky.jpg",
      interior: "assets/images/interior-sky.jpg",
      bedrooms: "7.0 – 8.0%",
      bathrooms: "6.1 – 6.8%",
      interiorArea: "High-Yield Entry",
      terrace: "Ellington / Binghatti",
      price: "From AED 980K",
    },
    penthouse: {
      name: "Palm Jumeirah",
      plan: "assets/images/plan-penthouse.jpg",
      interior: "assets/images/interior-penthouse.jpg",
      bedrooms: "4.5 – 5.5%",
      bathrooms: "3.9 – 4.6%",
      interiorArea: "Luxury Scarcity",
      terrace: "Nakheel / Select",
      price: "From AED 8.5M",
    },
  };

  const resTabs = document.querySelectorAll("[data-residence-tab]");
  function selectResidence(key, animate = true) {
    const data = residencesData[key];
    if (!data) return;
    resTabs.forEach((t) => t.classList.toggle("is-active", t.dataset.residenceTab === key));
    const planImg = document.getElementById("res-plan-img");
    const interiorImg = document.getElementById("res-interior-img");
    if (planImg) planImg.src = data.plan;
    if (interiorImg) interiorImg.src = data.interior;
    if (animate && hasGSAP) {
      gsap.fromTo(
        ".residence-showcase, .specs-grid",
        { opacity: 0.45 },
        { opacity: 1, duration: 0.4, ease: "power2.out" }
      );
    }
    const setText = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.textContent = val;
    };
    setText("res-spec-bed", data.bedrooms);
    setText("res-spec-bath", data.bathrooms);
    setText("res-spec-int", data.interiorArea);
    setText("res-spec-ter", data.terrace);
    setText("res-spec-price", data.price);
    const mailBtn = document.getElementById("res-request-plan");
    if (mailBtn) {
      mailBtn.href = `mailto:hello@propertydigest.ae?subject=${encodeURIComponent(
        `District Report Request: ${data.name}`
      )}`;
    }
  }

  if (resTabs.length > 0) {
    resTabs.forEach((tab) => {
      tab.addEventListener("click", () => selectResidence(tab.dataset.residenceTab, true));
    });
    const params = new URLSearchParams(window.location.search);
    const initialRes = params.get("residence");
    if (initialRes && residencesData[initialRes]) {
      selectResidence(initialRes, false);
    }
  }

  // 5. Asset Tier Band Selector
  const floorData = {
    penthouse: {
      eyebrow: "Palm Jumeirah & Coastal Villas",
      title: "Luxury Scarcity",
      availNum: "5.2%",
      availText: "benchmark gross yield (4.4% net)",
      residence: "Palm Crescent & Signature Villas",
      perFloor: "Nakheel / Aldar",
      interior: "Ready / Q2 2028",
      views: "Limited coastal supply & global demand",
      price: "From AED 8,500,000",
    },
    sky: {
      eyebrow: "Dubai Marina & Creek Harbour",
      title: "Prime Waterfront",
      availNum: "6.5%",
      availText: "benchmark gross yield (5.6% net)",
      residence: "Marina Vista, Dubai Marina",
      perFloor: "Emaar Properties",
      interior: "Ready / Q4 2027",
      views: "Waterfront scarcity & short-stay liquidity",
      price: "AED 2,750,000",
    },
    corner: {
      eyebrow: "Yas Island & Emerging Waterfront",
      title: "Growth-Driven",
      availNum: "6.5%",
      availText: "benchmark gross yield (5.8% net)",
      residence: "The Bay 2, Yas Island",
      perFloor: "Aldar / Baraka",
      interior: "Q4 2027",
      views: "Capital appreciation & destination demand",
      price: "AED 3,100,000",
    },
    bay: {
      eyebrow: "Jumeirah Village Circle & MBR City",
      title: "High-Yield Entry",
      availNum: "8.0%",
      availText: "benchmark gross yield (6.8% net)",
      residence: "JVC Central Residences",
      perFloor: "Sobha / Ellington",
      interior: "Q1 2027",
      views: "Accessible entry & high tenant absorption",
      price: "AED 980,000",
    },
  };

  const floorBtns = document.querySelectorAll("[data-floor-band]");
  function selectFloorBand(key) {
    const d = floorData[key];
    if (!d) return;
    floorBtns.forEach((b) => b.classList.toggle("is-active", b.dataset.floorBand === key));
    const setText = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.textContent = val;
    };
    setText("floor-eyebrow", d.eyebrow);
    setText("floor-title", d.title);
    setText("floor-avail-num", d.availNum);
    setText("floor-avail-text", d.availText);
    setText("floor-spec-res", d.residence);
    setText("floor-spec-per", d.perFloor);
    setText("floor-spec-int", d.interior);
    setText("floor-spec-views", d.views);
    setText("floor-spec-price", d.price);
    if (hasGSAP) {
      gsap.fromTo(
        "#floor-title, .floor-availability, .floor-spec-table",
        { opacity: 0.45 },
        { opacity: 1, duration: 0.35, ease: "power2.out" }
      );
    }
  }

  if (floorBtns.length > 0) {
    floorBtns.forEach((btn) => {
      btn.addEventListener("click", () => selectFloorBand(btn.dataset.floorBand));
    });
    const params = new URLSearchParams(window.location.search);
    const initialZone = params.get("zone");
    if (initialZone && floorData[initialZone]) {
      selectFloorBand(initialZone);
    }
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
