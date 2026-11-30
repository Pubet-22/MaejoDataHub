import { useState } from "react";
import { requestAccess, resendAccessRequest } from "../api/accessRequest";

export default function RequestAccessModal({ dataset, resendId, initialReason, onClose, onSuccess }) {
  const isResend = Boolean(resendId);
  const [reason, setReason] = useState(initialReason || "");
  const [file, setFile] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (!reason.trim()) {
      setError("กรุณาระบุเหตุผลในการขอใช้งาน");
      return;
    }
    if (reason.trim().length > 100) {
      setError("เหตุผลต้องไม่เกิน 100 ตัวอักษร");
      return;
    }

    setLoading(true);
    try {
      if (isResend) {
        await resendAccessRequest(resendId, { reason: reason.trim(), file });
      } else {
        await requestAccess({ datasetId: dataset.datasetId, reason: reason.trim(), file });
      }
      onSuccess();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="kg-modal-overlay" onClick={onClose}>
      <div className="kg-modal" onClick={(e) => e.stopPropagation()}>
        <h3 className="kg-modal__title">
          {isResend ? "ส่งคำขอดาวน์โหลดข้อมูลใหม่" : "ขอสิทธิ์ดาวน์โหลดข้อมูล"}
        </h3>
        <p className="kg-modal__subtitle">{dataset.title}</p>
        <p className="kg-field-hint" style={{ marginBottom: 16 }}>
          {isResend
            ? "แก้ไขเหตุผล/ไฟล์แนบแล้วส่งใหม่อีกครั้ง ระบบจะสร้างคำขอใหม่ ส่วนคำขอเดิมที่ถูกปฏิเสธจะถูกเก็บไว้เป็นประวัติและแก้ไขไม่ได้"
            : "ชุดข้อมูลนี้เป็นข้อมูลส่วนตัว การส่งคำขอนี้คือการขอสิทธิ์เพื่อดูตัวอย่างและดาวน์โหลดไฟล์"}
        </p>

        {error && <div className="kg-banner kg-banner--error">{error}</div>}

        <form onSubmit={handleSubmit} noValidate>
          <div className="kg-field">
            <label htmlFor="reason">เหตุผลในการขอใช้งาน</label>
            <textarea
              id="reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="เช่น ขอใช้ข้อมูลเพื่องานวิจัยด้าน..."
            />
            <span className="kg-field-hint">ไม่เกิน 100 ตัวอักษร</span>
          </div>

          <div className="kg-field">
            <label htmlFor="attachment">
              ไฟล์แนบประกอบการขอใช้งาน (ไม่บังคับ{isResend ? " — เว้นว่างถ้าไม่ต้องการเปลี่ยนไฟล์เดิม" : ""})
            </label>
            <input
              id="attachment"
              type="file"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
            />
            <span className="kg-field-hint">
              เช่น หนังสือขอความอนุเคราะห์ข้อมูล, เอกสารรับรองโครงการวิจัย
            </span>
          </div>

          <div className="kg-modal__actions">
            <button type="button" className="kg-btn kg-btn-outline" onClick={onClose}>
              ยกเลิก
            </button>
            <button type="submit" className="kg-btn kg-btn-primary" disabled={loading}>
              {loading ? "กำลังส่ง..." : isResend ? "ส่งคำขอใหม่" : "ส่งคำขอ"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
