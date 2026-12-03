
/* =========================================
   VERIFICATION DE L'UTILISATEUR
========================================= */

const currentUser = JSON.parse(localStorage.getItem("currentUser"));

if (!currentUser) {
  window.location.replace("../pages/login.html");
}


/* =========================================
   RECUPERATION DES SIGNALEMENTS
========================================= */

const reports = JSON.parse(localStorage.getItem("reports")) || [];

const lastId =
  reports.length > 0
    ? Math.max(...reports.map((report) => report.id || 0))
    : 0;


/* =========================================
   RECUPERATION DES ELEMENTS HTML
========================================= */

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


/* =========================================
   COMPTEUR DE CARACTERES
========================================= */

function updateCharacterCount() {
  characterCount.textContent = descriptionInput.value.length;
}

descriptionInput.addEventListener("input", updateCharacterCount);

updateCharacterCount();


/* =========================================
   APERCU DE L'IMAGE
========================================= */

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


/* =========================================
   SUPPRESSION DE L'IMAGE
========================================= */

removeImage.addEventListener("click", () => {
  imageInput.value = "";
  previewImg.src = "";
  imagePreview.hidden = true;
});


/* =========================================
   GEOLOCALISATION
========================================= */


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

function showLocationError() {
  getLocationButton.classList.add("is-error");

  locationButtonText.innerHTML =
    '<i class="fa-solid fa-circle-exclamation"></i> Position inaccessible';

  setTimeout(() => {
    resetLocationButton();
  }, 5000);
}

function resetLocationButton() {
  getLocationButton.disabled = false;
  getLocationButton.classList.remove("is-success", "is-error");

  locationButtonText.innerHTML =
    '<i class="fa-solid fa-location-crosshairs"></i> Utiliser ma position';
}


/* =========================================
   AFFICHAGE DE LA CONFIRMATION
========================================= */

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


/* =========================================
   AFFICHAGE DES MESSAGES D'ERREUR
========================================= */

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


/* =========================================
   SOUMISSION DU FORMULAIRE
========================================= */

form.addEventListener("submit", (e) => {

  e.preventDefault();

  // Recuperation des valeurs
  const title = document.getElementById("title").value.trim();

  const category = document.getElementById("category").value;

  const description = descriptionInput.value.trim();

  const location = locationInput.value.trim();

  const image = imageInput.files[0];


  /* VALIDATION DES CHAMPS */

  const errors = [];

  if (title.length < 5) {
    errors.push("Le titre doit contenir au moins 5 caractères.");
  }

  if (!category) {
    errors.push("Veuillez sélectionner une catégorie.");
  }

  if (description.length < 20) {
    errors.push("La description doit contenir au moins 20 caractères.");
  }

  if (location.length < 5) {
    errors.push("Veuillez indiquer une localisation d'au moins 5 caractères.");
  }


  /* VALIDATION DE L'IMAGE */

  if (image) {

    const maxSize = 5 * 1024 * 1024;

    const allowedTypes = ["image/jpeg", "image/png"];

    if (!allowedTypes.includes(image.type)) {

      errors.push("La photo doit être au format JPG ou PNG.");

    } else if (image.size > maxSize) {

      errors.push("La photo ne doit pas dépasser 5 Mo.");

    }

  }


  /* AFFICHAGE DES ERREURS */

  displayErrors(errors);

  if (errors.length > 0) {

    document.getElementById("form-errors").scrollIntoView({
      behavior: "smooth",
      block: "center"
    });

    return;

  }


  /* CREATION DU SIGNALEMENT */

  const newId = lastId + 1;

  const report = {

    userId: currentUser.id,

    userName: currentUser.name,

    id: newId,

    title,

    category,

    description,

    location,

    image: null,

    status: "Nouveau",

    createdAt: new Date().toISOString(),

  };


  /* ENREGISTREMENT DU SIGNALEMENT */

  function saveReport() {

    reports.push(report);

    localStorage.setItem("reports", JSON.stringify(reports));

    const savedReports =
      JSON.parse(localStorage.getItem("reports")) || [];

    const savedReport = savedReports.find(
      (item) => item.id === newId
    );

    displayConfirmation(savedReport);


    /* AFFICHAGE DE LA CONFIRMATION */

    form.style.display = "none";

    confirmation.style.display = "block";


    /* COMPTE A REBOURS ET REDIRECTION */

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

  }


  /* LECTURE ET ENREGISTREMENT DE L'IMAGE */

  if (image) {

    const reader = new FileReader();

    reader.onload = function () {

      report.image = reader.result;

      saveReport();

    };

    reader.readAsDataURL(image);

  } else {

    saveReport();

  }

});