import { useState } from "react";
import { Link } from "react-router-dom";
import FileViewer from "./FileViewer";
import { fetchFileBlob } from "../api/dataset";
import { getAttachmentKind } from "../utils/attachmentKind";
import "../styles/adminReport.css";

const STATUS_LABEL = {
  PENDING: "รอตรวจสอบรายงาน",
  CONFIRMED: "ไฟล์ถูกระงับ · รอเจ้าของแก้ไข",
  OWNER_FIXED: "รอตรวจสอบการแก้ไข",
  RESOLVED: "ปิดเคสแล้ว",
  REJECTED: "ตีกลับ · รอแก้ไขใหม่",
};

const STATUS_TAG = {
  PENDING: "kg-tag--pending",
  CONFIRMED: "kg-tag--rejected",
  OWNER_FIXED: "kg-tag--neutral",
  RESOLVED: "kg-tag--approved",
  REJECTED: "kg-tag--rejected",
};

// สีขอบซ้ายของการ์ดตามสถานะ: เหลือง=รอตรวจรายงาน, เขียว=รอตรวจการแก้ไข, แดง=ไฟล์มีปัญหา, เทา=ปิดเคส
const STATUS_ACCENT = {
  PENDING: "kg-rpt--pending",
  OWNER_FIXED: "kg-rpt--fixed",
  CONFIRMED: "kg-rpt--problem",
  REJECTED: "kg-rpt--problem",
  RESOLVED: "kg-rpt--done",
};

function formatTime(value) {
  if (!value) return "-";
  return new Date(value).toLocaleString("th-TH", { dateStyle: "medium", timeStyle: "short" });
}

const ROLE_META = {
  old: { badge: "ไฟล์เดิม", note: "ถูกแทนที่แล้ว · เก็บเป็นประวัติ" },
  new: { badge: "ไฟล์ใหม่", note: "ไฟล์ที่เจ้าของส่งมาแก้ไข · ยังถูกระงับจนกว่าจะอนุมัติ" },
};

/** การ์ดไฟล์หนึ่งไฟล์: ป้ายบทบาท ชื่อ ขนาด เวลาอัปโหลด และปุ่มดูตัวอย่าง (แอดมินเปิดได้แม้เป็นไฟล์เก่า) */
function FileCard({ role, name, size, uploadedAt, open, onToggle }) {
  const meta = ROLE_META[role];
  const viewable = getAttachmentKind(name) !== null;

  return (
    <div className={`kg-cmp-card kg-cmp-card--${role}`}>
      <span className="kg-cmp-badge">{meta.badge}</span>
      <div className="kg-cmp-note">{meta.note}</div>
      <div className="kg-cmp-name" title={name}>{name}</div>
      <dl className="kg-cmp-facts">
        <dt>ขนาด</dt>
        <dd>{size || "-"}</dd>
        <dt>อัปโหลดเมื่อ</dt>
        <dd>{formatTime(uploadedAt)}</dd>
      </dl>
      {viewable && (
        <button className="kg-btn kg-btn-outline kg-btn-sm" onClick={onToggle}>
          {open ? "ซ่อนตัวอย่าง" : "ดูตัวอย่าง"}
        </button>
      )}
    </div>
  );
}

/** ตัวอย่างไฟล์ที่เปิดอยู่ — เปิดทั้งสองไฟล์จะวางเทียบกันซ้าย (เดิม) / ขวา (ใหม่) */
function PreviewArea({ items, datasetId }) {
  if (items.length === 0) return null;
  return (
    <div className={`kg-cmp-previews ${items.length > 1 ? "kg-cmp-previews--two" : ""}`}>
      {items.map((it) => (
        <div key={it.role} className={`kg-cmp-preview kg-cmp-preview--${it.role}`}>
          <div className="kg-cmp-preview__title">
            <span className="kg-cmp-badge">{ROLE_META[it.role].badge}</span>
            <span>{it.name}</span>
          </div>
          <div className="kg-file-preview" style={{ borderRadius: 8 }}>
            <FileViewer
              fileName={it.name}
              fetchBlob={() => fetchFileBlob(datasetId, it.fileId, "raw")}
              maxHeight="50vh"
            />
          </div>
        </div>
      ))}
    </div>
  );
}

