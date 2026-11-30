import { useState } from "react";
import { moderateDataset } from "../api/admin";

const VISIBILITY_OPTIONS = ["PUBLIC", "PRIVATE"];
const STATUS_OPTIONS = ["ACTIVE", "HIDDEN"];

export default function ModerateModal({ dataset, onClose, onSuccess }) {
  const [visibility, setVisibility] = useState(dataset.visibility);
  // ข้อมูลเก่าที่เคยเป็น BLOCKED ให้แสดงเป็น HIDDEN (สถานะ BLOCKED ถูกนำออกจากหน้าจัดการแล้ว)
  const initialStatus = dataset.status === "BLOCKED" ? "HIDDEN" : dataset.status;
  const [status, setStatus] = useState(initialStatus);
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // ปุ่มบันทึกใช้ได้เมื่อมีการเปลี่ยนสิทธิ์หรือสถานะจริง
  const isDirty = visibility !== dataset.visibility || status !== initialStatus;

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    if (!isDirty) return;

    if (!reason.trim()) {
      setError("กรุณาระบุเหตุผลในการดำเนินการ เพื่อแจ้งให้เจ้าของข้อมูลทราบ");
      return;
    }

    setLoading(true);
    try {
      await moderateDataset(dataset.datasetId, { visibility, status, reason: reason.trim() });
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
        <h3 className="kg-modal__title">จัดการชุดข้อมูล (แอดมิน)</h3>
        <p className="kg-modal__subtitle">{dataset.title}</p>

        {error && <div className="kg-banner kg-banner--error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="kg-field">
            <label htmlFor="mod-visibility">สิทธิ์การเข้าถึง</label>
            <select id="mod-visibility" value={visibility} onChange={(e) => setVisibility(e.target.value)}>
              {VISIBILITY_OPTIONS.map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>
          </div>

          <div className="kg-field">
            <label htmlFor="mod-status">สถานะ</label>
            <select id="mod-status" value={status} onChange={(e) => setStatus(e.target.value)}>
              {STATUS_OPTIONS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <span className="kg-field-hint">
              HIDDEN จะไม่แสดงในผลค้นหาและเข้าถึงไม่ได้สำหรับผู้ใช้ทั่วไป
            </span>
          </div>

          <div className="kg-field">
            <label htmlFor="mod-reason">เหตุผล (บังคับกรอก)</label>
            <textarea
              id="mod-reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="อธิบายเหตุผลที่ดำเนินการ เจ้าของข้อมูลจะเห็นข้อความนี้"
            />
          </div>

          <div className="kg-modal__actions">
            <button type="button" className="kg-btn kg-btn-outline" onClick={onClose}>
              ยกเลิก
            </button>
            <button type="submit" className="kg-btn kg-btn-primary" disabled={loading || !isDirty}>
              {loading ? "กำลังบันทึก..." : "บันทึก"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
