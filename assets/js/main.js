/* FlowPilot AI — site interactions (no dependencies) */
(function () {
  "use strict";

  var doc = document;
  var isArabic = (doc.documentElement.lang || "").toLowerCase().indexOf("ar") === 0;
  var copy = isArabic
    ? {
        openMenu: "افتح القائمة",
        closeMenu: "أغلق القائمة",
        formError: "يرجى مراجعة الحقول المحددة قبل المتابعة.",
        formSuccess: "يتم الآن فتح تطبيق البريد لديك مع مسودة الاستفسار. راجعها واضغط «إرسال» — لم يُرسَل شيء بعد.",
        formOpening: "جارٍ فتح تطبيق البريد…",
        subject: "استفسار حول تدقيق سير العمل",
        greeting: "مرحبًا FlowPilot AI،",
        intro: "أود مناقشة تدقيق سير العمل.",
        nameLabel: "الاسم: ",
        emailLabel: "بريد العمل الإلكتروني: ",
        companyLabel: "الشركة: ",
        processLabel: "العملية التي تستغرق وقتًا طويلًا:",
        toolsLabel: "الأدوات المستخدمة: ",
        thanks: "شكرًا،"
      }
    : {
        openMenu: "Open menu",
        closeMenu: "Close menu",
        formError: "Please check the highlighted fields before continuing.",
        formSuccess: "Opening your email app with the enquiry prepared. Review it and press Send — nothing has been sent yet.",
        formOpening: "Opening email app…",
        subject: "Workflow Audit enquiry",
        greeting: "Hi FlowPilot AI,",
        intro: "I'd like to discuss a workflow audit.",
        nameLabel: "Name: ",
        emailLabel: "Work email: ",
        companyLabel: "Company: ",
        processLabel: "Process that takes too much time:",
        toolsLabel: "Tools involved: ",
        thanks: "Thanks,"
      };

  var header = doc.querySelector(".site-header");
  var navToggle = doc.querySelector(".nav-toggle");
  var nav = doc.getElementById("site-nav");

  /* Remember an explicit language choice so auto-routing on English pages respects it. */
  Array.prototype.forEach.call(doc.querySelectorAll("a.lang-switch[data-lang]"), function (link) {
    function rememberChoice() {
      try {
        window.localStorage.setItem("fp-lang", link.getAttribute("data-lang"));
      } catch (e) {
        /* Storage can be unavailable in private modes; the switch still works. */
      }
    }
    link.addEventListener("click", rememberChoice);
    link.addEventListener("auxclick", rememberChoice);
  });

  /* Header state on scroll */
  function updateHeader() {
    if (!header) return;
    header.classList.toggle("is-scrolled", window.scrollY > 12);
  }
  updateHeader();
  window.addEventListener("scroll", updateHeader, { passive: true });

  /* Mobile navigation */
  function closeNav() {
    if (!header || !navToggle) return;
    header.classList.remove("nav-open");
    doc.body.classList.remove("nav-open");
    navToggle.setAttribute("aria-expanded", "false");
    navToggle.setAttribute("aria-label", copy.openMenu);
  }

  function openNav() {
    if (!header || !navToggle) return;
    header.classList.add("nav-open");
    doc.body.classList.add("nav-open");
    navToggle.setAttribute("aria-expanded", "true");
    navToggle.setAttribute("aria-label", copy.closeMenu);
  }

  if (navToggle && header && nav) {
    navToggle.addEventListener("click", function () {
      if (header.classList.contains("nav-open")) {
        closeNav();
      } else {
        openNav();
      }
    });

    nav.addEventListener("click", function (event) {
      if (event.target.closest("a")) closeNav();
    });

    doc.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && header.classList.contains("nav-open")) {
        closeNav();
        navToggle.focus();
      }
    });

    window.addEventListener("resize", function () {
      if (window.innerWidth > 900) closeNav();
    });
  }

  /* Scroll reveal */
  var revealEls = Array.prototype.slice.call(doc.querySelectorAll("[data-reveal]"));
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (revealEls.length) {
    if (reduceMotion || !("IntersectionObserver" in window)) {
      revealEls.forEach(function (el) {
        el.classList.add("is-revealed");
      });
    } else {
      var observer = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-revealed");
              observer.unobserve(entry.target);
            }
          });
        },
        { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }
      );
      revealEls.forEach(function (el) {
        observer.observe(el);
      });
    }
  }

  /* Contact form: builds a draft in the visitor's email app; nothing is sent to a server */
  var form = doc.getElementById("contact-form");
  if (form) {
    var statusEl = doc.getElementById("form-status");
    var submitBtn = form.querySelector('button[type="submit"]');
    var submitLabel = submitBtn ? submitBtn.innerHTML : "";

    function showFormError() {
      if (!statusEl) return;
      statusEl.textContent = copy.formError;
      statusEl.className = "form-status is-error";
    }

    form.addEventListener(
      "invalid",
      function () {
        showFormError();
      },
      true
    );

    form.addEventListener("input", function () {
      if (statusEl && statusEl.classList.contains("is-error")) {
        statusEl.textContent = "";
        statusEl.className = "form-status";
      }
    });

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      if (!form.checkValidity()) {
        form.reportValidity();
        showFormError();
        return;
      }

      var data = new FormData(form);
      var name = String(data.get("name") || "").trim();
      var email = String(data.get("email") || "").trim();
      var company = String(data.get("company") || "").trim();
      var process = String(data.get("process") || "").trim();
      var tools = String(data.get("tools") || "").trim();

      var subject = copy.subject + (company ? " — " + company : "");
      var bodyLines = [
        copy.greeting,
        "",
        copy.intro,
        "",
        copy.nameLabel + name,
        copy.emailLabel + email,
        company ? copy.companyLabel + company : null,
        "",
        copy.processLabel,
        process,
        "",
        tools ? copy.toolsLabel + tools : null,
        "",
        copy.thanks,
        name
      ].filter(function (line) {
        return line !== null;
      });

      var mailto =
        "mailto:" +
        (form.getAttribute("data-email") || "info@flowspilot.space") +
        "?subject=" +
        encodeURIComponent(subject) +
        "&body=" +
        encodeURIComponent(bodyLines.join("\n"));

      if (statusEl) {
        statusEl.textContent = copy.formSuccess;
        statusEl.className = "form-status is-success";
      }

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = copy.formOpening;
        window.setTimeout(function () {
          submitBtn.disabled = false;
          submitBtn.innerHTML = submitLabel;
        }, 2500);
      }

      window.location.href = mailto;
    });
  }

  /* Footer year */
  var yearEls = doc.querySelectorAll("[data-year]");
  yearEls.forEach(function (el) {
    el.textContent = String(new Date().getFullYear());
  });
})();
