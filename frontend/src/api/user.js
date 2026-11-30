import { apiRequest } from "./client";

export function getProfile() {
  return apiRequest("/users/me");
}

/** @param {{firstName,lastName,position,faculty,departments,phone,contactInfo}} payload */
export function updateProfile(payload) {
  return apiRequest("/users/me", { method: "PUT", body: JSON.stringify(payload) });
}
