document.addEventListener("DOMContentLoaded", function () {
  var loginForm = document.getElementById("loginForm");
  if (loginForm) {
    loginForm.addEventListener("submit", async function (event) {
      event.preventDefault();
      loginForm.classList.add("was-validated");
      if (!loginForm.checkValidity()) {
        var invalidField = loginForm.querySelector(":invalid");
        if (invalidField) invalidField.focus();
        return;
      }

      var submitButton = loginForm.querySelector('button[type="submit"]');
      var errorMessage = document.getElementById("loginError");
      var successMessage = document.getElementById("loginSuccess");
      if (errorMessage) errorMessage.classList.add("d-none");
      if (successMessage) successMessage.classList.add("d-none");
      if (submitButton) submitButton.disabled = true;

      try {
        var formData = new FormData(loginForm);
        var response = await fetch("/api/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: formData.get("email"),
            password: formData.get("password"),
            remember: formData.get("remember") === "on"
          })
        });
        var result = await response.json();
        if (!response.ok) throw new Error(result.error || "We couldn't log you in.");
        if (successMessage) {
          successMessage.textContent = result.message + " Welcome, " + result.name + ".";
          successMessage.classList.remove("d-none");
        }
        window.setTimeout(function () {
          window.location.href = result.redirect || "/index.html";
        }, 900);
      } catch (error) {
        if (errorMessage) {
          errorMessage.textContent = error.message || "We couldn't log you in. Please try again.";
          errorMessage.classList.remove("d-none");
        }
      } finally {
        if (submitButton) submitButton.disabled = false;
      }
    });
  }

  var signupForm = document.getElementById("signupForm");
  if (signupForm) {
    signupForm.addEventListener("submit", async function (event) {
      event.preventDefault();
      signupForm.classList.add("was-validated");
      if (!signupForm.checkValidity()) {
        var invalidField = signupForm.querySelector(":invalid");
        if (invalidField) invalidField.focus();
        return;
      }

      var submitButton = signupForm.querySelector('button[type="submit"]');
      var errorMessage = document.getElementById("signupError");
      var successMessage = document.getElementById("signupSuccess");
      if (errorMessage) errorMessage.classList.add("d-none");
      if (successMessage) successMessage.classList.add("d-none");
      if (submitButton) submitButton.disabled = true;

      try {
        var formData = new FormData(signupForm);
        var response = await fetch("/api/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: formData.get("name"),
            email: formData.get("email"),
            password: formData.get("password")
          })
        });
        var result = await response.json();
        if (!response.ok) throw new Error(result.error || "We couldn't create your account.");
        if (successMessage) {
          successMessage.textContent = result.message + " Welcome, " + result.name + ".";
          successMessage.classList.remove("d-none");
        }
        window.setTimeout(function () {
          window.location.href = result.redirect || "/index.html";
        }, 900);
      } catch (error) {
        if (errorMessage) {
          errorMessage.textContent = error.message || "We couldn't create your account. Please try again.";
          errorMessage.classList.remove("d-none");
        }
      } finally {
        if (submitButton) submitButton.disabled = false;
      }
    });
  }

  var accountLink = document.querySelector(".nav-login");
  if (accountLink && window.location.protocol !== "file:" &&
      (window.location.port === "5000" || window.location.port === "")) {
    fetch("/api/session")
      .then(function (response) {
        if (!response.ok) throw new Error("Could not check the login session.");
        return response.json();
      })
      .then(function (result) {
        if (!result.authenticated) return;
        accountLink.href = "/";
        accountLink.setAttribute("aria-label", "Log out");
        accountLink.querySelector("span").textContent = "Log out";
        accountLink.addEventListener("click", async function (event) {
          event.preventDefault();
          try {
            var response = await fetch("/api/logout", { method: "POST" });
            if (!response.ok) throw new Error("Could not log out.");
            window.location.href = "/";
          } catch (error) {
            console.error("Could not log out:", error);
          }
        });
      })
      .catch(function (error) {
        console.error("Could not check the login session:", error);
      });
  }

  var passwordToggle = document.querySelector("[data-password-toggle]");
  if (passwordToggle) {
    passwordToggle.addEventListener("click", function () {
      var passwordInput = document.getElementById(passwordToggle.dataset.passwordToggle);
      if (!passwordInput) return;
      var showPassword = passwordInput.type === "password";
      passwordInput.type = showPassword ? "text" : "password";
      passwordToggle.innerHTML = showPassword
        ? '<i class="bi bi-eye-slash"></i><span class="visually-hidden">Hide password</span>'
        : '<i class="bi bi-eye"></i><span class="visually-hidden">Show password</span>';
      passwordToggle.setAttribute("aria-label", showPassword ? "Hide password" : "Show password");
    });
  }

  var revealTargets = document.querySelectorAll(
    ".section-heading, .pet-card, .category-card, .story-quote, .value-card, .process-card, .mission-card, .story-image-wrap, .story-copy, .welfare-photos, .welfare-section .col-lg-5, .contact-intro, .contact-form-card"
  );

  revealTargets.forEach(function (target) {
    target.classList.add("reveal");
  });

  if ("IntersectionObserver" in window) {
    var revealObserver = new IntersectionObserver(function (entries, observer) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });

    revealTargets.forEach(function (target) {
      revealObserver.observe(target);
    });
  } else {
    revealTargets.forEach(function (target) {
      target.classList.add("is-visible");
    });
  }

  document.querySelectorAll("[data-year]").forEach(function (year) {
    year.textContent = new Date().getFullYear();
  });

  var backToTop = document.createElement("button");
  backToTop.type = "button";
  backToTop.className = "back-to-top";
  backToTop.setAttribute("aria-label", "Back to top");
  backToTop.setAttribute("aria-hidden", "true");
  backToTop.tabIndex = -1;
  backToTop.innerHTML = '<i class="bi bi-arrow-up" aria-hidden="true"></i>';
  document.body.appendChild(backToTop);

  function updateBackToTop() {
    var isVisible = window.scrollY > 420;
    backToTop.classList.toggle("is-visible", isVisible);
    backToTop.setAttribute("aria-hidden", String(!isVisible));
    backToTop.tabIndex = isVisible ? 0 : -1;
  }

  window.addEventListener("scroll", updateBackToTop, { passive: true });
  updateBackToTop();
  backToTop.addEventListener("click", function () {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  var contactForm = document.getElementById("contactForm");
  if (contactForm) {
    contactForm.addEventListener("submit", async function (event) {
      event.preventDefault();
      event.stopPropagation();
      contactForm.classList.add("was-validated");

      if (!contactForm.checkValidity()) {
        var firstInvalid = contactForm.querySelector(":invalid");
        if (firstInvalid) firstInvalid.focus();
        return;
      }

      var successMessage = document.getElementById("formSuccess");
      var errorMessage = document.getElementById("formError");
      var submitButton = contactForm.querySelector('button[type="submit"]');
      if (successMessage) successMessage.classList.add("d-none");
      if (errorMessage) errorMessage.classList.add("d-none");
      if (submitButton) submitButton.disabled = true;

      try {
        var formData = new FormData(contactForm);
        var formValues = {};
        formData.forEach(function (value, key) {
          formValues[key] = value;
        });
        var usesPetBloomApi = window.location.protocol !== "file:" &&
          (window.location.port === "5000" || window.location.port === "");
        if (!usesPetBloomApi) {
          saveContactMessageLocally(formValues);
          if (successMessage) {
            var previewType = window.location.protocol === "file:" ? "browser" : "Live Server";
            successMessage.textContent = "Thanks! Your message is saved in this browser's " + previewType + " preview.";
            successMessage.classList.remove("d-none");
          }
          contactForm.reset();
          contactForm.classList.remove("was-validated");
          return;
        }

        var response = await fetch("/api/contact", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(formValues)
        });
        if (response.status === 404) {
          saveContactMessageLocally(formValues);
          if (successMessage) {
            successMessage.textContent = "Thanks! Your message is saved in this browser's Live Server preview.";
            successMessage.classList.remove("d-none");
          }
          contactForm.reset();
          contactForm.classList.remove("was-validated");
          return;
        }
        var result = await response.json();
        if (!response.ok) throw new Error(result.error || "Your message could not be sent.");

        if (successMessage) {
          successMessage.textContent = result.message;
          successMessage.classList.remove("d-none");
          successMessage.scrollIntoView({ behavior: "smooth", block: "nearest" });
        }
        contactForm.reset();
        contactForm.classList.remove("was-validated");
      } catch (error) {
        console.error("Could not submit contact form:", error);
        if (errorMessage) {
          errorMessage.textContent = error.message || "We couldn't send your message. Please try again.";
          errorMessage.classList.remove("d-none");
          errorMessage.scrollIntoView({ behavior: "smooth", block: "nearest" });
        }
      } finally {
        if (submitButton) submitButton.disabled = false;
      }
    });
  }

  function saveContactMessageLocally(values) {
    var storageKey = "petbloom-contact-messages";
    var messages = JSON.parse(window.localStorage.getItem(storageKey) || "[]");
    if (!Array.isArray(messages)) {
      throw new Error("Saved contact messages are unavailable. Please try again.");
    }
    messages.push({
      name: values.name,
      email: values.email,
      subject: values.subject,
      message: values.message,
      submittedAt: new Date().toISOString()
    });
    window.localStorage.setItem(storageKey, JSON.stringify(messages));
  }
});