/** เทียบไฟล์เดิม (เก็บเป็นประวัติ) กับไฟล์ใหม่ที่เจ้าของส่งมาแทนที่ เพื่อให้แอดมินยืนยันว่าแก้จริง */
function ReportFileCompare({ report }) {
  const [openOld, setOpenOld] = useState(false);
  const [openNew, setOpenNew] = useState(false);
  const changed = report.fileSha && report.replacedFileSha && report.fileSha !== report.replacedFileSha;

  const previews = [];
  if (openOld) previews.push({ role: "old", name: report.replacedFileName, fileId: report.replacedFileId });
  if (openNew) previews.push({ role: "new", name: report.fileName, fileId: report.fileId });

  return (
    <div className="kg-rpt__block">
      <div className="kg-cmp-head">
        <span className="kg-rpt__label">การแก้ไขของเจ้าของข้อมูล</span>
        <span className={`kg-tag ${changed ? "kg-tag--approved" : "kg-tag--rejected"}`}>
          {changed ? "เนื้อไฟล์ต่างจากไฟล์เดิมจริง" : "ยืนยันไม่ได้ว่าเนื้อไฟล์ต่างกัน"}
        </span>
      </div>

      <div className="kg-cmp-grid">
        <FileCard
          role="old"
          name={report.replacedFileName}
          size={report.replacedFileSize}
          uploadedAt={report.replacedFileUploadedAt}
          open={openOld}
          onToggle={() => setOpenOld((v) => !v)}
        />
        <div className="kg-cmp-arrow" aria-hidden="true">→</div>
        <FileCard
          role="new"
          name={report.fileName}
          size={report.fileSize}
          uploadedAt={report.fileUploadedAt}
          open={openNew}
          onToggle={() => setOpenNew((v) => !v)}
        />
      </div>

      <PreviewArea items={previews} datasetId={report.datasetId} />
    </div>
  );
}

