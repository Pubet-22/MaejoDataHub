import { PAGE_SIZE } from "../api/client";

/** ค่าเริ่มต้นของผลลัพธ์แบบแบ่งหน้า (รูปแบบเดียวกับ PageResponse ของ API) */
export const EMPTY_PAGE = { items: [], page: 0, size: PAGE_SIZE, totalItems: 0, totalPages: 1 };

/** เลื่อนกลับขึ้นบนสุดหลังเปลี่ยนหน้า ให้เห็นรายการแรกของหน้าใหม่ */
export function scrollToTop() {
  window.scrollTo({ top: 0, behavior: "smooth" });
}

/**
 * ดึงหน้าที่ต้องการผ่าน fetcher(page) แล้วคืน res.data
 * ถ้าหน้านั้นว่างเพราะเกินหน้าสุดท้าย (เช่นเพิ่งลบ/อนุมัติรายการสุดท้ายของหน้า) จะดึงหน้าสุดท้ายแทน
 */
export async function fetchPage(fetcher, page) {
  const { data } = await fetcher(page);
  if (data.items.length === 0 && data.page > 0 && data.totalItems > 0) {
    return (await fetcher(data.totalPages - 1)).data;
  }
  return data;
}
