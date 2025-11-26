document.addEventListener("DOMContentLoaded", () => {
  const navButtons = document.querySelectorAll("[data-scroll]");
  const fadeInEls = document.querySelectorAll(".fade-in-up");
  const yearSpan = document.getElementById("year");
  const form = document.getElementById("contact-form");
  const formMessage = document.getElementById("form-message");
  const submitText = document.getElementById("submit-text");
  const submitSpinner = document.getElementById("submit-spinner");

  // Year in footer
  if (yearSpan) {
    yearSpan.textContent = new Date().getFullYear();
  }

  // Smooth scroll for nav + CTA buttons
  navButtons.forEach((btn) => {
    btn.addEventListener("click", (e) => {
      const targetId = btn.getAttribute("data-scroll");
      if (!targetId) return;
      const targetEl = document.querySelector(targetId);
      if (!targetEl) return;

      e.preventDefault();
      const top = targetEl.getBoundingClientRect().top + window.scrollY - 80;
      window.scrollTo({ top, behavior: "smooth" });
    });
  });

  // IntersectionObserver for fade-in animations
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.15 }
    );

    fadeInEls.forEach((el) => observer.observe(el));
  } else {
    // Fallback: show everything
    fadeInEls.forEach((el) => el.classList.add("visible"));
  }

  // Contact form submit
  if (form) {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();

      // Reset message
      formMessage.className =
        "hidden text-sm rounded-xl px-4 py-3 border";
      formMessage.textContent = "";

      // Disable button + show spinner
      form.querySelector("button[type='submit']").disabled = true;
      submitText.textContent = "Sending...";
      submitSpinner.classList.remove("hidden");

      const formData = new FormData(form);
      const data = Object.fromEntries(formData.entries());

      try {
        const res = await fetch("/submit", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        });

        const result = await res.json();

        formMessage.classList.remove("hidden");
        if (result.success) {
          formMessage.textContent = result.message || "Your message has been sent!";
          formMessage.classList.add(
            "bg-emerald-500/10",
            "border-emerald-400/50",
            "text-emerald-200"
          );
          form.reset();
        } else {
          formMessage.textContent =
            result.message || "Something went wrong. Please try again.";
          formMessage.classList.add(
            "bg-rose-500/10",
            "border-rose-400/50",
            "text-rose-200"
          );
        }
      } catch (err) {
        console.error("Form submit error:", err);
        formMessage.classList.remove("hidden");
        formMessage.textContent =
          "Network error. Please check your connection and try again.";
        formMessage.classList.add(
          "bg-rose-500/10",
          "border-rose-400/50",
          "text-rose-200"
        );
      } finally {
        form.querySelector("button[type='submit']").disabled = false;
        submitText.textContent = "Send inquiry";
        submitSpinner.classList.add("hidden");
      }
    });
  }
});
