(() => {
  "use strict";
  const root = document.documentElement;
  const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  const desktopQuery = window.matchMedia("(min-width: 801px)");
  const motionButton = document.querySelector(".motion-toggle");
  let motionPreference = null;
  try {
    motionPreference = localStorage.getItem("leafprint-motion");
  } catch {
    /* Storage is optional. */
  }
  let reduced = motionQuery.matches || motionPreference === "reduced";
  const revealItems = [...document.querySelectorAll(".reveal")];
  let revealObserver;
  const applyMotion = () => {
    root.dataset.motion = reduced ? "reduced" : "full";
    motionButton.setAttribute("aria-pressed", String(reduced));
    motionButton.setAttribute("aria-label", reduced ? "Enable motion" : "Reduce motion");
    motionButton.title = reduced ? "Enable motion" : "Reduce motion";
    motionButton.querySelector(".motion-text").textContent = reduced ? "Motion off" : "Motion on";
    if (reduced) revealItems.forEach((item) => item.classList.add("is-visible"));
  };
  applyMotion();
  // Enhance only after observation is ready. Default content is always readable.
  if ("IntersectionObserver" in window) {
    revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: "0px 0px -20px 0px" },
    );
    revealItems.forEach((item) => revealObserver.observe(item));
    root.classList.add("motion-ready");
  }
  root.classList.add("enhanced");
  motionButton.addEventListener("click", () => {
    reduced = !reduced;
    motionPreference = reduced ? "reduced" : "full";
    try {
      localStorage.setItem("leafprint-motion", motionPreference);
    } catch {
      /* This session still works. */
    }
    applyMotion();
    scheduleUpdate();
  });
  motionQuery.addEventListener("change", (event) => {
    reduced = event.matches || motionPreference === "reduced";
    applyMotion();
    scheduleUpdate();
  });

  const menuButton = document.querySelector(".menu-toggle");
  const navigation = document.querySelector(".main-nav");
  const closeMenu = () => {
    navigation.classList.remove("is-open");
    menuButton.setAttribute("aria-expanded", "false");
    menuButton.setAttribute("aria-label", "Open menu");
  };
  menuButton.addEventListener("click", () => {
    const open = menuButton.getAttribute("aria-expanded") !== "true";
    navigation.classList.toggle("is-open", open);
    menuButton.setAttribute("aria-expanded", String(open));
    menuButton.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  });
  navigation.addEventListener("click", (event) => {
    if (event.target.closest("a")) closeMenu();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && navigation.classList.contains("is-open")) {
      closeMenu();
      menuButton.focus();
    }
  });
  document.addEventListener("click", (event) => {
    if (!event.target.closest(".site-header")) closeMenu();
  });
  desktopQuery.addEventListener("change", () => {
    closeMenu();
    scheduleUpdate();
  });

  const hero = document.querySelector(".hero");
  const story = document.querySelector(".story");
  const chapters = [...document.querySelectorAll(".chapter")];
  const stage = document.querySelector(".phone-stage");
  const slides = [...document.querySelectorAll(".screen-slide")];
  const stageLinks = [...document.querySelectorAll("[data-stage]")];
  let activeScreen = "";
  let framePending = false;
  const clamp = (number) => Math.max(0, Math.min(1, number));
  function updateScroll() {
    framePending = false;
    const viewport = window.innerHeight;
    const scrollMax = root.scrollHeight - viewport;
    root.style.setProperty(
      "--page-progress",
      scrollMax > 0 ? clamp(window.scrollY / scrollMax) : 0,
    );
    const heroRect = hero.getBoundingClientRect();
    if (heroRect.bottom > 0 && !reduced)
      hero.style.setProperty("--hero-shift", clamp(-heroRect.top / heroRect.height).toFixed(4));
    if (!desktopQuery.matches) return;
    const storyRect = story.getBoundingClientRect();
    if (storyRect.top > viewport || storyRect.bottom < 0) return;
    if (!reduced)
      story.style.setProperty(
        "--path-progress",
        clamp((viewport * 0.6 - storyRect.top) / storyRect.height).toFixed(4),
      );
    let nearest = chapters[0];
    let distance = Infinity;
    chapters.forEach((chapter) => {
      const rect = chapter.getBoundingClientRect();
      const delta = Math.abs(rect.top + rect.height / 2 - viewport / 2);
      if (delta < distance) {
        distance = delta;
        nearest = chapter;
      }
    });
    const screen = nearest.dataset.screen;
    if (activeScreen === screen) return;
    activeScreen = screen;
    stage.dataset.current = screen;
    slides.forEach((slide) => {
      const active = slide.dataset.phone === screen;
      slide.classList.toggle("is-active", active);
      slide.tabIndex = active ? 0 : -1;
      slide.setAttribute("aria-hidden", String(!active));
    });
    stageLinks.forEach((link) => {
      const active = link.dataset.stage === screen;
      link.classList.toggle("is-active", active);
      if (active) link.setAttribute("aria-current", "step");
      else link.removeAttribute("aria-current");
    });
  }
  function scheduleUpdate() {
    if (!framePending) {
      framePending = true;
      requestAnimationFrame(updateScroll);
    }
  }
  window.addEventListener("scroll", scheduleUpdate, { passive: true });
  window.addEventListener("resize", scheduleUpdate, { passive: true });
  window.addEventListener("pageshow", scheduleUpdate);
  scheduleUpdate();

  const screenshots = [
    {
      src: "/assets/discover.webp",
      title: "The strain atlas",
      alt: "Leafprint discovery: personal field guide, afternoon suggestions, and golden paths to favorites.",
    },
    {
      src: "/assets/journey.webp",
      title: "My Journey",
      alt: "A personal map of journaled strains with golden genetic connections and session counts.",
    },
    {
      src: "/assets/journal.webp",
      title: "Your journal",
      alt: "Recent journal entries, strain and effect filters, and the monthly session calendar.",
    },
    {
      src: "/assets/genetics.webp",
      title: "Genetics",
      alt: "The botanical lineage of Bubba Fett, showing parents and earlier genetic connections.",
    },
    {
      src: "/assets/compose.webp",
      title: "A page in your journey",
      alt: "The guided journal composer with a personal strain photo option and automatic draft saving.",
    },
  ];
  const dialog = document.querySelector(".gallery-dialog");
  const galleryImage = document.getElementById("gallery-image");
  let screenshotIndex = 0;
  let galleryTrigger;
  const renderScreenshot = () => {
    const item = screenshots[screenshotIndex];
    galleryImage.src = item.src;
    galleryImage.alt = item.alt;
    document.getElementById("gallery-caption").textContent = item.title + " / Leafprint 1.1.0";
    document.getElementById("gallery-count").textContent =
      `${screenshotIndex + 1} / ${screenshots.length}`;
  };
  const moveScreenshot = (delta) => {
    screenshotIndex = (screenshotIndex + delta + screenshots.length) % screenshots.length;
    renderScreenshot();
  };
  document.querySelectorAll("[data-gallery]").forEach((link) =>
    link.addEventListener("click", (event) => {
      if (
        typeof dialog.showModal !== "function" ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        event.altKey
      )
        return;
      event.preventDefault();
      galleryTrigger = link;
      screenshotIndex = Number(link.dataset.gallery);
      renderScreenshot();
      dialog.showModal();
      document.body.classList.add("modal-open");
    }),
  );
  dialog.querySelector(".gallery-close").addEventListener("click", () => dialog.close());
  dialog.querySelector(".gallery-prev").addEventListener("click", () => moveScreenshot(-1));
  dialog.querySelector(".gallery-next").addEventListener("click", () => moveScreenshot(1));
  dialog.addEventListener("keydown", (event) => {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      moveScreenshot(1);
    }
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      moveScreenshot(-1);
    }
  });
  dialog.addEventListener("click", (event) => {
    const rect = dialog.getBoundingClientRect();
    if (
      event.target === dialog &&
      (event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom)
    )
      dialog.close();
  });
  dialog.addEventListener("close", () => {
    document.body.classList.remove("modal-open");
    galleryTrigger?.focus({ preventScroll: true });
  });
})();
