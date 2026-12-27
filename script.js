/* Study Space public website behaviour. Plain JavaScript, no dependencies. */
(() => {
  "use strict";
  const doc = document;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let updateNav = () => {}; // replaced once the navigation is wired up below

  /* ---------- Welcome splash: pencil-drawn logo flies into the header ---------- */
  const splash = doc.getElementById("splash");
  let welcomedBefore = false;
  try { welcomedBefore = Boolean(sessionStorage.getItem("studyspace-welcomed")); } catch { /* storage blocked */ }
  const finishSplash = () => {
    splash?.classList.add("hide");
    doc.body.classList.add("splash-dismissed");
  };
  const hideSplash = delay => window.setTimeout(() => {
    if (!splash || reducedMotion || typeof doc.startViewTransition !== "function") { finishSplash(); return; }
    try { doc.startViewTransition(finishSplash); } catch { finishSplash(); }
  }, delay);
  hideSplash(reducedMotion ? 50 : (welcomedBefore ? 240 : 2650));
  try { sessionStorage.setItem("studyspace-welcomed", "1"); } catch { /* storage blocked */ }

  /* ---------- Lightweight image skeletons for large product screenshots ---------- */
  const setupImageSkeletons = () => {
    doc.querySelectorAll("img").forEach(img => {
      const declaredWidth = Number(img.getAttribute("width")) || img.width || 0;
      if (declaredWidth < 280 || img.closest(".brand-mark") || img.matches("[src$='.svg']")) return;

      const markReady = () => {
        img.classList.remove("media-pending", "media-error");
        img.classList.add("media-ready");
      };
      const markFailed = () => {
        img.classList.remove("media-pending", "media-ready");
        img.classList.add("media-error");
      };

      if (img.naturalWidth > 0) {
        markReady();
        return;
      }
      img.classList.add("media-pending");
      img.addEventListener("load", markReady, { once: true });
      img.addEventListener("error", markFailed, { once: true });
      if (img.complete && img.loading !== "lazy" && img.currentSrc) markFailed();
    });
  };
  setupImageSkeletons();

  /* ---------- Mobile navigation drawer ---------- */
  const header = doc.querySelector(".site-header");
  const menuToggle = doc.getElementById("menuToggle");
  const mobileNav = doc.getElementById("mobileNav");
  const drawerLinks = () => [...(mobileNav?.querySelectorAll("a[href]") ?? [])];
  const syncDrawerFocus = open => {
    drawerLinks().forEach(link => {
      link.setAttribute("tabindex", open ? "0" : "-1");
      // Set the link state directly so inherited hidden state cannot block
      // keyboard focus during the drawer's fade-in transition.
      link.style.visibility = open ? "visible" : "hidden";
    });
  };
  const setMenu = (open, returnFocus = false) => {
    if (!menuToggle || !mobileNav) return;
    mobileNav.classList.toggle("open", open);
    doc.body.classList.toggle("nav-open", open);
    menuToggle.setAttribute("aria-expanded", String(open));
    menuToggle.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
    syncDrawerFocus(open);
    if (!open && returnFocus) {
      menuToggle.focus({ preventScroll: true });
    }
  };
  menuToggle?.addEventListener("click", () => {
    const opening = !mobileNav.classList.contains("open");
    setMenu(opening, !opening);
  });
  mobileNav?.querySelectorAll("a").forEach(link => link.addEventListener("click", () => setMenu(false, true)));
  syncDrawerFocus(false);
  window.addEventListener("keydown", event => {
    if (!mobileNav?.classList.contains("open")) return;
    if (event.key === "Escape") {
      event.preventDefault();
      setMenu(false, true);
      return;
    }
    if (event.key !== "Tab") return;
    const links = drawerLinks();
    const first = links[0];
    const last = links[links.length - 1];
    if (!first || !last) {
      event.preventDefault();
      menuToggle?.focus({ preventScroll: true });
    } else if (doc.activeElement === menuToggle) {
      // Explicitly enter the fixed drawer from its toggle; transformed panels
      // do not always participate in native tab order consistently.
      event.preventDefault();
      (event.shiftKey ? last : first).focus({ preventScroll: true });
    } else if (event.shiftKey && doc.activeElement === first) {
      event.preventDefault();
      last.focus({ preventScroll: true });
    } else if (!event.shiftKey && doc.activeElement === last) {
      event.preventDefault();
      first.focus({ preventScroll: true });
    }
  }, true);
  window.matchMedia("(min-width: 1201px)").addEventListener("change", event => {
    if (event.matches) {
      setMenu(false);
      doc.querySelector(".desktop-nav a")?.focus({ preventScroll: true });
    }
  });

  /* ---------- Accessible tabs (product showcase and audience switcher) ---------- */
  const initTabs = root => {
    const tabs = [...root.querySelectorAll('[role="tab"]')];
    const select = (tab, focus) => {
      tabs.forEach(t => {
        const on = t === tab;
        t.setAttribute("aria-selected", String(on));
        t.tabIndex = on ? 0 : -1;
        const panel = doc.getElementById(t.getAttribute("aria-controls"));
        if (panel) panel.hidden = !on;
      });
      if (focus) tab.focus();
      updateNav();
    };
    tabs.forEach((tab, index) => {
      tab.addEventListener("click", () => select(tab, false));
      tab.addEventListener("keydown", event => {
        const keys = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
        if (event.key in keys) {
          event.preventDefault();
          select(tabs[(index + keys[event.key] + tabs.length) % tabs.length], true);
        } else if (event.key === "Home") { event.preventDefault(); select(tabs[0], true); }
        else if (event.key === "End") { event.preventDefault(); select(tabs[tabs.length - 1], true); }
      });
    });
    root.selectTab = select;
    root.tabs = tabs;
  };
  doc.querySelectorAll("[data-tabs]").forEach(initTabs);

  // Deep links such as #parents or #teachers open the matching audience tab.
  const audience = doc.querySelector("[data-hash-tabs]");
  const openAudience = key => {
    const tab = audience?.tabs.find(t => t.getAttribute("aria-controls") === key);
    if (tab) audience.selectTab(tab, false);
    return Boolean(tab);
  };
  const handleHash = () => {
    const key = decodeURIComponent(location.hash.slice(1));
    if (key && openAudience(key)) doc.getElementById("audiences")?.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth" });
  };
  window.addEventListener("hashchange", handleHash);
  handleHash();
  doc.querySelectorAll("[data-audience]").forEach(link => link.addEventListener("click", () => openAudience(link.dataset.audience)));

  /* ---------- Header state, scroll progress, back to top ---------- */
  const progress = doc.getElementById("scrollProgress");
  const backTop = doc.getElementById("backTop");
  let ticking = false;
  const onScroll = () => {
    ticking = false;
    const y = window.scrollY;
    header?.classList.toggle("is-scrolled", y > 24);
    updateNav();
    backTop?.classList.toggle("visible", y > 650);
    if (progress) {
      const scrollable = doc.documentElement.scrollHeight - window.innerHeight;
      progress.style.width = (scrollable > 0 ? Math.min(100, Math.max(0, y / scrollable * 100)) : 0) + "%";
    }
  };
  const requestScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } };
  window.addEventListener("scroll", requestScroll, { passive: true });
  window.addEventListener("resize", requestScroll, { passive: true });
  onScroll();
  backTop?.addEventListener("click", () => window.scrollTo({ top: 0, behavior: reducedMotion ? "auto" : "smooth" }));
  const year = doc.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();

  /* ---------- Current section in the navigation ---------- */
  const navLinks = [...doc.querySelectorAll(".desktop-nav a")];
  const sections = [...doc.querySelectorAll("main > section[id]")];
  const audienceKey = () => audience?.tabs.find(t => t.getAttribute("aria-selected") === "true")?.getAttribute("aria-controls");
  updateNav = () => {
    const line = window.innerHeight * .4;
    const current = sections.find(s => { const r = s.getBoundingClientRect(); return r.top <= line && r.bottom > line; });
    navLinks.forEach(a => {
      const match = current && a.getAttribute("href") === "#" + current.id && (!a.dataset.audience || a.dataset.audience === audienceKey());
      if (match) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
    });
  };
  updateNav();

  /* ---------- Light scroll reveals (only for content below the fold) ---------- */
  if (!reducedMotion && "IntersectionObserver" in window) {
    const reveal = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) { entry.target.classList.add("is-visible"); reveal.unobserve(entry.target); }
    }), { threshold: .12, rootMargin: "0px 0px -6% 0px" });
    doc.querySelectorAll(".section-head,.showcase,.service-card,.steps li,.chat,.mia-copy,.pathway,.audience,.testimonial,.review-invite,.price-card,.payment,.cta-card,.about-grid>*,.faq-list,.contact-links,.contact-form")
      .forEach(el => {
        if (el.getBoundingClientRect().top < window.innerHeight) return;
        el.classList.add("reveal");
        reveal.observe(el);
        // Free the element for hover and tilt transforms once its entrance has played.
        el.addEventListener("transitionend", event => {
          if (event.propertyName === "transform") el.classList.remove("reveal", "is-visible");
        });
      });
  }

  /* Pointer tracking and card depth are throttled to one update per animation frame. */

  /* ---------- Efficient pointer depth: one animation-frame update per visual layer ---------- */
  if (!reducedMotion) {
    doc.querySelectorAll(".glass,.glass-strong").forEach(el => {
      let frame = 0;
      let point = null;
      el.addEventListener("pointermove", event => {
        point = { x: event.clientX, y: event.clientY };
        if (frame) return;
        frame = requestAnimationFrame(() => {
          frame = 0;
          if (!point) return;
          const rect = el.getBoundingClientRect();
          el.style.setProperty("--mx", (point.x - rect.left) + "px");
          el.style.setProperty("--my", (point.y - rect.top) + "px");
        });
      }, { passive: true });
    });

    const glow = doc.getElementById("cursorGlow");
    if (glow) {
      let glowFrame = 0;
      let pointer = null;
      doc.addEventListener("pointermove", event => {
        if (event.pointerType === "touch") return;
        pointer = { x: event.clientX, y: event.clientY };
        if (glowFrame) return;
        glowFrame = requestAnimationFrame(() => {
          glowFrame = 0;
          if (!pointer) return;
          glow.style.transform = "translate3d(" + pointer.x + "px," + pointer.y + "px,0) translate3d(-50%,-50%,0)";
          glow.style.opacity = ".9";
        });
      }, { passive: true });
      doc.documentElement.addEventListener("pointerleave", () => {
        pointer = null;
        glow.style.opacity = "0";
      });
    }

    doc.querySelectorAll(".service-card,.price-card,.testimonial,.contact-link,.pathway").forEach(card => {
      let frame = 0;
      let point = null;
      card.addEventListener("pointermove", event => {
        if (event.pointerType === "touch") return;
        point = { x: event.clientX, y: event.clientY };
        if (frame) return;
        frame = requestAnimationFrame(() => {
          frame = 0;
          if (!point) return;
          const bounds = card.getBoundingClientRect();
          const x = (point.x - bounds.left) / bounds.width - .5;
          const y = (point.y - bounds.top) / bounds.height - .5;
          card.style.transform = "perspective(950px) rotateX(" + (y * -3.5).toFixed(2) + "deg) rotateY(" + (x * 3.5).toFixed(2) + "deg) translateY(-2px)";
        });
      }, { passive: true });
      card.addEventListener("pointerleave", () => {
        point = null;
        card.style.transform = "";
      });
    });
  }

  /* ---------- Contact form: prepares an email or WhatsApp message, stores nothing ---------- */
  const form = doc.getElementById("contactForm");
  const status = doc.getElementById("formStatus");
  const readForm = () => {
    if (!form.reportValidity()) return null;
    const data = new FormData(form);
    return {
      name: String(data.get("name") || "").trim(),
      email: String(data.get("email") || "").trim(),
      role: String(data.get("role") || ""),
      message: String(data.get("message") || "").trim()
    };
  };
  form?.addEventListener("submit", event => {
    event.preventDefault();
    const d = readForm();
    if (!d) return;
    const subject = encodeURIComponent("Study Space website enquiry — " + d.role);
    const body = encodeURIComponent("Name: " + d.name + "\nEmail: " + d.email + "\nRole: " + d.role + "\n\n" + d.message);
    if (status) status.textContent = "Opening your email app. If nothing happens, email ayandaagustozwane@gmail.com directly.";
    window.location.href = "mailto:ayandaagustozwane@gmail.com?subject=" + subject + "&body=" + body;
  });
  doc.getElementById("contactWhatsApp")?.addEventListener("click", () => {
    const d = readForm();
    if (!d) return;
    const text = "Hello Study Space, I am a " + d.role.toLowerCase() + ".\nName: " + d.name + "\n\n" + d.message;
    if (status) status.textContent = "Opening WhatsApp. Press Send there to deliver your message.";
    window.open("https://wa.me/26879940955?text=" + encodeURIComponent(text), "_blank", "noopener");
  });

  /* ---------- Connection status ---------- */
  const banner = doc.getElementById("connectionStatus");
  let recoveryTimer;
  const showConnection = online => {
    if (!banner) return;
    window.clearTimeout(recoveryTimer);
    banner.className = online ? "is-visible is-online" : "is-visible is-offline";
    banner.innerHTML = online
      ? '<span class="connection-symbol" aria-hidden="true">✓</span><span><strong>Back online.</strong><small>Your connection is back. You can keep exploring.</small></span>'
      : '<span class="connection-symbol" aria-hidden="true">!</span><span><strong>Connection lost.</strong><small>Reconnect to use online features. Pages you have already opened stay available.</small></span>';
    if (online) recoveryTimer = window.setTimeout(() => { banner.className = ""; }, 3800);
  };
  window.addEventListener("offline", () => showConnection(false));
  window.addEventListener("online", () => showConnection(true));
  if (!navigator.onLine) showConnection(false);
})();


