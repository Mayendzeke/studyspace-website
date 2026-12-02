(() => {
  const splash = document.getElementById("splash");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const hideSplash = () => window.setTimeout(() => {
    const finishSplash = () => {
      splash?.classList.add("hide");
      document.body.classList.add("splash-dismissed");
    };
    if (!splash || reducedMotion || typeof document.startViewTransition !== "function") {
      finishSplash();
      return;
    }
    try {
      document.startViewTransition(finishSplash);
    } catch {
      finishSplash();
    }
  }, reducedMotion ? 80 : 3200);
  if (sessionStorage.getItem("studyspace-welcomed")) hideSplash();
  else { hideSplash(); sessionStorage.setItem("studyspace-welcomed", "1"); }

  const menuToggle = document.getElementById("menuToggle");
  const mobileNav = document.getElementById("mobileNav");
  menuToggle?.addEventListener("click", () => {
    const open = mobileNav.classList.toggle("open");
    menuToggle.setAttribute("aria-expanded", String(open));
    menuToggle.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
  });
  mobileNav?.querySelectorAll("a").forEach(link => link.addEventListener("click", () => {
    mobileNav.classList.remove("open");
    menuToggle?.setAttribute("aria-expanded", "false");
  }));

  const observer = new IntersectionObserver(entries => entries.forEach(entry => {
    if (entry.isIntersecting) { entry.target.classList.add("is-visible"); observer.unobserve(entry.target); }
  }), {threshold: .12});
  document.querySelectorAll(".reveal").forEach(el => observer.observe(el));

  const backTop = document.getElementById("backTop");
  const updateScroll = () => backTop?.classList.toggle("visible", window.scrollY > 550);
  window.addEventListener("scroll", updateScroll, {passive:true});
  updateScroll();
  backTop?.addEventListener("click", () => window.scrollTo({top:0,behavior:reducedMotion?"auto":"smooth"}));
  document.getElementById("year").textContent = new Date().getFullYear();

  const glow = document.getElementById("cursorGlow");
  if (glow && window.matchMedia("(hover:hover) and (pointer:fine)").matches && !reducedMotion) {
    document.addEventListener("pointermove", event => {
      glow.style.left = event.clientX + "px";
      glow.style.top = event.clientY + "px";
      glow.style.opacity = ".9";
    }, {passive:true});
    document.addEventListener("pointerleave", () => glow.style.opacity = "0");
  }

  document.querySelectorAll(".feature-card,.service-card,.contact-link,.button").forEach(el => {
    el.addEventListener("pointermove", event => {
      if (event.pointerType === "touch" || reducedMotion) return;
      const rect = el.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - .5;
      const y = (event.clientY - rect.top) / rect.height - .5;
      el.style.setProperty("--shine-x", (x * 30) + "px");
      el.style.setProperty("--shine-y", (y * 30) + "px");
    }, {passive:true});
  });
})();
  const contactForm = document.getElementById("contactForm");
  contactForm?.addEventListener("submit", event => {
    event.preventDefault();
    if (!contactForm.reportValidity()) return;
    const data = new FormData(contactForm);
    const subject = encodeURIComponent("Study Space website enquiry — " + data.get("role"));
    const body = encodeURIComponent(
      "Name: " + data.get("name") + "\nEmail: " + data.get("email") +
      "\nRole: " + data.get("role") + "\n\n" + data.get("message")
    );
    window.location.href = "mailto:ayandaagustozwane@gmail.com?subject=" + subject + "&body=" + body;
  });


