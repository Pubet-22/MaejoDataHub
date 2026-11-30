import { apiRequest } from "./client";

export function createReport(payload) {
  return apiRequest("/reports", { method: "POST", body: JSON.stringify(payload) });
}

export function myReports(status) {
  const q = status ? `?status=${encodeURIComponent(status)}` : "";
  return apiRequest(`/reports/my${q}`);
}

export function ownerReports(status) {
  const q = status ? `?status=${encodeURIComponent(status)}` : "";
  return apiRequest(`/reports/owner${q}`);
}

