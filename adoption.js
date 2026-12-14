document.addEventListener("DOMContentLoaded", function () {
  var adoptionForm = document.getElementById("adoptionForm");
  var trackingForm = document.getElementById("trackingForm");
  var usesPetBloomApi = window.location.protocol !== "file:" &&
    (window.location.port === "5000" || window.location.port === "");
  var petSelect = document.getElementById("adoptionPet");
  var requestedPet = new URLSearchParams(window.location.search).get("pet");
  if (requestedPet && petSelect) petSelect.value = requestedPet;

  function showMessage(element, message) {
    if (!element) return;
    element.textContent = message;
    element.classList.remove("d-none");
  }

  function hideMessage(element) {
    if (element) element.classList.add("d-none");
  }

  function getSavedApplications() {
    var applications = JSON.parse(window.localStorage.getItem("petbloom-adoption-applications") || "[]");
    if (!Array.isArray(applications)) {
      throw new Error("Saved applications are unavailable. Please try again.");
    }
    return applications;
  }

  function petName() {
    return petSelect.options[petSelect.selectedIndex].text.split(" — ")[0];
  }

  function createPreviewReference() {
    var bytes = new Uint8Array(4);
    window.crypto.getRandomValues(bytes);
    return "PB-" + Array.prototype.map.call(bytes, function (byte) {
      return byte.toString(16).padStart(2, "0");
    }).join("").toUpperCase();
  }

  if (adoptionForm) {
    adoptionForm.addEventListener("submit", async function (event) {
      event.preventDefault();
      adoptionForm.classList.add("was-validated");
      if (!adoptionForm.checkValidity()) {
        var invalidField = adoptionForm.querySelector(":invalid");
        if (invalidField) invalidField.focus();
        return;
      }

      var success = document.getElementById("adoptionSuccess");
      var error = document.getElementById("adoptionError");
      var submitButton = adoptionForm.querySelector('button[type="submit"]');
      hideMessage(success);
      hideMessage(error);
      submitButton.disabled = true;
      try {
        var formData = new FormData(adoptionForm);
        var values = {};
        formData.forEach(function (value, key) { values[key] = value; });
        var application;
        if (usesPetBloomApi) {
          var response = await fetch("/api/adoptions", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(values)
          });
          var result = await response.json();
          if (!response.ok) throw new Error(result.error || "Your application could not be submitted.");
          application = result;
        } else {
          var applications = getSavedApplications();
          application = {
            reference: createPreviewReference(),
            pet_name: petName(),
            status: "Submitted",
            created_at: new Date().toISOString()
          };
          applications.push({
            reference: application.reference,
            email: values.email.trim().toLowerCase(),
            pet_name: application.pet_name,
            status: application.status,
            created_at: application.created_at
          });
          window.localStorage.setItem("petbloom-adoption-applications", JSON.stringify(applications));
        }
        showMessage(success, "Application received for " + application.pet_name + ". Your private tracking code is " + application.reference + ". Save it to check your application status.");
        adoptionForm.reset();
        adoptionForm.classList.remove("was-validated");
        var trackingReference = document.getElementById("trackingReference");
        var trackingEmail = document.getElementById("trackingEmail");
        if (trackingReference) trackingReference.value = application.reference;
        if (trackingEmail) trackingEmail.value = values.email;
        success.scrollIntoView({ behavior: "smooth", block: "nearest" });
      } catch (submitError) {
        console.error("Could not submit adoption application:", submitError);
        showMessage(error, submitError.message || "Your application could not be submitted. Please try again.");
      } finally {
        submitButton.disabled = false;
      }
    });
  }

  if (trackingForm) {
    trackingForm.addEventListener("submit", async function (event) {
      event.preventDefault();
      trackingForm.classList.add("was-validated");
      if (!trackingForm.checkValidity()) {
        var invalidField = trackingForm.querySelector(":invalid");
        if (invalidField) invalidField.focus();
        return;
      }

      var resultBox = document.getElementById("trackingResult");
      var errorBox = document.getElementById("trackingError");
      var submitButton = trackingForm.querySelector('button[type="submit"]');
      hideMessage(resultBox);
      hideMessage(errorBox);
      submitButton.disabled = true;
      try {
        var formData = new FormData(trackingForm);
        var reference = String(formData.get("reference")).trim().toUpperCase();
        var email = String(formData.get("email")).trim();
        var application;
        if (usesPetBloomApi) {
          var response = await fetch("/api/adoptions/track", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ reference: reference, email: email })
          });
          var result = await response.json();
          if (!response.ok) throw new Error(result.error || "We couldn't find that application.");
          application = result;
        } else {
          application = getSavedApplications().find(function (saved) {
            return saved.reference === reference && saved.email === email.toLowerCase();
          });
          if (!application) throw new Error("No saved application matches that reference code and email in this browser.");
        }
        var submittedDate = new Date(application.created_at).toLocaleDateString();
        showMessage(resultBox, "Application " + application.reference + " for " + application.pet_name + " — status: " + application.status + ". Submitted " + submittedDate + ".");
      } catch (trackError) {
        console.error("Could not track adoption application:", trackError);
        showMessage(errorBox, trackError.message || "We couldn't look up that application. Please try again.");
      } finally {
        submitButton.disabled = false;
      }
    });
  }
});
