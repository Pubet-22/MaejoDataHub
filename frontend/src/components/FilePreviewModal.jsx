import FileViewer from "./FileViewer";

/** หน้าต่าง (modal) ครอบตัวดูไฟล์ — ใช้กับไฟล์แนบของคำขอ */
export default function FilePreviewModal({ title, subtitle, fileName, fileType, fetchBlob, onClose }) {
  return (
    <div className="kg-modal-overlay" onClick={onClose}>
      <div className="kg-modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 820, width: "92vw" }}>
        <h3 className="kg-modal__title">{title}</h3>
        <p className="kg-modal__subtitle">{subtitle}</p>

        <FileViewer fileName={fileName} fileType={fileType} fetchBlob={fetchBlob} />

        <div className="kg-modal__actions">
          <button className="kg-btn kg-btn-outline" onClick={onClose}>
            ปิด
          </button>
        </div>
      </div>
    </div>
  );
}
