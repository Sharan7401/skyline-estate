(() => {
  const hasGSAP = typeof gsap !== "undefined" && typeof ScrollTrigger !== "undefined";
  if (hasGSAP) {
    gsap.registerPlugin(ScrollTrigger);
  }

  // 0. Lenis Smooth Scroll synced with GSAP ScrollTrigger
  let lenis = null;
  if (typeof Lenis !== "undefined") {
    lenis = new Lenis({
      lerp: 0.085,
      smoothWheel: true,
      wheelMultiplier: 0.95,
    });

    if (hasGSAP) {
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add((time) => {
        lenis.raf(time * 1000);
      });
      gsap.ticker.lagSmoothing(0);
    } else {
      function raf(time) {
        lenis.raf(time);
        requestAnimationFrame(raf);
      }
      requestAnimationFrame(raf);
    }
  }

  // Smooth anchor links
  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener("click", (e) => {
      const id = anchor.getAttribute("href");
      if (!id || id === "#") return;
      const target = document.querySelector(id);
      if (target) {
        e.preventDefault();
        if (lenis) {
          lenis.scrollTo(target, { duration: 1.2 });
        } else {
          target.scrollIntoView({ behavior: "smooth" });
        }
      }
    });
  });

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
  if (lenis) {
    lenis.on("scroll", updateHeader);
  } else {
    window.addEventListener("scroll", updateHeader, { passive: true });
  }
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
    let drawnIndex = -1;
    let targetProgress = 0;
    let smoothProgress = 0;

    function resizeCanvas() {
      heroCanvas.width = heroCanvas.clientWidth * window.devicePixelRatio;
      heroCanvas.height = heroCanvas.clientHeight * window.devicePixelRatio;
      drawnIndex = -1;
      drawFrame(Math.round(smoothProgress * (frameCount - 1)));
    }

    function drawFrame(index) {
      const idx = Math.max(0, Math.min(frameCount - 1, index));
      if (idx === drawnIndex) return;
      const img = frames[idx];
      if (!img || !img.complete || img.naturalWidth === 0) return;
      drawnIndex = idx;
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

    function updateHeroProgress() {
      const rect = heroWrapper.getBoundingClientRect();
      const scrollable = heroWrapper.offsetHeight - window.innerHeight;
      if (scrollable <= 0) return;
      targetProgress = Math.min(1, Math.max(0, -rect.top / scrollable));
    }

    if (hasGSAP) {
      gsap.ticker.add(() => {
        updateHeroProgress();
        smoothProgress += (targetProgress - smoothProgress) * 0.18;
        if (Math.abs(targetProgress - smoothProgress) < 0.0005) {
          smoothProgress = targetProgress;
        }
        drawFrame(Math.round(smoothProgress * (frameCount - 1)));
      });
    } else {
      window.addEventListener(
        "scroll",
        () => {
          updateHeroProgress();
          drawFrame(Math.round(targetProgress * (frameCount - 1)));
        },
        { passive: true }
      );
    }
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
            scrub: 0.6,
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
            scrub: 0.5,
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
      mailBtn.href = `mailto:viewings@skylineresidences.com?subject=${encodeURIComponent(
        `Floor plan request: ${data.name}`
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
