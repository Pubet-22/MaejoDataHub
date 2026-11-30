import { apiRequest } from "./client";

/** เจ้าของข้อมูล (Data Owner) — ฟิลด์เหมือน registerUser ทุกอย่าง */
export function registerUser(payload) {
  return apiRequest("/auth/register", { method: "POST", body: JSON.stringify(payload) });
}

export function loginUser(payload) {
  return apiRequest("/auth/login", { method: "POST", body: JSON.stringify(payload) });
}

export function registerDataOwner(payload) {
  return apiRequest("/auth/register-owner", { method: "POST", body: JSON.stringify(payload) });
}

export function loginDataOwner(payload) {
  return apiRequest("/auth/login-owner", { method: "POST", body: JSON.stringify(payload) });
}

/** @param {{username:string, password:string}} payload */
export function loginAdmin(payload) {
  return apiRequest("/auth/login-admin", { method: "POST", body: JSON.stringify(payload) });
}
