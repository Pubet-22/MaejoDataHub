import { getSession, clearSession } from "../utils/session";

export const API_BASE_URL = "http://localhost:8090/api";

/**
 * Thin wrapper around fetch that talks to the Spring Boot backend.
 * - Automatically attaches "Authorization: Bearer <token>" from the saved session.
 * - Automatically skips Content-Type when the body is FormData (file upload),
 *   letting the browser set the multipart boundary itself.
 * - Unwraps the backend's { success, message, data } envelope and throws a
 *   plain Error with the Thai message whenever success is false.
 */
export async function apiRequest(path, options = {}) {
  const session = getSession();
  const isFormData = options.body instanceof FormData;

  const headers = {
    ...(isFormData ? {} : { "Content-Type": "application/json" }),
    ...(session?.token ? { Authorization: `Bearer ${session.token}` } : {}),
    ...(options.headers || {}),
  };

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, { ...options, headers });
  } catch {
    throw new Error("เชื่อมต่อเซิร์ฟเวอร์ไม่ได้ กรุณาตรวจสอบว่า backend กำลังทำงานอยู่");
  }

  if (response.status === 401 || response.status === 403) {
    clearSession();
    throw new Error("เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่อีกครั้ง");
  }

  let body = null;
  try {
    body = await response.json();
  } catch {
    // no JSON body (e.g. 204 No Content) — fall through
  }

  if (!response.ok || (body && body.success === false)) {
    const message = body?.message || "เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง";
    throw new Error(message);
  }

  return body;
}
