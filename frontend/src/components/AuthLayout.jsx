import SpecimenCard from "./SpecimenCard";
import "../styles/auth.css";

const SPECIMENS = [
  {
    position: "specimen-1",
    code: "DS-014",
    visibility: "PUBLIC",
    title: "สถิติน้ำฝนปี 2568",
    meta: "สิ่งแวดล้อม · 2.5 MB",
  },
  {
    position: "specimen-2",
    code: "DS-027",
    visibility: "PRIVATE",
    title: "ผลผลิตข้าวโพดฤดูแล้ง",
    meta: "พืชไร่ · 4.1 MB",
  },
  {
    position: "specimen-3",
    code: "DS-032",
    visibility: "PUBLIC",
    title: "คุณภาพดินแปลงสาธิต",
    meta: "ปฐพีวิทยา · 1.8 MB",
  },
];

export default function AuthLayout({ tag, title, subtitle, footer, children }) {
  return (
    <div className="auth-shell">
      <aside className="auth-brand">
        <div className="auth-brand__top">
          <span className="auth-eyebrow">Maejo University</span>
          <h1 className="auth-brand__title">
            ศูนย์ข้อมูลกลาง
            <br />
            การเกษตรและวิทยาศาสตร์
          </h1>
          <p className="auth-brand__subtitle">
            รวบรวม จัดเก็บ และแบ่งปันข้อมูลวิจัยจากฟาร์ม สถานีวิจัย และห้องปฏิบัติการ
            ไว้ในระบบเดียว พร้อมการตรวจสอบย้อนกลับและควบคุมสิทธิ์การเข้าถึงอย่างปลอดภัย
          </p>

          <svg className="auth-sparkline" viewBox="0 0 320 60" aria-hidden="true">
            <path d="M2 46 L60 38 L110 44 L160 18 L210 26 L260 8 L318 14" />
            <circle cx="318" cy="14" r="3.5" />
          </svg>

          <div className="auth-specimens">
            {SPECIMENS.map((s) => (
              <SpecimenCard key={s.code} {...s} />
            ))}
          </div>
        </div>

        <div className="auth-brand__footer">Data Governance · Traceability · Secure Sharing</div>
      </aside>

      <main className="auth-form-panel">
        <div className="auth-card">
          <span className="auth-card__tag">{tag}</span>
          <h2 className="auth-card__title">{title}</h2>
          <p className="auth-card__subtitle">{subtitle}</p>
          {children}
          {footer}
        </div>
      </main>
    </div>
  );
}
