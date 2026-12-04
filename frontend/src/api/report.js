import { apiRequest, PAGE_SIZE, toQuery } from "./client";

export function createReport(payload) {
  return apiRequest("/reports", { method: "POST", body: JSON.stringify(payload) });
}

/** ผลลัพธ์แบ่งหน้า: res.data = { items, page, size, totalItems, totalPages } */
export function myReports(status, page = 0) {
  return apiRequest(`/reports/my${toQuery({ status, page, size: PAGE_SIZE })}`);
}

/** ผลลัพธ์แบ่งหน้า: res.data = { items, page, size, totalItems, totalPages } */
export function ownerReports(status, page = 0) {
  return apiRequest(`/reports/owner${toQuery({ status, page, size: PAGE_SIZE })}`);
}

