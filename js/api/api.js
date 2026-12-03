import { CONFIG } from "./config.js";
import { mockBackend } from "./mock-backend.js";

export async function request(method, path, body = null, signal = null) {
  if (CONFIG.mode === "simulation") {
    return mockBackend(method, path, body, signal);
  }

  const response = await fetch(CONFIG.backendUrl + path, {
    method,
    signal,
    headers: {
      "Content-Type": "application/json",
    },
    body: body ? JSON.stringify(body) : null,
  });

  const data = await response.json().catch(() => null);

  return {
    status: response.status,
    data,
  };
}
