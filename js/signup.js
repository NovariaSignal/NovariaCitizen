import { createUser, saveCurrentUser } from "./users.js";

const form = document.getElementById("signup-form");
const nameInput = document.getElementById("name");
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");
const message = document.getElementById("signup-message");

form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const name = nameInput.value.trim();
    const email = emailInput.value.trim().toLowerCase();
    const password = passwordInput.value;

    if (!name) {
        message.textContent = "Veuillez saisir votre nom.";
        message.style.color = "red";
        return;
    }

    try {
        // Creation du compte avec le mock backend
        const response = await createUser({
            name,
            email,
            password
        });

        if (response.status === 409) {
            message.textContent = "Cette adresse email est deja utilisee.";
            message.style.color = "red";
            return;
        }

        if (response.status !== 201) {
            message.textContent = "Impossible de creer le compte. Reessayez plus tard.";
            message.style.color = "red";
            return;
        }

        // Sauvegarde de la session
        saveCurrentUser(response.data);

        window.location.href = "../index.html";

    } catch (error) {
        message.textContent = "Une erreur est survenue. Reessayez plus tard.";
        message.style.color = "red";
        console.error(error);
    }
});