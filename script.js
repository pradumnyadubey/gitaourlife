(() => {
  const toggle = document.querySelector(".menu-toggle");
  const menu = document.querySelector(".mobile-menu");
  if (toggle && menu) {
    toggle.setAttribute("aria-controls", "mobile-menu");
    menu.id = "mobile-menu";
    const closeMenu = () => {
      menu.classList.remove("open");
      toggle.setAttribute("aria-expanded", "false");
      toggle.setAttribute("aria-label", document.documentElement.lang.startsWith("hi") ? "मेन्यू खोलें" : "Open navigation menu");
    };
    toggle.addEventListener("click", () => {
      const open = menu.classList.toggle("open");
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? (document.documentElement.lang.startsWith("hi") ? "मेन्यू बंद करें" : "Close navigation menu") : (document.documentElement.lang.startsWith("hi") ? "मेन्यू खोलें" : "Open navigation menu"));
    });
    menu.querySelectorAll("a").forEach((link) => link.addEventListener("click", closeMenu));
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && menu.classList.contains("open")) { closeMenu(); toggle.focus(); }
    });
  }
  const currentPath = window.location.pathname.replace(/\/$/, "") || "/";
  document.querySelectorAll(".navlinks a, .dropmenu a, .mobile-menu a").forEach((link) => {
    const path = new URL(link.href, window.location.origin).pathname.replace(/\/$/, "") || "/";
    if (path === currentPath) {
      link.setAttribute("aria-current", "page");
      const dropdown = link.closest(".dropdown");
      if (dropdown) dropdown.querySelector("summary")?.classList.add("current");
      const mobileGroup = link.closest(".mobile-group");
      if (mobileGroup) { mobileGroup.open = true; mobileGroup.querySelector("summary")?.classList.add("current"); }
    }
  });
  document.querySelectorAll(".dropdown summary, .mobile-group summary").forEach((summary) => {
    summary.addEventListener("keydown", (event) => { if (event.key === "Escape") summary.parentElement.open = false; });
  });
  document.querySelectorAll(".email-form").forEach((form) => {
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (!form.reportValidity()) return;
      if (form.querySelector('[name="consent"]') && !form.querySelector('[name="consent"]').checked) return;
      const button = form.querySelector('button[type="submit"]');
      const idleLabel = button?.textContent.trim() || "Send Enquiry by Email";
      const status = form.parentElement.querySelector(".form-status");
      const data = Object.fromEntries(new FormData(form).entries());
      if (status) { status.textContent = document.documentElement.lang.startsWith("hi") ? "आपकी पूछताछ भेजी जा रही है…" : "Sending your enquiry…"; status.className = "form-status"; }
      if (button) { button.disabled = true; button.textContent = document.documentElement.lang.startsWith("hi") ? "भेज रहे हैं…" : "Sending…"; }
      try {
        const response = await fetch("/api/contact", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
        const result = await response.json().catch(() => ({}));
        if (!response.ok || !result.ok) throw new Error(result.error || (document.documentElement.lang.startsWith("hi") ? "पूछताछ भेजी नहीं जा सकी।" : "Unable to send your enquiry."));
        const wasYatra = data.source === "braj-yatra-interest";
        form.reset();
        if (status) {
          status.textContent = result.notificationSent === false ? (document.documentElement.lang.startsWith("hi") ? "आपकी पूछताछ सुरक्षित रूप से दर्ज हो गई है, लेकिन ईमेल सूचना नहीं भेजी जा सकी। कृपया तत्काल उत्तर के लिए WhatsApp या फ़ोन से संपर्क करें।" : "Your enquiry was recorded, but the email notification could not be sent. Please contact RVSS by WhatsApp or phone if you need an immediate response.") : (document.documentElement.lang.startsWith("hi") ? "धन्यवाद। आपकी पूछताछ संस्थान को ईमेल कर दी गई है और सुरक्षित रूप से दर्ज की गई है।" : "Thank you. Your enquiry has been emailed to the Sansthan and securely recorded.");
          status.classList.add("success");
          if (wasYatra) { const link = document.createElement("a"); link.href = "https://wa.me/919619099639?text=" + encodeURIComponent("Namaste, I have submitted my interest in the next Braj Yatra. My reference is " + (result.reference || "pending") + ". Please share updates when dates are confirmed."); link.target = "_blank"; link.rel = "noopener noreferrer"; link.textContent = document.documentElement.lang.startsWith("hi") ? "व्हाट्सऐप पर भी संदेश भेजें" : "Also send a WhatsApp message"; link.className = "btn secondary"; status.append(document.createElement("br"), link); }
        }
      } catch (error) {
        if (status) {
          status.textContent = error.message || (document.documentElement.lang.startsWith("hi") ? "ईमेल नहीं भेजा जा सका। कृपया व्हाट्सऐप या सीधे ईमेल से संपर्क करें।" : "We could not send your enquiry. Please use WhatsApp or email us directly.");
          status.classList.add("error");
        }
      } finally { if (button) { button.disabled = false; button.textContent = idleLabel; } }
    });
  });
})();