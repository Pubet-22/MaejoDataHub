/** ภาพย่อของชุดข้อมูล: ไอคอนตามหมวดหมู่ (การเกษตร = ใบไม้, วิทยาศาสตร์ = ขวดทดลอง, อื่นๆ = ฐานข้อมูล) */
const KINDS = {
  การเกษตร: {
    tone: "agri",
    path: (
      <>
        <path d="M12 21V10" />
        <path d="M12 10C12 6 9 3 4 3c0 4 3 7 8 7zM12 13c0-4 3-7 8-7 0 4-3 7-8 7z" />
      </>
    ),
  },
  วิทยาศาสตร์: {
    tone: "sci",
    path: (
      <>
        <path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.8 3h10.4a2 2 0 0 0 1.8-3l-5-9V3" />
        <path d="M7.5 15h9" />
      </>
    ),
  },
};

const OTHER = {
  tone: "other",
  path: (
    <>
      <ellipse cx="12" cy="6" rx="8" ry="3" />
      <path d="M4 6v6c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6" />
    </>
  ),
};

export default function CategoryThumb({ category, className, size = 30 }) {
  const kind = KINDS[category] || OTHER;
  return (
    <div className={`${className} kg-thumb--${kind.tone}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        {kind.path}
      </svg>
    </div>
  );
}
