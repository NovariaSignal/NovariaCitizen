
// Import du module API
import { request } from "./api/api.js";

// Verification de l'utilisateur
const currentUser = JSON.parse(localStorage.getItem("currentUser"));

if (!currentUser) {
  window.location.replace("../pages/login.html");
}

// Recuperation des elements HTML
const form = document.getElementById("report-form");

const descriptionInput = document.getElementById("description");
const characterCount = document.getElementById("count");

const imageInput = document.getElementById("image");
const imagePreview = document.getElementById("image-preview");
const previewImg = document.getElementById("preview-img");
const removeImage = document.getElementById("remove-image");

const confirmation = document.querySelector(".report-confirmation");

const locationInput = document.getElementById("location");
const getLocationButton = document.getElementById("get-location");
const locationButtonText = document.getElementById("location-button-text");

// Compteur de caracteres
function updateCharacterCount() {
  characterCount.textContent = descriptionInput.value.length;
}

descriptionInput.addEventListener("input", updateCharacterCount);

updateCharacterCount();

// Apercu de l'image
imageInput.addEventListener("change", () => {
  const image = imageInput.files[0];

  if (image) {
    const reader = new FileReader();

    reader.onload = function () {
      previewImg.src = reader.result;
      imagePreview.hidden = false;
    };

    reader.readAsDataURL(image);
  }
});

// Suppression de l'image
removeImage.addEventListener("click", () => {
  imageInput.value = "";
  previewImg.src = "";
  imagePreview.hidden = true;
});

// Geolocalisation
getLocationButton.addEventListener("click", () => {
  if (!navigator.geolocation) {
    locationButtonText.innerHTML =
      '<i class="fa-solid fa-circle-exclamation"></i> Géolocalisation indisponible';
    getLocationButton.classList.add("is-error");
    return;
  }

  getLocationButton.disabled = true;
  getLocationButton.classList.remove("is-success", "is-error");

  locationButtonText.innerHTML = `
    <span class="loading-dots">
      <span></span>
      <span></span>
      <span></span>
    </span>
  `;

  navigator.geolocation.getCurrentPosition(
    async (position) => {
      const latitude = position.coords.latitude;
      const longitude = position.coords.longitude;

      try {
        const response = await fetch(
          `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}&zoom=18&addressdetails=1`
        );

        if (!response.ok) {
          throw new Error("Erreur de localisation");
        }

        const data = await response.json();

        if (!data.address) {
          throw new Error("Adresse introuvable");
        }

        const address = data.address;

        const place =
          address.road ||
          address.neighbourhood ||
          address.suburb ||
          address.village ||
          address.town ||
          address.city;

        const city = address.city || address.town || address.village;

        locationInput.value = [place, city]
          .filter((value, index, array) =>
            value && array.indexOf(value) === index
          )
          .join(", ");

        if (!locationInput.value) {
          locationInput.value = data.display_name;
        }

        getLocationButton.classList.add("is-success");

        locationButtonText.innerHTML =
          '<i class="fa-solid fa-circle-check"></i> Position localisée avec succès !';

      } catch (error) {
        showLocationError();
      }

      setTimeout(() => {
        resetLocationButton();
      }, 5000);
    },

    () => {
      showLocationError();
    },

    {
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 0
    }
  );
});

// Affichage de l'erreur de geolocalisation
function showLocationError() {
  getLocationButton.classList.add("is-error");

  locationButtonText.innerHTML =
    '<i class="fa-solid fa-circle-exclamation"></i> Position inaccessible';

  setTimeout(() => {
    resetLocationButton();
  }, 5000);
}

// Reinitialisation du bouton de geolocalisation
function resetLocationButton() {
  getLocationButton.disabled = false;
  getLocationButton.classList.remove("is-success", "is-error");

  locationButtonText.innerHTML =
    '<i class="fa-solid fa-location-crosshairs"></i> Utiliser ma position';
}