/* Scroll progress, gentle card depth and network recovery feedback. */
(() => {
  const progress = document.getElementById("scrollProgress");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const updateProgress = () => {
    if (!progress) return;
    const scrollable = document.documentElement.scrollHeight - window.innerHeight;
    const percent = scrollable > 0 ? Math.min(100, Math.max(0, window.scrollY / scrollable * 100)) : 0;
    progress.style.width = percent + "%";
  };
  window.addEventListener("scroll", updateProgress, { passive: true });
  window.addEventListener("resize", updateProgress, { passive: true });
  updateProgress();

  if (!reducedMotion && window.matchMedia("(hover:hover) and (pointer:fine)").matches) {
    document.querySelectorAll(".feature-card,.service-card,.price-card,.testimonial-card").forEach(card => {
      card.addEventListener("pointermove", event => {
        if (event.pointerType === "touch") return;
        const bounds = card.getBoundingClientRect();
        const x = (event.clientX - bounds.left) / bounds.width - .5;
        const y = (event.clientY - bounds.top) / bounds.height - .5;
        card.style.transform = "perspective(950px) rotateX(" + (y * -4) + "deg) rotateY(" + (x * 4) + "deg) translateY(-3px)";
      }, { passive: true });
      card.addEventListener("pointerleave", () => { card.style.transform = ""; });
    });
  }

  const status = document.getElementById("connectionStatus");
  let recoveryTimer;
  const showConnection = online => {
    if (!status) return;
    window.clearTimeout(recoveryTimer);
    status.className = online ? "is-visible is-online" : "is-visible is-offline";
    status.innerHTML = online
      ? '<span class="connection-symbol" aria-hidden="true">✓</span><span><strong>Back online. Nice comeback!</strong><small>Your connection is back. You can keep exploring.</small></span>'
      : '<span class="connection-symbol" aria-hidden="true">⌁</span><span><strong>Connection lost — tiny study break.</strong><small>The internet stepped out. Reconnect to continue using online features.</small></span>';
    status.setAttribute("aria-live", "polite");
    if (online) recoveryTimer = window.setTimeout(() => { status.className = ""; }, 3800);
  };
  window.addEventListener("offline", () => showConnection(false));
  window.addEventListener("online", () => showConnection(true));
  if (!navigator.onLine) showConnection(false);
})();


/* Privacy-first cookie preference controls. Optional tags must subscribe to this saved choice before loading. */
(() => {
  const key = "studyspace-website-cookie-preferences-v1";
  const version = "1.0";
  const read = () => { try { const value = JSON.parse(localStorage.getItem(key) || "null"); return value && value.version === version ? value : null; } catch { return null; } };
  let root;
  const save = (analytics, marketing) => {
    const value = { necessary: true, analytics, marketing, version, savedAt: new Date().toISOString() };
    try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* Essential site use remains available. */ }
    window.dispatchEvent(new CustomEvent("studyspace:consent-updated", { detail: value }));
    root?.remove();
  };
  const show = (openPreferences = false) => {
    root?.remove();
    root = document.createElement("section");
    root.className = "cookie-banner";
    root.setAttribute("aria-label", "Cookie and local storage choices");
    root.innerHTML = `
      <div class="cookie-banner-copy"><span class="cookie-shield" aria-hidden="true">✓</span><div><strong>Your privacy choices</strong><p>Essential storage supports sign-in, security and site functionality. Optional analytics and marketing storage remain off unless you choose to allow them. This choice is separate from any parent or guardian approval.</p><a href="./cookies.html">Read the Cookie &amp; Local Storage Policy</a></div></div>
      <div class="cookie-preferences" ${openPreferences ? "" : "hidden"}>
        <label><input type="checkbox" checked disabled> <span><b>Essential</b><small>Required for core site functionality.</small></span></label>
        <label><input id="cookieAnalytics" type="checkbox"> <span><b>Analytics</b><small>Optional usage measurement. No provider is enabled by this control alone.</small></span></label>
        <label><input id="cookieMarketing" type="checkbox"> <span><b>Marketing</b><small>Optional marketing tags, if introduced.</small></span></label>
      </div>
      <div class="cookie-banner-actions">
        <button type="button" class="cookie-manage">Manage preferences</button>
        <button type="button" class="cookie-reject">Reject non-essential</button>
        <button type="button" class="cookie-accept">Accept all</button>
        <button type="button" class="cookie-save" hidden>Save choices</button>
      </div>`;
    document.body.append(root);
    const prefs = root.querySelector(".cookie-preferences");
    const manage = root.querySelector(".cookie-manage");
    const saveButton = root.querySelector(".cookie-save");
    manage.addEventListener("click", () => {
      const opening = prefs.hidden;
      prefs.hidden = !opening;
      saveButton.hidden = !opening;
      manage.textContent = opening ? "Hide preferences" : "Manage preferences";
      if (opening) root.querySelector("#cookieAnalytics").focus();
    });
    root.querySelector(".cookie-reject").addEventListener("click", () => save(false, false));
    root.querySelector(".cookie-accept").addEventListener("click", () => save(true, true));
    saveButton.addEventListener("click", () => save(root.querySelector("#cookieAnalytics").checked, root.querySelector("#cookieMarketing").checked));
  };
  if (!read()) show();
  document.getElementById("cookieSettingsLink")?.addEventListener("click", event => { event.preventDefault(); show(true); });
})();
