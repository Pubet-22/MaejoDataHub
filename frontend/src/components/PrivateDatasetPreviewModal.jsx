export default function PrivateDatasetPreviewModal({ dataset, onClose, onRequestAccess }) {
  return (
    <div className="kg-modal-overlay" onClick={onClose}>
      <div className="kg-modal" onClick={(e) => e.stopPropagation()}>
        <span className="kg-tag kg-tag--private">Private</span>
        <h3 className="kg-modal__title" style={{ marginTop: 8 }}>
          {dataset.title}
        </h3>
        <p className="kg-modal__subtitle">
          อัปโหลดโดย {dataset.ownerName} · {dataset.category || "ไม่ระบุหมวดหมู่"}
        </p>

        <div className="kg-banner" style={{ background: "#fdf3dc", color: "#8a6d1f", borderColor: "#f0dca0" }}>
          ชุดข้อมูลนี้เป็นข้อมูลส่วนตัว แสดงได้เฉพาะรายชื่อไฟล์ตัวอย่างเท่านั้น
          ต้องขอสิทธิ์ก่อนจึงจะดูรายละเอียด ดูตัวอย่างเนื้อหา หรือดาวน์โหลดไฟล์ได้
        </div>

        <div className="kg-detail-row">
          <span className="kg-detail-row__label">ไฟล์ในชุดข้อมูลนี้</span>
          {dataset.files && dataset.files.length > 0 ? (
            <ul style={{ margin: "6px 0 0", paddingLeft: 18, fontSize: 13.5, lineHeight: 1.8 }}>
              {dataset.files.map((f) => (
                <li key={f.fileId}>
                  {f.fileName} <span style={{ color: "var(--kg-text-soft)" }}>({f.fileSize})</span>
                </li>
              ))}
            </ul>
          ) : (
            <span className="kg-detail-row__value">ไม่มีข้อมูลไฟล์</span>
          )}
        </div>

        <div className="kg-modal__actions">
          <button className="kg-btn kg-btn-outline" onClick={onClose}>
            ปิด
          </button>
          <button
            className="kg-btn kg-btn-primary"
            onClick={() => {
              onClose();
              onRequestAccess(dataset);
            }}
          >
            ขอสิทธิ์ดาวน์โหลด
          </button>
        </div>
      </div>
    </div>
  );
}
