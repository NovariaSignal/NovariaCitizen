
import { CONFIG } from "./config.js";

const REPORTS_KEY = "novaria-reports";
const USERS_KEY = "novaria-users";

function wait(ms, signal) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, ms);

    signal?.addEventListener("abort", () => {
      clearTimeout(timer);
      reject(new DOMException("Aborted", "AbortError"));
    }, { once: true });
  });
}

// Recuperation des donnees depuis un fichier JSON et le localstorage
async function loadData(key, file) {
  if (!localStorage.getItem(key)) {
    console.log("Fichier demandé :", file);

    const response = await fetch(file);

    console.log("Réponse :", response.status, response.url);

    if (!response.ok) {
      throw new Error("Impossible de charger les données.");
    }

    const data = await response.json();
    localStorage.setItem(key, JSON.stringify(data));
  }

  return JSON.parse(localStorage.getItem(key));
}

function validate(report) {
  const errors = {};

  if (!report.title || report.title.trim().length < 5 || report.title.length > 100) {
    errors.title = ["Le titre doit contenir entre 5 et 100 caractères."];
  }

  if (!report.category) {
    errors.category = ["Veuillez sélectionner une catégorie."];
  }

  if (!report.description || report.description.trim().length < 20 || report.description.length > 1000) {
    errors.description = ["La description doit contenir entre 20 et 1000 caractères."];
  }

  if (!report.location || report.location.trim().length < 5 || report.location.length > 200) {
    errors.location = ["La localisation doit contenir entre 5 et 200 caractères."];
  }

  return Object.keys(errors).length > 0 ? errors : null;
}

export async function mockBackend(method, path, body, signal) {
  const { min, max } = CONFIG.latency;

  await wait(min + Math.random() * (max - min), signal);

  // simulation d'une erreur
  if (Math.random() < CONFIG.errorRate) {
    return {
      status: 503,
      data: {
        error: {
          code: "SERVICE_UNAVAILABLE",
          message: "Service momentanément indisponible.",
        },
      },
    };
  }

  // Recuperation des reports
  if (method === "GET" && path === "/reports") {

      const reports = await loadData(REPORTS_KEY, "../data/reports.json");

      return {
          status: 200,
          data: reports
      };

  }

  // Creation d'un report
  if (method === "POST" && path === "/reports") {
    const reports = await loadData(REPORTS_KEY, "../data/reports.json");

    const errors = validate(body);

    if (errors) {
      return {
        status: 422,
        data: {
          error: {
            code: "VALIDATION_FAILED",
            message: "Certains champs sont invalides.",
            fields: errors,
          },
        },
      };
    }

    const created = {
      ...body,
      id: reports.length + 1,
      status: "Nouveau",
      createdAt: new Date().toISOString(),
    };

    localStorage.setItem(
      REPORTS_KEY,
      JSON.stringify([...reports, created])
    );

    return { status: 201, data: created };
  }


  // Recuperation des utilisateurs
  if (method === "GET" && path === "/users") {

      const users = await loadData(USERS_KEY, "../data/users.json");

      return {
          status: 200,
          data: users
      };

  }


  // creation d'un user
  if (method === "POST" && path === "/users") {
    const users = await loadData(USERS_KEY, "../data/users.json");

    const existingUser = users.find(
        (user) => user.email.toLowerCase() === body.email.toLowerCase()
    );

    if (existingUser) {
      return {
        status: 409,
        data: {
          error: {
            code: "EMAIL_ALREADY_EXISTS",
            message: "Cette adresse email est déjà utilisée.",
          },
        },
      };
    }

    const created = {
      ...body,
      id: users.length + 1,
      createdAt: new Date().toISOString(),
    };

    localStorage.setItem(
      USERS_KEY,
      JSON.stringify([...users, created])
    );

    return { status: 201, data: created };
  }

  //route n'a pas ete trouvé 
  return {
    status: 404,
    data: {
      error: {
        code: "NOT_FOUND",
        message: "Ressource introuvable.",
      },
    },
  };
}