/** หน้าต่างรายละเอียดรายงาน: เทียบไฟล์ + ปุ่มตัดสินใจ (จัดการรายงานทั้งหมดทำที่นี่) */
function ReportDetailModal({ report, onClose, onApprove, onReject, onConfirm, onDismiss, onManageDataset }) {
  const [showRejectBox, setShowRejectBox] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [showDismissBox, setShowDismissBox] = useState(false);
  const [dismissReason, setDismissReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const canReview = report.status === "OWNER_FIXED";
  const canTriage = report.status === "PENDING";

  // ทำรายการสำเร็จแล้วปิดหน้าต่าง (รายการในหน้าหลักจะโหลดใหม่เอง); ถ้าล้มเหลวให้แสดงข้อความและค้างไว้
  async function run(action) {
    setError("");
    setSubmitting(true);
    try {
      await action();
      onClose();
    } catch (err) {
      setError(err.message || "ทำรายการไม่สำเร็จ");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="kg-modal-overlay" onClick={onClose}>
      <div className="kg-modal kg-rpt-modal" onClick={(e) => e.stopPropagation()}>
        <div className="kg-rpt__head">
          <div style={{ minWidth: 0 }}>
            <p className="kg-rpt__file">{report.fileName || report.datasetTitle}</p>
            {report.fileName && <p className="kg-rpt__dataset">ชุดข้อมูล: {report.datasetTitle}</p>}
            <p className="kg-rpt__meta">
              รายงานโดย {report.reporterName} · {formatTime(report.reportDate)}
            </p>
          </div>
          <span className={`kg-tag kg-rpt__status ${STATUS_TAG[report.status]}`}>{STATUS_LABEL[report.status]}</span>
        </div>

        {error && <div className="kg-banner kg-banner--error" style={{ marginTop: 14 }}>{error}</div>}

        <div className="kg-rpt__block">
          <span className="kg-rpt__label">ปัญหาที่ถูกรายงาน</span>
          <p className="kg-rpt__text">{report.reason}</p>
        </div>

        {report.status === "REJECTED" && report.adminFeedback && (
          <div className="kg-rpt__block">
            <span className="kg-rpt__label">เหตุผลที่เคยตีกลับ</span>
            <p className="kg-rpt__text kg-rpt__text--warn">{report.adminFeedback}</p>
          </div>
        )}

        {report.replacedFileId && <ReportFileCompare report={report} />}

        <div className="kg-rpt__footer">
          <div className="kg-rpt__links">
            <Link to={`/dataset/${report.datasetId}`} className="kg-btn kg-btn-outline kg-btn-sm">
              ดูรายละเอียดชุดข้อมูล
            </Link>
            {onManageDataset && (
              <button
                className="kg-btn kg-btn-outline kg-btn-sm"
                onClick={() => {
                  onClose();
                  onManageDataset(report.datasetId);
                }}
              >
                จัดการชุดข้อมูล
              </button>
            )}
          </div>

          <div className="kg-rpt__decide">
            {canTriage && (
              <>
                <button
                  className="kg-btn kg-btn-outline kg-btn-sm"
                  onClick={() => setShowDismissBox((v) => !v)}
                  disabled={submitting}
                >
                  ไม่พบปัญหา (ปิดรายงาน)
                </button>
                <button
                  className="kg-btn kg-btn-danger kg-btn-sm"
                  onClick={() => run(() => onConfirm(report.reportId))}
                  disabled={submitting}
                >
                  ยืนยันว่ามีปัญหา (ระงับไฟล์)
                </button>
              </>
            )}
            {canReview && (
              <>
                <button
                  className="kg-btn kg-btn-danger kg-btn-sm"
                  onClick={() => setShowRejectBox((v) => !v)}
                  disabled={submitting}
                >
                  ไม่ผ่าน
                </button>
                <button
                  className="kg-btn kg-btn-gold kg-btn-sm"
                  onClick={() => run(() => onApprove(report.reportId))}
                  disabled={submitting}
                >
                  ผ่าน (ปิดเคส)
                </button>
              </>
            )}
            <button className="kg-btn kg-btn-outline kg-btn-sm" onClick={onClose}>
              ปิด
            </button>
          </div>

          {canTriage && showDismissBox && (
            <div className="kg-reject-inline">
              <textarea
                placeholder="ระบุเหตุผลที่ไม่พบปัญหา"
                value={dismissReason}
                onChange={(e) => setDismissReason(e.target.value)}
              />
              <button
                className="kg-btn kg-btn-outline kg-btn-sm"
                onClick={() => run(() => onDismiss(report.reportId, dismissReason.trim()))}
                disabled={submitting || !dismissReason.trim()}
              >
                ยืนยันปิดรายงาน
              </button>
            </div>
          )}

          {canReview && showRejectBox && (
            <div className="kg-reject-inline">
              <textarea
                placeholder="ระบุเหตุผลที่ไม่ผ่าน เพื่อส่งกลับให้เจ้าของข้อมูลแก้ไข"
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
              />
              <button
                className="kg-btn kg-btn-danger kg-btn-sm"
                onClick={() => run(() => onReject(report.reportId, feedback.trim()))}
                disabled={submitting || !feedback.trim()}
              >
                ยืนยันตีกลับ
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/** รายงาน 1 แถว (กะทัดรัด) — กด "ดูรายละเอียด" เพื่อเทียบไฟล์และจัดการ */
export default function AdminReportTile({ report, onApprove, onReject, onConfirm, onDismiss, onManageDataset }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      {/* กดที่แถวหรือปุ่ม "ดูรายละเอียด" ก็เปิดหน้าต่างจัดการได้ (ปุ่มไว้สำหรับคีย์บอร์ด) */}
      <div className={`kg-request kg-rpt-row ${STATUS_ACCENT[report.status] || ""}`} onClick={() => setOpen(true)}>
        <div className="kg-rpt-row__filecol">
          <p className="kg-rpt-row__file" title={report.fileName || report.datasetTitle}>
            {report.fileName || report.datasetTitle}
          </p>
          {report.fileName && (
            <p className="kg-rpt-row__sub" title={report.datasetTitle}>
              {report.datasetTitle}
            </p>
          )}
        </div>
        <p className="kg-rpt-row__reason" title={report.reason}>
          {report.reason}
        </p>
        <div className="kg-rpt-row__meta">
          <span>{report.reporterName}</span>
          <span>{formatTime(report.reportDate)}</span>
        </div>
        <span className={`kg-tag kg-rpt-row__status ${STATUS_TAG[report.status]}`}>{STATUS_LABEL[report.status]}</span>
        <button className="kg-btn kg-btn-primary kg-btn-sm" onClick={() => setOpen(true)}>
          ดูรายละเอียด
        </button>
      </div>

      {open && (
        <ReportDetailModal
          report={report}
          onClose={() => setOpen(false)}
          onApprove={onApprove}
          onReject={onReject}
          onConfirm={onConfirm}
          onDismiss={onDismiss}
          onManageDataset={onManageDataset}
        />
      )}
    </>
  );
}
