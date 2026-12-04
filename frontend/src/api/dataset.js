import { apiRequest, API_BASE_URL, PAGE_SIZE, toQuery } from "./client";
import { getSession } from "../utils/session";

/** @param {FormData} formData — fields: title, description, collectionMethod, category, visibility, files (หลายไฟล์) */
export function uploadDataset(formData) {
  return apiRequest("/datasets", { method: "POST", body: formData });
}

/** ผลลัพธ์แบ่งหน้า: res.data = { items, page, size, totalItems, totalPages } */
export function myDatasets(keyword, category, visibility, page = 0) {
  return apiRequest(`/datasets/my${toQuery({ keyword, category, visibility, page, size: PAGE_SIZE })}`);
}

/** ผลลัพธ์แบ่งหน้า: res.data = { items, page, size, totalItems, totalPages } */
export function searchDatasets(keyword, category, visibility, page = 0) {
  return apiRequest(`/datasets/search${toQuery({ keyword, category, visibility, page, size: PAGE_SIZE })}`);
}

export function getCategories() {
  return apiRequest("/datasets/categories");
}

export function viewDataset(id) {
  return apiRequest(`/datasets/${id}`);
}

/** @param {{title,description,collectionMethod,category,visibility}} payload */
export function editDataset(id, payload) {
  return apiRequest(`/datasets/${id}`, { method: "PUT", body: JSON.stringify(payload) });
}

export function deleteDataset(id) {
  return apiRequest(`/datasets/${id}`, { method: "DELETE" });
}

/** เจ้าของข้อมูลเพิ่มไฟล์ (หลายไฟล์ได้) เข้าไปในชุดข้อมูลเดิม — ชื่อไฟล์ห้ามซ้ำกับที่มีอยู่ */
export function addFiles(datasetId, files) {
  const formData = new FormData();
  files.forEach((f) => formData.append("files", f));
  return apiRequest(`/datasets/${datasetId}/files`, { method: "POST", body: formData });
}

/**
 * เจ้าของแทนที่ไฟล์ที่ถูกรายงานด้วยไฟล์ที่แก้ไขแล้ว — ระบบส่งให้แอดมินตรวจสอบอัตโนมัติ
 * (เนื้อไฟล์ต้องต่างจากไฟล์เดิมจริง)
 */
export function replaceDatasetFile(datasetId, fileId, file) {
  const formData = new FormData();
  formData.append("file", file);
  return apiRequest(`/datasets/${datasetId}/files/${fileId}/replace`, { method: "POST", body: formData });
}

/** เจ้าของลบไฟล์เดี่ยว (ลบไม่ได้ถ้ามีคนดาวน์โหลดแล้ว หรือเป็นไฟล์สุดท้าย) */
export function deleteDatasetFile(datasetId, fileId) {
  return apiRequest(`/datasets/${datasetId}/files/${fileId}`, { method: "DELETE" });
}

/** ดาวน์โหลดทุกไฟล์เป็น zip — การกดปุ่มนี้เท่านั้นที่นับเป็น 1 download */
export async function fetchDownloadAllBlob(datasetId) {
  const session = getSession();
  const res = await fetch(`${API_BASE_URL}/datasets/${datasetId}/download-all`, {
    headers: session?.token ? { Authorization: `Bearer ${session.token}` } : {},
  });

  if (!res.ok) {
    let message = "ไม่สามารถดาวน์โหลดทั้งหมดได้";
    try {
      const body = await res.json();
      message = body?.message || message;
    } catch {
      // response ไม่ใช่ JSON — ใช้ default message
    }
    throw new Error(message);
  }

  return res.blob();
}

/**
 * ดึงไฟล์แบบไบนารีตรงๆ (ไม่ผ่าน apiRequest เพราะ response ไม่ใช่ JSON envelope)
 * ใช้ทั้งสำหรับ "ดูตัวอย่าง" (mode="raw") และ "ดาวน์โหลด" (mode="download")
 * @returns {Promise<Blob>}
 */
export async function fetchFileBlob(datasetId, fileId, mode = "raw") {
  const session = getSession();
  const res = await fetch(`${API_BASE_URL}/datasets/${datasetId}/files/${fileId}/${mode}`, {
    headers: session?.token ? { Authorization: `Bearer ${session.token}` } : {},
  });

  if (!res.ok) {
    let message = "ไม่สามารถเข้าถึงไฟล์ได้";
    try {
      const body = await res.json();
      message = body?.message || message;
    } catch {
      // response ไม่ใช่ JSON (เช่นสำเร็จแต่เป็นไบนารี) — ใช้ default message
    }
    throw new Error(message);
  }

  return res.blob();
}

/** ประวัติ Version ของชุดข้อมูล (เจ้าของและแอดมินเท่านั้น) — ใหม่สุดก่อน พร้อมไฟล์ที่เพิ่ม/นำออกในแต่ละ Version */
export function getDatasetVersions(datasetId) {
  return apiRequest(`/datasets/${datasetId}/versions`);
}
