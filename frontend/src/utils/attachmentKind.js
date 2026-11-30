/** ชนิดของไฟล์ที่ระบบแสดง/ซูมในหน้าต่างพรีวิวได้ (ตัดสินจากนามสกุลไฟล์ แล้วดู MIME type ประกอบ) */
const IMAGE = ["jpg", "jpeg", "png", "gif", "webp"];
const TABLE = ["csv", "xlsx", "xls"];
const TEXT = ["txt", "json", "md", "log"];

/** @returns {"image"|"pdf"|"table"|"text"|null} null = เปิดดูในระบบไม่ได้ (ต้องดาวน์โหลด) */
export function getAttachmentKind(fileName, fileType) {
  const ext = fileName?.split(".").pop()?.toLowerCase();
  if (IMAGE.includes(ext)) return "image";
  if (ext === "pdf") return "pdf";
  if (TABLE.includes(ext)) return "table";
  if (TEXT.includes(ext)) return "text";

  // ไม่มีนามสกุลที่รู้จัก: ลองดู MIME type
  const t = fileType || "";
  if (/^image\/(png|jpe?g|gif|webp)$/.test(t)) return "image";
  if (t === "application/pdf") return "pdf";
  if (t.includes("csv") || t.includes("spreadsheetml") || t.includes("ms-excel")) return "table";
  if (t.startsWith("text/")) return "text";
  return null;
}
