import { apiRequest, PAGE_SIZE, toQuery } from "./client";

export function getStats() {
  return apiRequest("/admin/stats");
}

/** date = "yyyy-MM-dd" ดูเฉพาะวันนั้น; ถ้าไม่ส่ง date จะดูทั้งหมด — ผลลัพธ์แบ่งหน้า */
export function getLogs(date, keyword, page = 0) {
  const range = date ? undefined : "all";
  return apiRequest(`/admin/logs${toQuery({ date, range, keyword, page, size: PAGE_SIZE })}`);
}

/** view: "open" (ยังไม่ปิดเคส) | "fixed" (ปิดเคสแล้ว) | "all" — ผลลัพธ์แบ่งหน้า */
export function getAllReports(view = "all", page = 0) {
  return apiRequest(`/admin/reports${toQuery({ view, page, size: PAGE_SIZE })}`);
}

/** จำนวนรายงาน: { unfixed, fixed, all } */
export function getReportCounts() {
  return apiRequest("/admin/reports/counts");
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

/** ผลลัพธ์แบ่งหน้า: res.data = { items, page, size, totalItems, totalPages } */
export function getAllDatasetsAdmin(keyword, category, visibility, page = 0) {
  return apiRequest(`/admin/datasets${toQuery({ keyword, category, visibility, page, size: PAGE_SIZE })}`);
}

/** @param {{visibility?: "PUBLIC"|"PRIVATE", status?: "ACTIVE"|"HIDDEN", reason: string}} payload */
export function moderateDataset(id, payload) {
  return apiRequest(`/admin/datasets/${id}/moderate`, { method: "PUT", body: JSON.stringify(payload) });
}
