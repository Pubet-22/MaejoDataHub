import { apiRequest, API_BASE_URL } from "./client";
import { getSession } from "../utils/session";

/**
 * ส่งคำขอเข้าถึงข้อมูล พร้อมไฟล์แนบ (ไม่บังคับ)
 * @param {{datasetId: string, reason: string, file?: File}} payload
 */
export function requestAccess({ datasetId, reason, file }) {
  const formData = new FormData();
  formData.append("datasetId", datasetId);
  formData.append("reason", reason);
  if (file) formData.append("file", file);
  return apiRequest("/access-requests", { method: "POST", body: formData });
}

export function myAccessRequests(status) {
  const q = status ? `?status=${encodeURIComponent(status)}` : "";
  return apiRequest(`/access-requests/my${q}`);
}

export function ownerAccessRequests(status) {
  const q = status ? `?status=${encodeURIComponent(status)}` : "";
  return apiRequest(`/access-requests/owner${q}`);
}

export function approveAccessRequest(id) {
  return apiRequest(`/access-requests/${id}/approve`, { method: "PUT" });
}

export function rejectAccessRequest(id, rejectReason) {
  return apiRequest(`/access-requests/${id}/reject`, {
    method: "PUT",
    body: JSON.stringify({ rejectReason }),
  });
}

/**
 * ส่งคำขอใหม่จากคำขอที่ถูกปฏิเสธ — อัปเดตแถวเดิม ไม่สร้างคำขอใหม่
 * @param {string} id accessRequestId เดิม
 * @param {{reason?: string, file?: File}} payload
 */
export function resendAccessRequest(id, { reason, file } = {}) {
  const formData = new FormData();
  if (reason) formData.append("reason", reason);
  if (file) formData.append("file", file);
  return apiRequest(`/access-requests/${id}/resend`, { method: "PUT", body: formData });
}

/** ดาวน์โหลดไฟล์แนบของคำขอ (เจ้าของชุดข้อมูล/ผู้ขอ/แอดมิน เท่านั้น) */
export async function fetchAccessRequestAttachment(id) {
  const session = getSession();
  const res = await fetch(`${API_BASE_URL}/access-requests/${id}/attachment`, {
    headers: session?.token ? { Authorization: `Bearer ${session.token}` } : {},
  });

  if (!res.ok) {
    let message = "ไม่สามารถเข้าถึงไฟล์แนบได้";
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
