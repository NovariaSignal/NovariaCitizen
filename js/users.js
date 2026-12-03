
import { request } from "./api/api.js";

// Recuperation des utilisateurs depuis le mock backend
export async function loadUsers() {

    const response = await request("GET", "/users");

    if (response.status !== 200) {
        throw new Error("Impossible de recuperer les utilisateurs.");
    }

    return response.data;
}

// Creation d'un utilisateur
export async function createUser(user) {

    const response = await request("POST", "/users", user);

    return response;
}

// Sauvegarde de la session utilisateur
export function saveCurrentUser({ id, name, email }) {

    localStorage.setItem(
        "currentUser",
        JSON.stringify({ id, name, email })
    );

}
