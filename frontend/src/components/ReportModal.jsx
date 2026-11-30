import { useState } from "react";
import { createReport } from "../api/report";

export default function ReportModal({ dataset, file, onClose, onSuccess }) {
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (!reason.trim()) {
      setError("กรุณาระบุเหตุผลในการรายงาน");
      return;
    }
    if (reason.trim().length > 500) {
      setError("เหตุผลต้องไม่เกิน 500 ตัวอักษร");
      return;
    }

    setLoading(true);
    try {
      await createReport({ fileId: file.fileId, reason: reason.trim() });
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
        <h3 className="kg-modal__title">รายงานปัญหาไฟล์</h3>
        <p className="kg-modal__subtitle">
          {file.fileName} · ชุดข้อมูล: {dataset.title}
        </p>

        {error && <div className="kg-banner kg-banner--error">{error}</div>}

        <form onSubmit={handleSubmit} noValidate>
          <div className="kg-field">
            <label htmlFor="report-reason">รายละเอียดปัญหา</label>
            <textarea
              id="report-reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="เช่น ข้อมูลไม่ถูกต้อง, ละเมิดลิขสิทธิ์, ไฟล์เสียหาย ฯลฯ"
            />
            <span className="kg-field-hint">ไม่เกิน 500 ตัวอักษร — เจ้าของข้อมูลและผู้ดูแลระบบจะเห็นรายงานนี้</span>
          </div>

          <div className="kg-modal__actions">
            <button type="button" className="kg-btn kg-btn-outline" onClick={onClose}>
              ยกเลิก
            </button>
            <button type="submit" className="kg-btn kg-btn-danger" disabled={loading}>
              {loading ? "กำลังส่งรายงาน..." : "ส่งรายงาน"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
