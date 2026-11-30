export default function ConfirmDialog({ title, message, confirmLabel = "ยืนยัน", danger, onConfirm, onCancel }) {
  return (
    <div className="kg-modal-overlay" onClick={onCancel}>
      <div className="kg-modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 380 }}>
        <h3 className="kg-modal__title">{title}</h3>
        <p className="kg-modal__subtitle">{message}</p>
        <div className="kg-modal__actions">
          <button className="kg-btn kg-btn-outline" onClick={onCancel}>
            ยกเลิก
          </button>
          <button className={`kg-btn ${danger ? "kg-btn-danger" : "kg-btn-primary"}`} onClick={onConfirm}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
