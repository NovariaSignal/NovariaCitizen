
// Import du module API
import { request } from "./api/api.js";

// Recuperation des elements HTML
const reportList = document.getElementById("report-list");

// Recuperation de l'utilisateur connecte
const currentUser = JSON.parse(localStorage.getItem("currentUser"));
const userId = currentUser?.id;

// Recuperation des filtres
const reportSearch = document.getElementById("report-search");
const categoryFilter = document.getElementById("category-filter");
const statusFilter = document.getElementById("status-filter");
const locationFilter = document.getElementById("location-filter");
const noResultMessage = document.getElementById("empty-message");

// Icones des categories
const categoryIcones = {
    "Voirie": { icon: "fa-road", style: "road" },
    "Éclairage public": { icon: "fa-lightbulb", style: "lighting" },
    "Déchets": { icon: "fa-trash", style: "cleanliness" },
    "Mobilier urbain": { icon: "fa-chair", style: "other" },
    "Circulation": { icon: "fa-car", style: "other" }
};

// Recuperation des signalements depuis l'API
async function loadReports() {

    try {

        const response = await request("GET", "/reports");

        if (response.status !== 200) {
            throw new Error("Impossible de charger les signalements.");
        }

        const reports = response.data || [];

        displayReports(reports);

    } catch (error) {

        console.error(error);

        if (noResultMessage) {
            noResultMessage.hidden = false;
            noResultMessage.textContent = "Impossible de charger les signalements. Veuillez réessayer.";
        }

    }

}

// Affichage des signalements
function displayReports(reports) {

    // Recuperation des signalements a afficher
    const shownReports = (
        reportList.hasAttribute("data-mine")
            ? reports.filter((report) => report.userId && report.userId === userId)
            : reports
    ).reverse();

    // Creation des cartes
    shownReports.forEach((report) => {

        const categoryIcone = categoryIcones[report.category] || {
            icon: "fa-circle-exclamation",
            style: "other"
        };

        const card = document.createElement("li");
        card.classList.add("report-card", "category-" + categoryIcone.style);

        const title = document.createElement("h3");
        title.textContent = report.title;
        title.classList.add("report-title");

        const author = document.createElement("p");
        author.textContent = `Signalé par ${report.userName || "Utilisateur"}`;
        author.classList.add("report-author");

        const category = document.createElement("p");
        category.classList.add("report-category");

        const icon = document.createElement("i");
        icon.classList.add("fa-solid", categoryIcone.icon);
        category.appendChild(icon);

        const badge = document.createElement("span");
        badge.textContent = report.category || "Autre";
        badge.classList.add("report-badge");

        const description = document.createElement("p");
        description.textContent = report.description;
        description.classList.add("report-description");

        const location = document.createElement("p");
        location.textContent = report.location;
        location.classList.add("report-location");

        const status = document.createElement("p");
        status.textContent = report.status || "En attente de traitement";
        status.classList.add("report-status");

        const id = document.createElement("p");
        id.textContent = `Réf : ${report.id}`;
        id.classList.add("report-id");

        const createdAt = new Date(report.createdAt);

        const dateText = createdAt.toLocaleDateString("fr-FR", {
            year: "numeric",
            month: "2-digit",
            day: "2-digit"
        });

        const timeText = createdAt.toLocaleTimeString("fr-FR", {
            hour: "2-digit",
            minute: "2-digit"
        });

        const date = document.createElement("p");
        date.classList.add("report-date");

        const dateIcon = document.createElement("i");
        dateIcon.classList.add("fa-regular", "fa-calendar");

        date.append(dateIcon, ` ${dateText} à ${timeText}`);

        // Ajout des elements dans la carte
        card.appendChild(id);
        card.appendChild(category);
        card.appendChild(title);
        card.appendChild(author);
        card.appendChild(badge);
        card.appendChild(location);
        card.appendChild(date);
        card.appendChild(status);
        card.appendChild(description);

        // Affichage de l'image si elle existe
        if (report.image) {

            const image = document.createElement("img");
            image.src = report.image;
            image.alt = report.title;
            image.classList.add("report-image");

            card.appendChild(image);

        }

        reportList.appendChild(card);

    });

    // Remplissage des filtres
    fillFilter(statusFilter, shownReports.map((report) => report.status || "En attente"));
    fillFilter(locationFilter, shownReports.map((report) => report.location || ""));

    // Application des filtres
    applyFilters(shownReports);

}

// Ignore les majuscules et les accents
function normalize(text = "") {
    return text.normalize("NFD").replace(/\p{Diacritic}/gu, "").trim().toLowerCase();
}

// Ajout des options dans les filtres
function fillFilter(select, values) {

    if (!select) return;

    const options = new Map(
        values.map((value) => [normalize(value), value.trim()])
    );

    options.forEach((label, value) => {

        if (value) {
            select.add(new Option(label, value));
        }

    });

}

// Application des filtres
function applyFilters(shownReports) {

    const filters = [reportSearch, categoryFilter, statusFilter, locationFilter].filter(Boolean);

    function filterReports() {

        const search = normalize(reportSearch?.value);
        let visibleCount = 0;

        const cards = reportList.querySelectorAll(".report-card");

        cards.forEach((card, index) => {

            const report = shownReports[index];

            const text = `${report.title} ${report.description} ${report.location}`;

            const matches =
                normalize(text).includes(search) &&
                (!categoryFilter?.value || categoryFilter.value === (report.category || "Autre")) &&
                (!statusFilter?.value || statusFilter.value === normalize(report.status || "En attente")) &&
                (!locationFilter?.value || locationFilter.value === normalize(report.location));

            card.hidden = !matches;

            if (matches) {
                visibleCount++;
            }

        });

        if (noResultMessage) {
            noResultMessage.hidden = visibleCount > 0;
        }

    }

    filters.forEach((filter) => {
        filter.addEventListener("input", filterReports);
    });

    // Reinitialisation des filtres
    document.getElementById("clear-filters")?.addEventListener("click", () => {

        filters.forEach((filter) => {
            filter.value = "";
        });

        filterReports();

    });

    filterReports();

}

// Chargement des signalements
loadReports();
