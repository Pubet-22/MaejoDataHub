/** สร้างสี HSL แบบ deterministic จาก string (ใช้ทำสี thumbnail ของแต่ละชุดข้อมูล) */
export function stringToHue(str = "") {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  return Math.abs(hash) % 360;
}

// โทนเขียว/เขียวอมฟ้า/เหลืองทอง/ดิน ให้เข้ากับธีมเกษตร
const THUMB_HUES = [140, 152, 165, 100, 85, 45, 30];

export function thumbnailGradient(str) {
  const hue = THUMB_HUES[stringToHue(str || "dataset") % THUMB_HUES.length];
  return `linear-gradient(135deg, hsl(${hue}, 48%, 52%), hsl(${hue + 12}, 55%, 34%))`;
}

export function initialsOf(str = "") {
  const cleaned = str.trim();
  if (!cleaned) return "DS";
  return cleaned.slice(0, 2).toUpperCase();
}
