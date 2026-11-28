/* =========================================================
   Olivia Roberts Portfolio - script.js
   1. Settings (EmailJS keys)
   2. Contact form (validation + send to email)
   3. Active menu link while scrolling
   4. Scroll reveal animation
   ========================================================= */

document.addEventListener("DOMContentLoaded", function () {
  /* =========================================================
     >>>>>  ONLY CHANGE THESE 3 LINES  <<<<<
     Copy each value from emailjs.com and paste it between
     the quotes. Do not delete the quotes or the commas.

     PUBLIC_KEY  -> emailjs.com > Account > General
     SERVICE_ID  -> emailjs.com > Email Services (service_xxxxxxx)
     TEMPLATE_ID -> emailjs.com > Email Templates (template_xxxxxxx)
     ========================================================= */
  const CONFIG = {
    PUBLIC_KEY: "B23mSh-hFvfFe_4n0",
    SERVICE_ID: "service_br1856f",
    TEMPLATE_ID: "template_7b5c04s",
    MAX_MESSAGE: 500, // max characters in the message box
    COOLDOWN_SEC: 30, // wait time between two sends (stops spam)
  };

  /* ---------------------------------------------------------
     2. CONTACT FORM
     --------------------------------------------------------- */
  const form = document.getElementById("contact-form");
  const sendBtn = document.getElementById("send-btn");
  const statusBox = document.getElementById("form-status");

  if (form) {
    // Start EmailJS (only if its script loaded)
    if (typeof emailjs !== "undefined") {
      emailjs.init({ publicKey: CONFIG.PUBLIC_KEY });
    }

    // The fields and their rules
    const fields = {
      from_name: {
        el: form.elements["from_name"],
        check: function (v) {
          if (v.length < 2) return "Please enter your full name.";
          return "";
        },
      },
      from_email: {
        el: form.elements["from_email"],
        check: function (v) {
          const ok = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
          return ok ? "" : "Please enter a valid email address.";
        },
      },
      phone: {
        el: form.elements["phone"],
        check: function (v) {
          if (v === "") return ""; // phone is optional
          const ok = /^[+]?[0-9\s\-()]{7,16}$/.test(v);
          return ok ? "" : "Please enter a valid phone number.";
        },
      },
      subject: {
        el: form.elements["subject"],
        check: function (v) {
          if (v.length < 3) return "Please enter a subject.";
          return "";
        },
      },
      message: {
        el: form.elements["message"],
        check: function (v) {
          if (v.length < 10) return "Message must be at least 10 characters.";
          return "";
        },
      },
    };

    // --- Create a small red error text under every field ---
    Object.keys(fields).forEach(function (key) {
      const field = fields[key];
      if (!field.el) return;

      const err = document.createElement("small");
      err.className = "field-error";
      field.el.insertAdjacentElement("afterend", err);
      field.errorEl = err;

      // check when the user leaves the box
      field.el.addEventListener("blur", function () {
        validateField(field);
      });

      // while typing, remove the error as soon as it becomes correct
      field.el.addEventListener("input", function () {
        if (field.el.classList.contains("invalid")) validateField(field);
      });
    });

    function validateField(field) {
      const message = field.check(field.el.value.trim());
      field.errorEl.textContent = message;
      field.el.classList.toggle("invalid", message !== "");
      return message === "";
    }

    function validateAll() {
      let allGood = true;
      let firstBad = null;
      Object.keys(fields).forEach(function (key) {
        const field = fields[key];
        if (!field.el) return;
        if (!validateField(field)) {
          allGood = false;
          if (!firstBad) firstBad = field.el;
        }
      });
      if (firstBad) firstBad.focus();
      return allGood;
    }

    // --- Character counter for the message box ---
    const msgBox = fields.message.el;
    let counter = null;
    if (msgBox) {
      msgBox.setAttribute("maxlength", CONFIG.MAX_MESSAGE);
      counter = document.createElement("small");
      counter.className = "char-counter";
      counter.textContent = "0 / " + CONFIG.MAX_MESSAGE;
      msgBox.insertAdjacentElement("afterend", counter);

      msgBox.addEventListener("input", function () {
        counter.textContent = msgBox.value.length + " / " + CONFIG.MAX_MESSAGE;
      });
    }

    // --- Hidden "honeypot" field: real people never see it, bots fill it ---
    const trap = document.createElement("input");
    trap.type = "text";
    trap.name = "website";
    trap.tabIndex = -1;
    trap.autocomplete = "off";
    trap.setAttribute("aria-hidden", "true");
    trap.className = "hp-field";
    form.appendChild(trap);

    // --- Helpers ---
    function showStatus(text, type) {
      if (!statusBox) return;
      statusBox.textContent = text;
      statusBox.className = type || "";
    }

    function setSending(isSending) {
      if (!sendBtn) return;
      sendBtn.disabled = isSending;
      sendBtn.textContent = isSending ? "Sending..." : "Send Message";
    }

    // cooldown stored in the browser (wrapped in try/catch for safety)
    function secondsLeft() {
      try {
        const last = Number(localStorage.getItem("lastSend") || 0);
        const passed = (Date.now() - last) / 1000;
        return Math.max(0, Math.ceil(CONFIG.COOLDOWN_SEC - passed));
      } catch (e) {
        return 0;
      }
    }

    function saveSendTime() {
      try {
        localStorage.setItem("lastSend", String(Date.now()));
      } catch (e) {}
    }

    // --- Submit ---
    form.addEventListener("submit", function (e) {
      e.preventDefault(); // stop the page reloading
      showStatus("", "");

      // bots: silently pretend it worked
      if (trap.value !== "") {
        form.reset();
        showStatus("Message sent! Thank you.", "success");
        return;
      }

      // is EmailJS available?
      if (typeof emailjs === "undefined") {
        showStatus(
          "Email service did not load. Check your internet and refresh the page.",
          "error",
        );
        return;
      }

      // are the keys still the placeholders?
      if (
        CONFIG.PUBLIC_KEY.indexOf("YOUR_") === 0 ||
        CONFIG.SERVICE_ID.indexOf("YOUR_") === 0 ||
        CONFIG.TEMPLATE_ID.indexOf("YOUR_") === 0
      ) {
        showStatus(
          "Setup missing: add your EmailJS keys at the top of script.js.",
          "error",
        );
        return;
      }

      // too soon after the last message?
      const wait = secondsLeft();
      if (wait > 0) {
        showStatus(
          "Please wait " + wait + " seconds before sending another message.",
          "error",
        );
        return;
      }

      // are all fields correct?
      if (!validateAll()) {
        showStatus("Please fix the highlighted fields.", "error");
        return;
      }

      // build the data that goes to your EmailJS template
      const params = {
        from_name: fields.from_name.el.value.trim(),
        from_email: fields.from_email.el.value.trim(),
        phone: fields.phone.el.value.trim() || "Not provided",
        subject: fields.subject.el.value.trim(),
        message: fields.message.el.value.trim(),
      };

      setSending(true);

      emailjs
        .send(CONFIG.SERVICE_ID, CONFIG.TEMPLATE_ID, params)
        .then(function () {
          saveSendTime();
          form.reset();
          if (counter) counter.textContent = "0 / " + CONFIG.MAX_MESSAGE;
          showStatus("Message sent! Thank you, I will reply soon.", "success");
        })
        .catch(function (error) {
          console.error("EmailJS error:", error);
          const reason =
            error && (error.text || error.message)
              ? error.text || error.message
              : "Unknown error";
          showStatus(
            "Sorry, the message was not sent (" + reason + ").",
            "error",
          );
        })
        .finally(function () {
          setSending(false);
        });
    });
  }

  /* ---------------------------------------------------------
     3. ACTIVE MENU LINK WHILE SCROLLING
     --------------------------------------------------------- */
  const sections = document.querySelectorAll("section[id]");
  const navLinks = document.querySelectorAll(".navbar a");

  if ("IntersectionObserver" in window && sections.length) {
    const navObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            navLinks.forEach(function (link) {
              link.classList.toggle(
                "active",
                link.getAttribute("href") === "#" + entry.target.id,
              );
            });
          }
        });
      },
      { rootMargin: "-45% 0px -45% 0px" },
    );

    sections.forEach(function (section) {
      navObserver.observe(section);
    });
  }

  /* ---------------------------------------------------------
     4. SCROLL REVEAL ANIMATION
     --------------------------------------------------------- */
  const reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;
  const revealItems = document.querySelectorAll(
    ".home-content, .home-img, .about-img, .about-content, .heading, .service-box, .contact-form",
  );

  if ("IntersectionObserver" in window && !reduceMotion) {
    const revealObserver = new IntersectionObserver(
      function (entries, observer) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("show");
            observer.unobserve(entry.target); // animate only once
          }
        });
      },
      { threshold: 0.15 },
    );

    revealItems.forEach(function (item) {
      item.classList.add("reveal");
      revealObserver.observe(item);
    });
  }
});
