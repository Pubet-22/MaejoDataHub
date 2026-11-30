import { useRef, useState } from "react";
import { Link } from "react-router-dom";

const STATUS_LABEL = {
  PENDING: "รอแอดมินตรวจสอบ",
  CONFIRMED: "ยืนยันแล้ว ไฟล์ถูกระงับ รอแก้ไข",
  OWNER_FIXED: "ส่งให้แอดมินตรวจสอบแล้ว",
  RESOLVED: "ตรวจสอบผ่านแล้ว",
  REJECTED: "ไม่ผ่าน ต้องแก้ไขใหม่",
};

const STATUS_TAG = {
  PENDING: "kg-tag--pending",
  CONFIRMED: "kg-tag--rejected",
  OWNER_FIXED: "kg-tag--neutral",
  RESOLVED: "kg-tag--approved",
  REJECTED: "kg-tag--rejected",
};

export default function ReportTile({ report, onReplace }) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const inputRef = useRef(null);

  // แทนที่ไฟล์ได้เมื่อรายงานยังรอการแก้ไข (ยังไม่ส่งให้แอดมินตรวจ และยังไม่ปิดเคส)
  const canReplace = ["PENDING", "CONFIRMED", "REJECTED"].includes(report.status);

  async function handlePick(e) {
    const file = e.target.files?.[0];
    e.target.value = ""; // เลือกไฟล์เดิมซ้ำได้อีกครั้งหากครั้งก่อนไม่ผ่าน
    if (!file) return;
    setError("");
    setSubmitting(true);
    try {
      await onReplace(report, file);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="kg-request">
      <div className="kg-request__row">
        <div>
          <p className="kg-request__title">
            {report.fileName ? `${report.fileName} · ` : ""}
            {report.datasetTitle}
          </p>
          <p className="kg-request__meta">
            รายงานโดย: {report.reporterName} · {new Date(report.reportDate).toLocaleString("th-TH")}
          </p>
        </div>
        <span className={`kg-tag ${STATUS_TAG[report.status]}`}>{STATUS_LABEL[report.status]}</span>
      </div>

      <p className="kg-request__reason">ปัญหาที่ถูกรายงาน: {report.reason}</p>

      {report.status === "REJECTED" && report.adminFeedback && (
        <p className="kg-request__reason" style={{ borderColor: "var(--kg-red)", color: "var(--kg-red)" }}>
          เหตุผลที่แอดมินตีกลับ: {report.adminFeedback}
        </p>
      )}

      {report.status === "OWNER_FIXED" && (
        <p className="kg-field-hint">รอแอดมินตรวจสอบผลการแก้ไข</p>
      )}

      {canReplace && (
        <p className="kg-field-hint">
          วิธีแก้ไข: อัปโหลดไฟล์ที่แก้ไขแล้วมาแทนที่ไฟล์เดิม ระบบจะส่งให้แอดมินตรวจสอบให้อัตโนมัติ
          (เนื้อหาไฟล์ต้องต่างจากไฟล์เดิมจริง) หรือถ้าไม่ต้องการเก็บไฟล์นี้ ให้ลบไฟล์ในหน้ารายละเอียดชุดข้อมูล
          (ลบได้เมื่อยังไม่มีผู้ดาวน์โหลด)
        </p>
      )}

      {error && <div className="kg-banner kg-banner--error" style={{ marginTop: 8 }}>{error}</div>}

      <div className="kg-request__actions">
        <Link to={`/dataset/${report.datasetId}`} className="kg-btn kg-btn-outline kg-btn-sm">
          ดูรายละเอียดชุดข้อมูล
        </Link>

        {canReplace && (
          <>
            <input ref={inputRef} type="file" onChange={handlePick} style={{ display: "none" }} />
            <button
              className="kg-btn kg-btn-gold kg-btn-sm"
              onClick={() => inputRef.current?.click()}
              disabled={submitting}
            >
              {submitting ? "กำลังอัปโหลด..." : "แทนที่ไฟล์"}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
