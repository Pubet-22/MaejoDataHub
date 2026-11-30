import { useEffect, useState } from "react";
import { getDatasetVersions, fetchFileBlob } from "../api/dataset";
import { getAttachmentKind } from "../utils/attachmentKind";
import FilePreviewModal from "./FilePreviewModal";

const CHANGE_LABEL = {
  INITIAL: "อัปโหลดครั้งแรก",
  ADD: "เพิ่มไฟล์",
  REPLACE: "แทนที่ไฟล์",
  DELETE: "ลบไฟล์",
};

const ACTION_LABEL = { ADDED: "เพิ่ม", REMOVED: "นำออก" };

function formatDateTime(value) {
  if (!value) return "-";
  return new Date(value).toLocaleString("th-TH", { dateStyle: "medium", timeStyle: "short" });
}

/**
 * หน้าต่างประวัติการแก้ไข (File Versioning) — เจ้าของข้อมูลและแอดมินเท่านั้น
 * แต่ละ Version แสดงชื่อไฟล์ที่ถูกเพิ่ม/นำออก พร้อมปุ่มดูตัวอย่างและดาวน์โหลด
 * (ไฟล์เก่าที่ถูกแทนที่หรือลบยังเก็บไว้จริงเพื่อการตรวจสอบย้อนหลัง)
 */
export default function VersionHistoryModal({ datasetId, onClose }) {
  const [versions, setVersions] = useState(null);
  const [error, setError] = useState("");
  const [busyFileId, setBusyFileId] = useState("");
  const [preview, setPreview] = useState(null);

  useEffect(() => {
    let cancelled = false;
    getDatasetVersions(datasetId)
      .then((res) => {
        if (!cancelled) setVersions(res.data);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      });
    return () => {
      cancelled = true;
    };
  }, [datasetId]);

  async function handleDownload(file) {
    setError("");
    setBusyFileId(file.fileId);
    try {
      const blob = await fetchFileBlob(datasetId, file.fileId, "download");
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = file.fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyFileId("");
    }
  }

  return (
    <div className="kg-modal-overlay" onClick={onClose}>
      <div className="kg-modal kg-vh-modal" onClick={(e) => e.stopPropagation()}>
        <h3 className="kg-modal__title">ประวัติการแก้ไข</h3>
        <p className="kg-modal__subtitle">
          ทุกครั้งที่เพิ่ม แทนที่ หรือลบไฟล์ ระบบจะสร้าง Version ใหม่ ผู้ใช้ทั่วไปเห็นและดาวน์โหลดได้เฉพาะไฟล์ใน Version ล่าสุด (Active)
        </p>

        {error && <div className="kg-banner kg-banner--error">{error}</div>}
        {!versions && !error && <div className="kg-loading">กำลังโหลด...</div>}

        {versions && (
          <div className="kg-vh-table" role="table">
            <div className="kg-vh-head" role="row">
              <span role="columnheader">Version</span>
              <span role="columnheader">ชื่อไฟล์</span>
              <span role="columnheader">ผู้ทำรายการ / เวลา</span>
            </div>

            {versions.map((v) => (
              <div key={v.versionId} className="kg-vh-row" role="row">
                <div className="kg-vh-cell kg-vh-cell--version" role="cell">
                  <strong>Version {v.versionNumber}</strong>
                  <span className={`kg-tag ${v.active ? "kg-tag--approved" : "kg-tag--neutral"}`}>
                    {v.active ? "Active" : "เก่า"}
                  </span>
                </div>

                <div className="kg-vh-cell kg-vh-cell--files" role="cell">
                  <div className="kg-vh-change">
                    {CHANGE_LABEL[v.changeType] || v.changeType}
                    {v.addedCount > 0 && <span className="kg-vh-plus"> · +{v.addedCount} ไฟล์ใหม่</span>}
                    {v.removedCount > 0 && <span className="kg-vh-minus"> · −{v.removedCount} นำออก</span>}
                  </div>

                  {v.files.length === 0 && <div className="kg-vh-empty">ไม่มีรายการไฟล์</div>}

                  {v.files.map((f) => {
                    const previewable = getAttachmentKind(f.fileName, f.fileType) !== null;
                    return (
                      <div key={`${f.fileId}-${f.action}`} className="kg-vh-file">
                        <span className={`kg-vh-action kg-vh-action--${f.action.toLowerCase()}`}>
                          {ACTION_LABEL[f.action]}
                        </span>
                        <span className="kg-vh-file__name" title={f.fileName}>
                          {f.fileName}
                          {f.fileSize && <em> · {f.fileSize}</em>}
                        </span>
                        <span className="kg-vh-file__buttons">
                          {previewable && (
                            <button className="kg-btn kg-btn-outline kg-btn-sm" onClick={() => setPreview(f)}>
                              ดูตัวอย่าง
                            </button>
                          )}
                          <button
                            className="kg-btn kg-btn-outline kg-btn-sm"
                            onClick={() => handleDownload(f)}
                            disabled={busyFileId === f.fileId}
                          >
                            {busyFileId === f.fileId ? "กำลังโหลด..." : "ดาวน์โหลด"}
                          </button>
                        </span>
                      </div>
                    );
                  })}
                </div>

                <div className="kg-vh-cell kg-vh-cell--meta" role="cell">
                  <span>{v.createdBy}</span>
                  <span className="kg-vh-time">{formatDateTime(v.createdAt)}</span>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="kg-modal__actions">
          <button className="kg-btn kg-btn-outline" onClick={onClose}>
            ปิด
          </button>
        </div>
      </div>

      {preview && (
        <div onClick={(e) => e.stopPropagation()}>
          <FilePreviewModal
            title={preview.fileName}
            subtitle={preview.fileSize || ""}
            fileName={preview.fileName}
            fileType={preview.fileType}
            fetchBlob={() => fetchFileBlob(datasetId, preview.fileId, "raw")}
            onClose={() => setPreview(null)}
          />
        </div>
      )}
    </div>
  );
}
