import { useState } from "react";
import { Link } from "react-router-dom";
import { fetchAccessRequestAttachment } from "../api/accessRequest";
import AttachmentPreviewModal from "./AttachmentPreviewModal";
import { getAttachmentKind } from "../utils/attachmentKind";

const STATUS_LABEL = { PENDING: "รอพิจารณา", APPROVED: "อนุมัติแล้ว", REJECTED: "ปฏิเสธแล้ว" };
const STATUS_TAG = { PENDING: "kg-tag--pending", APPROVED: "kg-tag--approved", REJECTED: "kg-tag--rejected" };

export default function AccessRequestTile({ request, mode, onApprove, onReject, onResend }) {
  const [showRejectBox, setShowRejectBox] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [attachmentError, setAttachmentError] = useState("");
  const [downloadingAttachment, setDownloadingAttachment] = useState(false);
  const [showPreview, setShowPreview] = useState(false);

  async function handleDownloadAttachment() {
    setAttachmentError("");
    setDownloadingAttachment(true);
    try {
      const blob = await fetchAccessRequestAttachment(request.accessRequestId);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = request.attachmentFileName || "attachment";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setAttachmentError(err.message);
    } finally {
      setDownloadingAttachment(false);
    }
  }

  async function handleReject() {
    if (!rejectReason.trim()) return;
    setSubmitting(true);
    try {
      await onReject(request.accessRequestId, rejectReason.trim());
    } finally {
      setSubmitting(false);
    }
  }

  async function handleApprove() {
    setSubmitting(true);
    try {
      await onApprove(request.accessRequestId);
    } finally {
      setSubmitting(false);
    }
  }

  // ไฟล์ที่เปิดดูและซูมในระบบได้ (รูป, PDF, CSV/Excel, ข้อความ)
  const attachmentKind = getAttachmentKind(request.attachmentFileName);
  const attachmentViewable = attachmentKind !== null;

  return (
    <div className="kg-request">
      <div className="kg-request__row">
        <div>
          <p className="kg-request__title">{request.datasetTitle}</p>
          <p className="kg-request__meta">
            {mode === "owner" ? `ผู้ขอ: ${request.requesterName}` : `รหัสคำขอ: ${request.accessRequestId}`} ·{" "}
            {new Date(request.requestDate).toLocaleString("th-TH")}
          </p>
        </div>
        <span className={`kg-tag ${STATUS_TAG[request.status]}`}>{STATUS_LABEL[request.status]}</span>
      </div>

      {request.previousRequestId && (
        <p className="kg-request__meta">ส่งใหม่ต่อจากคำขอ {request.previousRequestId}</p>
      )}

      {request.reason && <p className="kg-request__reason">เหตุผล: {request.reason}</p>}

      {request.status === "REJECTED" && request.rejectReason && (
        <p className="kg-request__reason">เหตุผลที่ปฏิเสธ: {request.rejectReason}</p>
      )}

      {mode !== "owner" && request.attachmentFileName && (
        <p className="kg-request__meta">ไฟล์แนบ: {request.attachmentFileName}</p>
      )}

      {attachmentError && <p className="kg-request__reason" style={{ color: "var(--kg-red)" }}>{attachmentError}</p>}

      <div className="kg-request__actions">
        <Link to={`/dataset/${request.datasetId}`} className="kg-btn kg-btn-outline kg-btn-sm">
          ดูรายละเอียดชุดข้อมูล
        </Link>

        {mode === "owner" && request.attachmentFileName && attachmentViewable && (
          <button
            className="kg-btn kg-btn-outline kg-btn-sm"
            onClick={() => setShowPreview(true)}
          >
            {attachmentKind === "image" ? "🖼️" : "📄"} ดูรายละเอียดคำขอเพิ่มเติม
          </button>
        )}

        {/* ผู้ยื่นคำขอดูตัวอย่างไฟล์ที่ตัวเองแนบได้ (เปิดดูอย่างเดียว) */}
        {mode === "mine" && request.attachmentFileName && attachmentViewable && (
          <button className="kg-btn kg-btn-outline kg-btn-sm" onClick={() => setShowPreview(true)}>
            {attachmentKind === "image" ? "🖼️" : "📄"} ดูตัวอย่างไฟล์แนบ
          </button>
        )}

        {/* ไฟล์ที่ดู/ซูมในระบบได้ไม่มีปุ่มดาวน์โหลด; ชนิดอื่น (เช่น Word) ยังต้องดาวน์โหลดเพื่อเปิดดู */}
        {mode === "owner" && request.attachmentFileName && !attachmentViewable && (
          <button
            className="kg-btn kg-btn-outline kg-btn-sm"
            onClick={handleDownloadAttachment}
            disabled={downloadingAttachment}
          >
            {downloadingAttachment ? "กำลังดาวน์โหลด..." : `📎 ${request.attachmentFileName}`}
          </button>
        )}

        {mode === "mine" && request.status === "REJECTED" && onResend && !request.resent && (
          <button className="kg-btn kg-btn-primary kg-btn-sm" onClick={() => onResend(request)}>
            ส่งคำขอใหม่
          </button>
        )}
        {mode === "mine" && request.status === "REJECTED" && request.resent && (
          <span className="kg-tag kg-tag--neutral">ส่งคำขอใหม่แล้ว</span>
        )}
      </div>

      {showPreview && (
        <AttachmentPreviewModal
          requestId={request.accessRequestId}
          fileName={request.attachmentFileName}
          title={mode === "owner" ? "รายละเอียดคำขอเพิ่มเติม" : "ตัวอย่างไฟล์แนบ"}
          onClose={() => setShowPreview(false)}
        />
      )}

      {mode === "owner" && request.status === "PENDING" && (
        <>
          <div className="kg-request__actions">
            <button className="kg-btn kg-btn-gold kg-btn-sm" onClick={handleApprove} disabled={submitting}>
              อนุมัติ
            </button>
            <button
              className="kg-btn kg-btn-danger kg-btn-sm"
              onClick={() => setShowRejectBox((v) => !v)}
              disabled={submitting}
            >
              ปฏิเสธ
            </button>
          </div>

          {showRejectBox && (
            <div className="kg-reject-inline">
              <textarea
                placeholder="ระบุเหตุผลที่ปฏิเสธ"
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
              />
              <button
                className="kg-btn kg-btn-danger kg-btn-sm"
                onClick={handleReject}
                disabled={submitting || !rejectReason.trim()}
              >
                ยืนยัน
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
