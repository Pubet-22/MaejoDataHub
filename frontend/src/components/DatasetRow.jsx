import { Link } from "react-router-dom";
import { thumbnailGradient, initialsOf } from "../utils/colorHash";

const VISIBILITY_LABEL = { PUBLIC: "Public", PRIVATE: "Private" };
const VISIBILITY_TAG = { PUBLIC: "kg-tag--public", PRIVATE: "kg-tag--private" };

export default function DatasetRow({
  dataset,
  isOwner,
  isAdmin,
  hasAccess,
  onEdit,
  onDelete,
  onRequestAccess,
  onModerate,
  previewOnlyIfPrivate,
  onPreviewPrivate,
}) {
  // เฉพาะหน้าค้นหาของ User: ชุดข้อมูล Private ที่ไม่ใช่เจ้าของ "และยังไม่ได้รับสิทธิ์"
  // -> เปิด teaser modal (แสดงแค่ตัวอย่างไฟล์) แทนที่จะเข้าหน้ารายละเอียดเต็ม
  // ถ้าได้รับอนุมัติแล้ว ให้ปฏิบัติเหมือนชุดข้อมูล Public ทุกอย่าง
  const usesPrivatePreview =
    previewOnlyIfPrivate &&
    dataset.visibility === "PRIVATE" &&
    !isOwner &&
    !hasAccess &&
    onPreviewPrivate;

  return (
    <div className="kg-row">
      <div className="kg-row__thumb" style={{ background: thumbnailGradient(dataset.category || dataset.title) }}>
        {initialsOf(dataset.category || dataset.title)}
      </div>

      <div className="kg-row__body">
        <div className="kg-row__top">
          {usesPrivatePreview ? (
            <button
              type="button"
              className="kg-row__title-link"
              style={{ background: "none", border: "none", padding: 0, cursor: "pointer", textAlign: "left" }}
              onClick={() => onPreviewPrivate(dataset)}
            >
              <h3 className="kg-row__title">{dataset.title}</h3>
            </button>
          ) : (
            <Link to={`/dataset/${dataset.datasetId}`} className="kg-row__title-link">
              <h3 className="kg-row__title">{dataset.title}</h3>
            </Link>
          )}
          <span className={`kg-tag ${VISIBILITY_TAG[dataset.visibility]}`}>
            {VISIBILITY_LABEL[dataset.visibility]}
          </span>
          {dataset.category && <span className="kg-tag kg-tag--neutral">{dataset.category}</span>}
          {dataset.visibility === "PRIVATE" && !isOwner && hasAccess && (
            <span className="kg-tag kg-tag--approved">ได้รับสิทธิ์แล้ว</span>
          )}
          {dataset.status && dataset.status !== "ACTIVE" && (
            <span className="kg-tag kg-tag--rejected">{dataset.status === "BLOCKED" ? "HIDDEN" : dataset.status}</span>
          )}
          {(isOwner || isAdmin) && dataset.reportedFileCount > 0 && (
            <span className="kg-tag kg-tag--pending">ไฟล์ถูกรายงาน {dataset.reportedFileCount}</span>
          )}
          {(isOwner || isAdmin) && dataset.hiddenFileCount > 0 && (
            <span className="kg-tag kg-tag--rejected">ไฟล์ถูกระงับ {dataset.hiddenFileCount}</span>
          )}
        </div>

        <p className="kg-row__desc">{dataset.description}</p>

        <div className="kg-row__meta">
          <span>อัปโหลดโดย {dataset.ownerName}</span>
          <span>อัปเดตล่าสุด {new Date(dataset.lastEdit || dataset.uploadDate).toLocaleDateString("th-TH")}</span>
          {dataset.files?.length > 0 && <span>ไฟล์ทั้งหมด {dataset.files.length} ไฟล์</span>}
        </div>
      </div>

      <div className="kg-row__actions">
        <div className="kg-row__actions-buttons">
          {usesPrivatePreview ? (
            <button className="kg-btn kg-btn-outline kg-btn-sm" onClick={() => onPreviewPrivate(dataset)}>
              ดูตัวอย่างไฟล์
            </button>
          ) : (
            <Link to={`/dataset/${dataset.datasetId}`} className="kg-btn kg-btn-outline kg-btn-sm">
              ดูรายละเอียด
            </Link>
          )}

          {isOwner && (
            <>
              <button className="kg-btn kg-btn-gold kg-btn-sm" onClick={() => onEdit(dataset)}>
                แก้ไข
              </button>
              <button className="kg-btn kg-btn-danger kg-btn-sm" onClick={() => onDelete(dataset)}>
                ลบ
              </button>
            </>
          )}

          {!isOwner && dataset.visibility === "PRIVATE" && !isAdmin && !hasAccess && (
            <button className="kg-btn kg-btn-primary kg-btn-sm" onClick={() => onRequestAccess(dataset)}>
              ขอสิทธิ์ดาวน์โหลด
            </button>
          )}

          {isAdmin && (
            <button className="kg-btn kg-btn-danger kg-btn-sm" onClick={() => onModerate(dataset)}>
              จัดการ (แอดมิน)
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
