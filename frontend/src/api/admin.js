import { apiRequest } from "./client";

export function getStats() {
  return apiRequest("/admin/stats");
}

/** date = "yyyy-MM-dd" ดูเฉพาะวันนั้น; ถ้าไม่ส่ง date จะดูทั้งหมด */
export function getLogs(date, keyword) {
  const params = [];
  if (date) params.push(`date=${encodeURIComponent(date)}`);
  else params.push("range=all");
  if (keyword) params.push(`keyword=${encodeURIComponent(keyword)}`);
  const q = params.length ? `?${params.join("&")}` : "";
  return apiRequest(`/admin/logs${q}`);
}

/** view: "open" (ยังไม่ปิดเคส) | "fixed" (ปิดเคสแล้ว) | "all" */
export function getAllReports(view = "all") {
  return apiRequest(`/admin/reports?view=${encodeURIComponent(view)}`);
}

/** แอดมินยืนยันว่าไฟล์ที่ถูกรายงานมีปัญหาจริง -> ซ่อนไฟล์ */
export function confirmReportAdmin(id) {
  return apiRequest(`/admin/reports/${id}/confirm`, { method: "PUT" });
}

/** แอดมินตรวจแล้วไม่พบปัญหา -> ปิดรายงานโดยไม่ซ่อนไฟล์ */
export function dismissReportAdmin(id, feedback) {
  return apiRequest(`/admin/reports/${id}/dismiss`, {
    method: "PUT",
    body: JSON.stringify({ feedback }),
  });
}

export function approveReportAdmin(id) {
  return apiRequest(`/admin/reports/${id}/approve`, { method: "PUT" });
}

export function rejectReportAdmin(id, feedback) {
  return apiRequest(`/admin/reports/${id}/reject`, {
    method: "PUT",
    body: JSON.stringify({ feedback }),
  });
}

export function getAllDatasetsAdmin(keyword, category, visibility) {
  const params = [];
  if (keyword) params.push(`keyword=${encodeURIComponent(keyword)}`);
  if (category) params.push(`category=${encodeURIComponent(category)}`);
  if (visibility) params.push(`visibility=${encodeURIComponent(visibility)}`);
  const q = params.length ? `?${params.join("&")}` : "";
  return apiRequest(`/admin/datasets${q}`);
}

/** @param {{visibility?: "PUBLIC"|"PRIVATE", status?: "ACTIVE"|"HIDDEN", reason: string}} payload */
export function moderateDataset(id, payload) {
  return apiRequest(`/admin/datasets/${id}/moderate`, { method: "PUT", body: JSON.stringify(payload) });
}