// Affichage de la confirmation
function displayConfirmation(report) {

  document.getElementById("report-number").textContent = report.id;

  document.getElementById("report-title").textContent = report.title;

  document.getElementById("report-category").textContent = report.category;

  document.getElementById("report-location").textContent = report.location;

  document.getElementById("report-description").textContent =
    report.description;

  const imageText = document.getElementById("report-image");

  if (report.image) {
    imageText.textContent = "Image ajoutée";
  } else {
    imageText.textContent = "Aucune image";
  }

  confirmation.hidden = false;
}

// Affichage des messages d'erreur
function displayErrors(errors) {

  const errorContainer = document.getElementById("form-errors");
  const errorList = document.getElementById("error-list");

  errorList.innerHTML = "";

  errors.forEach((message) => {

    const li = document.createElement("li");

    li.textContent = message;

    errorList.appendChild(li);

  });

  errorContainer.hidden = errors.length === 0;
}

// Soumission du formulaire
form.addEventListener("submit", async (e) => {

  e.preventDefault();

  // Recuperation des valeurs
  const title = document.getElementById("title").value.trim();

  const category = document.getElementById("category").value;

  const description = descriptionInput.value.trim();

  const location = locationInput.value.trim();

  const image = imageInput.files[0];

  // Validation des champs
  const errors = [];

  if (title.length < 5 || title.length > 100) {
    errors.push("Le titre doit contenir entre 5 et 100 caractères.");
  }

  if (!category) {
    errors.push("Veuillez sélectionner une catégorie.");
  }

  if (description.length < 20 || description.length > 1000) {
    errors.push("La description doit contenir entre 20 et 1000 caractères.");
  }

  if (location.length < 5 || location.length > 200) {
    errors.push("La localisation doit contenir entre 5 et 200 caractères.");
  }

  // Validation de l'image
  if (image) {

    const maxSize = 5 * 1024 * 1024;

    const allowedTypes = ["image/jpeg", "image/png"];

    if (!allowedTypes.includes(image.type)) {

      errors.push("La photo doit être au format JPG ou PNG.");

    } else if (image.size > maxSize) {

      errors.push("La photo ne doit pas dépasser 5 Mo.");

    }

  }

  // Affichage des erreurs
  displayErrors(errors);

  if (errors.length > 0) {

    document.getElementById("form-errors").scrollIntoView({
      behavior: "smooth",
      block: "center"
    });

    return;

  }

  // Desactivation du bouton
  const submitButton = form.querySelector('[type="submit"]');
  submitButton.disabled = true;

  try {

    // Lecture de l'image
    let imageData = null;

    if (image) {
      imageData = await new Promise((resolve, reject) => {
        const reader = new FileReader();

        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(new Error("Impossible de lire la photo."));

        reader.readAsDataURL(image);
      });
    }

    // Creation du signalement
    const report = {

      userId: currentUser.id,

      userName: currentUser.name,

      title,

      category,

      description,

      location,

      image: imageData,

    };

    // Envoi du signalement au backend
    const response = await request("POST", "/reports", report);

    if (response.status !== 201) {

      const serverError = response.data?.error;

      const fieldErrors = serverError?.fields
        ? Object.values(serverError.fields).flat()
        : [];

      throw new Error(
        fieldErrors.length > 0
          ? fieldErrors.join(" ")
          : serverError?.message || "Une erreur est survenue."
      );

    }

    // Recuperation du signalement enregistre
    const savedReport = response.data;

    displayConfirmation(savedReport);

    // Affichage de la confirmation
    form.style.display = "none";

    confirmation.style.display = "block";

    // Compte a rebours et redirection
    let seconds = 5;

    const countdown = document.getElementById("countdown");

    countdown.textContent = seconds;

    const timer = setInterval(() => {

      seconds--;

      countdown.textContent = seconds;

      if (seconds === 0) {

        clearInterval(timer);

        window.location.href = "../pages/reports.html";

      }

    }, 1000);

  } catch (error) {

    // Affichage de l'erreur
    displayErrors([error.message]);

    document.getElementById("form-errors").scrollIntoView({
      behavior: "smooth",
      block: "center"
    });

  } finally {

    // Reactivation du bouton
    submitButton.disabled = false;

  }

});
