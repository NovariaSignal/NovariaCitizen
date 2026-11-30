const currentUser = JSON.parse(localStorage.getItem("currentUser"));

if (!currentUser) {
  window.location.replace("../pages/login.html");
}

const reports = JSON.parse(localStorage.getItem("reports")) || [];

const lastId =
  reports.length > 0 ? Math.max(...reports.map((report) => report.id || 0)) : 0;

const form = document.getElementById("report-form");
const descriptionInput = document.getElementById("description");
const characterCount = document.getElementById("count");

const imageInput = document.getElementById("image");
const imagePreview = document.getElementById("image-preview");
const previewImg = document.getElementById("preview-img");
const removeImage = document.getElementById("remove-image");

const confirmation = document.querySelector(".report-confirmation");

function updateCharacterCount() {
  characterCount.textContent = descriptionInput.value.length;
}

descriptionInput.addEventListener("input", updateCharacterCount);
updateCharacterCount();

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

removeImage.addEventListener("click", () => {
  imageInput.value = "";
  previewImg.src = "";
  imagePreview.hidden = true;
});

const locationInput = document.getElementById("location");
const getLocationButton = document.getElementById("get-location");
const locationMessage = document.getElementById("location-message");

getLocationButton.addEventListener("click", () => {
  if (!navigator.geolocation) {
    locationMessage.textContent = "Géolocalisation non disponible.";
    return;
  }

  locationMessage.textContent = "Recherche de votre position...";
  getLocationButton.disabled = true;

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

        const city =
          address.city || address.town || address.village;

        locationInput.value = [place, city]
          .filter((value, index, array) => value && array.indexOf(value) === index)
          .join(", ");

        if (!locationInput.value) {
          locationInput.value = data.display_name;
        }

        locationMessage.textContent = "Position localisée avec succès !";

      } catch (error) {
        locationMessage.textContent =
          "Impossible de trouver le nom de votre emplacement. Saisissez-le manuellement.";
      }

      getLocationButton.disabled = false;
    },

    (error) => {
      locationMessage.textContent =
        "Position inaccessible. Vérifiez vos autorisations ou saisissez votre adresse.";

      getLocationButton.disabled = false;
    },

    {
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 0
    }
  );
});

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

form.addEventListener("submit", (e) => {
  e.preventDefault();

  const title = document.getElementById("title").value;
  const category = document.getElementById("category").value;
  const description = descriptionInput.value;
  const location = document.getElementById("location").value;
  const image = imageInput.files[0];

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
    status: "En attente",
    createdAt: new Date().toISOString(),
  };

  function saveReport() {
    reports.push(report);

    localStorage.setItem("reports", JSON.stringify(reports));

    const savedReports = JSON.parse(localStorage.getItem("reports")) || [];
    const savedReport = savedReports.find((item) => item.id === newId);

    displayConfirmation(savedReport);

    form.style.display = "none";
    confirmation.style.display = "block";

    let seconds = 5;
    const countdown = document.getElementById("countdown");

    countdown.textContent = seconds;

    const timer = setInterval(() => {
      seconds--;
      countdown.textContent = seconds;

      if (seconds === 0) {
        clearInterval(timer);

        confirmation.style.display = "none";
        form.style.display = "";

        form.reset();
        updateCharacterCount();

        previewImg.src = "";
        imagePreview.hidden = true;
        window.location.href = "../pages/reports.html";

      }
    }, 1000);

    
  }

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
