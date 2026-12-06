(() => {
  const toggle = document.querySelector(".menu-toggle");
  const menu = document.querySelector(".mobile-menu");
  if (toggle && menu) {
    toggle.setAttribute("aria-controls", "mobile-menu");
    menu.id = "mobile-menu";
    const closeMenu = () => {
      menu.classList.remove("open");
      toggle.setAttribute("aria-expanded", "false");
      toggle.setAttribute("aria-label", "Open navigation menu");
    };
    toggle.addEventListener("click", () => {
      const open = menu.classList.toggle("open");
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Close navigation menu" : "Open navigation menu");
    });
    menu.querySelectorAll("a").forEach((link) => link.addEventListener("click", closeMenu));
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && menu.classList.contains("open")) {
        closeMenu();
        toggle.focus();
      }
    });
  }

  const currentPath = window.location.pathname.replace(/\/$/, "") || "/";
  document.querySelectorAll(".navlinks a, .dropmenu a, .mobile-menu a").forEach((link) => {
    const path = new URL(link.href, window.location.origin).pathname.replace(/\/$/, "") || "/";
    if (path === currentPath) {
      link.setAttribute("aria-current", "page");
      const parentDropdown = link.closest(".dropdown");
      if (parentDropdown) parentDropdown.querySelector("summary")?.classList.add("current");
    }
  });

  document.querySelectorAll(".dropdown").forEach((dropdown) => {
    const summary = dropdown.querySelector("summary");
    summary?.addEventListener("keydown", (event) => {
      if (event.key === "Escape") dropdown.open = false;
    });
  });

  document.querySelectorAll(".email-form").forEach((form) => {
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (!form.reportValidity()) return;
      const button = form.querySelector('button[type="submit"]');
      const status = form.parentElement.querySelector(".form-status");
      const data = Object.fromEntries(new FormData(form).entries());
      if (status) { status.textContent = "Sending your enquiry…"; status.className = "form-status"; }
      if (button) { button.disabled = true; button.textContent = "Sending…"; }
      try {
        const response = await fetch("/api/contact", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data)
        });
        const result = await response.json().catch(() => ({}));
        if (!response.ok || !result.ok) throw new Error(result.error || "Unable to send your enquiry.");
        form.reset();
        if (status) {
          status.textContent = "Thank you. Your enquiry has been sent to the Sansthan’s email inbox.";
          status.classList.add("success");
        }
      } catch (error) {
        if (status) {
          status.textContent = error.message || "We could not send your enquiry. Please use WhatsApp or email us directly.";
          status.classList.add("error");
        }
      } finally {
        if (button) { button.disabled = false; button.textContent = "Send Enquiry by Email"; }
      }
    });
  });
})();