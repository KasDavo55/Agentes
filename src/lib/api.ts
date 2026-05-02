/**
 * Cliente HTTP minimalista para los endpoints REST del backend.
 */
import type { Employee, Scenario } from "../types/protocol";

// El proxy de Vite redirige /api al backend en :8000.
const BASE = "/api";

async function getJson<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE}${path}`);
  if (!res.ok) {
    throw new Error(`GET ${path} -> ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export const api = {
  scenarios: () => getJson<Scenario[]>("/scenarios"),
  employees: () => getJson<Employee[]>("/employees"),
};
