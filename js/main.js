(() => {
  // 1. Header Scroll State & Mobile Drawer
  const header = document.querySelector(".site-header");
  const heroWrapper = document.querySelector(".hero-wrapper");
  const isHome = document.body.dataset.page === "home";

  function updateHeader() {
    if (!header) return;
    if (!isHome || !heroWrapper) {
      header.classList.add("is-solid");
      return;
    }
    const rect = heroWrapper.getBoundingClientRect();
    if (rect.bottom <= header.offsetHeight + 1) {
      header.classList.add("is-solid");
    } else {
      header.classList.remove("is-solid");
    }
  }
  updateHeader();
  window.addEventListener("scroll", updateHeader, { passive: true });
  window.addEventListener("resize", updateHeader, { passive: true });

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

  // 2. Hero Scroll Sequence (75 frames: 0 = dense cloud poster, 1..74 = cloud-parting + descent)
  const heroCanvas = document.getElementById("hero-sequence-canvas");
  if (heroWrapper && heroCanvas) {
    const ctx = heroCanvas.getContext("2d");
    const frameCount = 75;
    const frames = [];
    let currentFrame = 0;

    function resizeCanvas() {
      heroCanvas.width = heroCanvas.clientWidth * window.devicePixelRatio;
      heroCanvas.height = heroCanvas.clientHeight * window.devicePixelRatio;
      drawFrame(currentFrame);
    }

    function drawFrame(index) {
      const img = frames[index];
      if (!img || !img.complete || img.naturalWidth === 0) return;
      const cw = heroCanvas.width;
      const ch = heroCanvas.height;
      const ir = img.naturalWidth / img.naturalHeight;
      const cr = cw / ch;
      let dw, dh, dx, dy;
      if (cr > ir) {
        dw = cw;
        dh = cw / ir;
        dx = 0;
        dy = (ch - dh) / 2;
      } else {
        dh = ch;
        dw = ch * ir;
        dx = (cw - dw) / 2;
        dy = 0;
      }
      ctx.clearRect(0, 0, cw, ch);
      ctx.drawImage(img, dx, dy, dw, dh);
    }

    for (let i = 0; i < frameCount; i++) {
      const img = new Image();
      if (i === 0) {
        img.src = "assets/images/hero-fallback.jpg";
        img.onload = () => drawFrame(0);
      } else {
        const num = String(i).padStart(2, "0");
        img.src = `assets/images/hero-seq/frame-${num}.jpg`;
      }
      frames.push(img);
    }

    window.addEventListener("resize", resizeCanvas);
    resizeCanvas();

    window.addEventListener(
      "scroll",
      () => {
        const rect = heroWrapper.getBoundingClientRect();
        const scrollable = heroWrapper.offsetHeight - window.innerHeight;
        if (scrollable <= 0) return;
        const progress = Math.min(1, Math.max(0, -rect.top / scrollable));
        const targetFrame = Math.min(frameCount - 1, Math.floor(progress * (frameCount - 1)));
        if (targetFrame !== currentFrame) {
          currentFrame = targetFrame;
          requestAnimationFrame(() => drawFrame(currentFrame));
        }
      },
      { passive: true }
    );
  }

  // 2b. Scroll-driven image parallax scale & service row focus
  const scaleImgs = document.querySelectorAll("[data-scroll-scale]");
  const serviceRows = document.querySelectorAll(".service-row");

  function updateScrollEffects() {
    const vh = window.innerHeight;
    scaleImgs.forEach((img) => {
      const rect = img.getBoundingClientRect();
      if (rect.bottom < 0 || rect.top > vh) return;
      const progress = Math.min(1, Math.max(0, (vh - rect.top) / (vh + rect.height)));
      const maxScale = parseFloat(img.dataset.scrollScale) || 1.12;
      const scale = maxScale - progress * (maxScale - 1);
      img.style.transform = `scale(${scale.toFixed(4)})`;
    });

    serviceRows.forEach((row) => {
      const rect = row.getBoundingClientRect();
      const center = rect.top + rect.height / 2;
      const dist = Math.abs(center - vh * 0.52);
      const t = Math.min(1, Math.max(0, 1 - dist / (vh * 0.65)));
      const opacity = 0.3 + t * 0.7;
      const scale = 0.96 + t * 0.04;
      row.style.opacity = opacity.toFixed(3);
      row.style.transform = `scale(${scale.toFixed(4)})`;
    });
  }

  if (scaleImgs.length > 0 || serviceRows.length > 0) {
    updateScrollEffects();
    window.addEventListener("scroll", () => requestAnimationFrame(updateScrollEffects), { passive: true });
  }

  // 3. Scroll-Reveal Headings
  const revealHeadings = document.querySelectorAll("[data-reveal-heading]");
  revealHeadings.forEach((heading) => {
    const words = heading.textContent.trim().split(/\s+/);
    heading.innerHTML = words
      .map(
        (w, i) =>
          `<span class="reveal-word" style="transition-delay:${Math.min(i * 28, 420)}ms">${w}</span>`
      )
      .join(" ");
  });

  if (revealHeadings.length > 0 && "IntersectionObserver" in window) {
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.25 }
    );
    revealHeadings.forEach((h) => obs.observe(h));
  } else {
    revealHeadings.forEach((h) => h.classList.add("is-visible"));
  }

  // 4. Residences Selector
  const residencesData = {
    bay: {
      name: "Bay Residence",
      plan: "assets/images/plan-bay.jpg",
      interior: "assets/images/interior-bay.jpg",
      bedrooms: "1 bedroom",
      bathrooms: "1.5 baths",
      interiorArea: "990 sq ft",
      terrace: "210 sq ft",
      price: "From $1.4M",
      detailUrl: "residences/bay-residence/",
    },
    corner: {
      name: "Corner Residence",
      plan: "assets/images/plan-corner.jpg",
      interior: "assets/images/interior-corner.jpg",
      bedrooms: "2 bedrooms",
      bathrooms: "2.5 baths",
      interiorArea: "1,590 sq ft",
      terrace: "340 sq ft",
      price: "From $2.3M",
      detailUrl: "residences/corner-residence/",
    },
    sky: {
      name: "Sky Residence",
      plan: "assets/images/plan-sky.jpg",
      interior: "assets/images/interior-sky.jpg",
      bedrooms: "3 bedrooms",
      bathrooms: "3.5 baths",
      interiorArea: "2,540 sq ft",
      terrace: "520 sq ft",
      price: "From $4.1M",
      detailUrl: "residences/sky-residence/",
    },
    penthouse: {
      name: "Penthouse",
      plan: "assets/images/plan-penthouse.jpg",
      interior: "assets/images/interior-penthouse.jpg",
      bedrooms: "4 bedrooms",
      bathrooms: "5 baths",
      interiorArea: "5,510 sq ft",
      terrace: "1,850 sq ft",
      price: "On request",
      detailUrl: "residences/penthouse/",
    },
  };

  const resTabs = document.querySelectorAll("[data-residence-tab]");
  function selectResidence(key) {
    const data = residencesData[key];
    if (!data) return;
    resTabs.forEach((t) => t.classList.toggle("is-active", t.dataset.residenceTab === key));
    const planImg = document.getElementById("res-plan-img");
    const interiorImg = document.getElementById("res-interior-img");
    if (planImg) planImg.src = data.plan;
    if (interiorImg) interiorImg.src = data.interior;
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
      mailBtn.href = `mailto:viewings@skylineresidences.com?subject=${encodeURIComponent(
        `Floor plan request: ${data.name}`
      )}`;
    }
  }

  if (resTabs.length > 0) {
    resTabs.forEach((tab) => {
      tab.addEventListener("click", () => selectResidence(tab.dataset.residenceTab));
    });
    const params = new URLSearchParams(window.location.search);
    const initialRes = params.get("residence");
    if (initialRes && residencesData[initialRes]) {
      selectResidence(initialRes);
    }
  }

  // 5. Floor Band Selector
  const floorData = {
    penthouse: {
      eyebrow: "Floors 49 to 52",
      title: "The penthouse floors",
      availNum: "2",
      availText: "of 4 homes available today",
      residence: "Penthouse, 4 bedrooms",
      perFloor: "1",
      interior: "5,510 to 6,200 sq ft",
      views: "All four sides",
      price: "On request",
    },
    sky: {
      eyebrow: "Floors 35 to 48",
      title: "The sky floors",
      availNum: "5",
      availText: "of 28 homes available today",
      residence: "Sky Residence, 3 bedrooms",
      perFloor: "2",
      interior: "2,540 to 2,700 sq ft",
      views: "Bay and skyline",
      price: "From $4.1M",
    },
    corner: {
      eyebrow: "Floors 21 to 34",
      title: "The corner floors",
      availNum: "9",
      availText: "of 28 homes available today",
      residence: "Corner Residence, 2 bedrooms",
      perFloor: "2",
      interior: "1,590 to 1,680 sq ft",
      views: "South east corner",
      price: "From $2.3M",
    },
    bay: {
      eyebrow: "Floors 6 to 20",
      title: "The bay floors",
      availNum: "12",
      availText: "of 48 homes available today",
      residence: "Bay Residence, 1 bedroom",
      perFloor: "3",
      interior: "990 to 1,040 sq ft",
      views: "East, over the bay",
      price: "From $1.4M",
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