/* Privacy choices are recorded locally; no optional analytics or marketing tags are loaded. */
(() => {
  const key = "studyspace-website-privacy-choices-v1";
  const dialog = document.getElementById("privacyChoices");
  const open = document.getElementById("privacySettingsLink");
  const analytics = document.getElementById("websiteAnalyticsChoice");
  const marketing = document.getElementById("websiteMarketingChoice");
  const read = () => {
    try {
      const saved = JSON.parse(localStorage.getItem(key) || "null");
      return saved && saved.version === 1 ? saved : null;
    } catch { return null; }
  };
  const write = (allowAnalytics, allowMarketing) => {
    const choice = { essential: true, analytics: allowAnalytics, marketing: allowMarketing, version: 1, savedAt: new Date().toISOString() };
    try { localStorage.setItem(key, JSON.stringify(choice)); } catch { /* Site remains usable without saved preferences. */ }
    window.dispatchEvent(new CustomEvent("studyspace:privacy-choice-updated", { detail: choice }));
    dialog?.close();
  };
  const saved = read();
  if (saved && analytics && marketing) {
    analytics.checked = Boolean(saved.analytics);
    marketing.checked = Boolean(saved.marketing);
  }
  open?.addEventListener("click", event => {
    event.preventDefault();
    const current = read();
    if (analytics && marketing) {
      analytics.checked = Boolean(current?.analytics);
      marketing.checked = Boolean(current?.marketing);
    }
    if (dialog?.showModal) dialog.showModal();
  });
  document.getElementById("privacySave")?.addEventListener("click", () => write(Boolean(analytics?.checked), Boolean(marketing?.checked)));
  document.getElementById("privacyReject")?.addEventListener("click", () => write(false, false));
})();
