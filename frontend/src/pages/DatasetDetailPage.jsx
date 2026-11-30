import { useEffect, useRef, useState } from "react";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import DashboardShell from "../components/DashboardShell";
import RequestAccessModal from "../components/RequestAccessModal";
import ReportModal from "../components/ReportModal";
import ConfirmDialog from "../components/ConfirmDialog";
import FileViewer from "../components/FileViewer";
import FileActionMenu from "../components/FileActionMenu";
import VersionHistoryModal from "../components/VersionHistoryModal";
import { getAttachmentKind } from "../utils/attachmentKind";
import DatasetMetaForm from "../components/DatasetMetaForm";
import { getSession } from "../utils/session";
import { viewDataset, editDataset, fetchFileBlob, addFiles, deleteDatasetFile, replaceDatasetFile, fetchDownloadAllBlob } from "../api/dataset";
import { myAccessRequests } from "../api/accessRequest";
import { thumbnailGradient, initialsOf } from "../utils/colorHash";

const VISIBILITY_LABEL = { PUBLIC: "Public", PRIVATE: "Private" };
const VISIBILITY_TAG = { PUBLIC: "kg-tag--public", PRIVATE: "kg-tag--private" };

function formatUploadTime(value) {
  if (!value) return null;
  return new Date(value).toLocaleString("th-TH", { dateStyle: "medium", timeStyle: "short" });
}

/** แถวไฟล์เดียว พร้อมปุ่มดูตัวอย่าง/ดาวน์โหลด และ panel แสดงผล preview */
function FileRow({ datasetId, file, canReport, onReport, showFlags, isOwner, canDelete, onDelete, onReplace }) {
  const [showPreview, setShowPreview] = useState(false);
  const [replacing, setReplacing] = useState(false);
  const replaceInputRef = useRef(null);
  // ไฟล์ที่ถูกรายงาน (รอตรวจสอบ) หรือถูกระงับ: ผู้ใช้ทั่วไปดู/ดาวน์โหลด/รายงานไม่ได้เลย (เจ้าของ/แอดมินยังใช้ได้)
  const locked = (!!file.hidden || !!file.reported) && !showFlags;
  // สถิติของไฟล์ที่ถูกรายงาน/ระงับจะไม่แสดง (และไม่นับในยอดรวมของชุดข้อมูล)
  const statsHidden = !!file.hidden || !!file.reported;
  const uploadedLabel = formatUploadTime(file.uploadedAt);
  const [downloadError, setDownloadError] = useState("");
  const [downloading, setDownloading] = useState(false);

  // มีปุ่ม "ดูตัวอย่าง" เฉพาะไฟล์ชนิดที่เปิดดูได้ (รูป, PDF, CSV/Excel, ข้อความ)
  const previewable = getAttachmentKind(file.fileName, file.fileType) !== null;

  // แทนที่ไฟล์ที่ถูกรายงานด้วยไฟล์ที่แก้แล้ว (ระบบส่งให้แอดมินตรวจสอบอัตโนมัติ)
  async function handleReplacePick(e) {
    const picked = e.target.files?.[0];
    e.target.value = "";
    if (!picked) return;
    setDownloadError("");
    setReplacing(true);
    try {
      await onReplace(file, picked);
    } catch (err) {
      setDownloadError(err.message);
    } finally {
      setReplacing(false);
    }
  }

  async function handleDownload() {
    setDownloadError("");
    setDownloading(true);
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
      setDownloadError(err.message);
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className="kg-file-row">
      <div className="kg-file-row__main">
        <div className="kg-file-row__info">
          <div className="kg-file-row__icon">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
            </svg>
          </div>
          <div style={{ minWidth: 0 }}>
            <div className="kg-file-row__name" title={file.fileName}>
              {file.fileName}
              {file.hidden && (
                <span className="kg-tag kg-tag--rejected" style={{ marginLeft: 8 }}>ถูกระงับ</span>
              )}
              {showFlags && file.reported && (
                <span className="kg-tag kg-tag--pending" style={{ marginLeft: 8 }}>
                  {file.replaceable ? "ถูกรายงาน" : "รอแอดมินตรวจสอบ"}
                </span>
              )}
            </div>
            <div className="kg-file-row__meta">
              {file.fileSize}
              {uploadedLabel && ` · อัปโหลด ${uploadedLabel}`}
              {!statsHidden && ` · ดาวน์โหลด ${file.downloadedCount ?? 0} ครั้ง`}
            </div>
          </div>
        </div>

        {locked ? (
          file.hidden ? (
            <span className="kg-tag kg-tag--rejected">ระงับการใช้งานชั่วคราว</span>
          ) : (
            <span className="kg-tag kg-tag--pending">ไฟล์ถูกรายงาน กำลังรอการตรวจสอบ</span>
          )
        ) : (
          <>
          {/* ช่องปุ่มคงที่ 3 ช่อง: ดูตัวอย่าง | ดาวน์โหลด | รายงาน/ลบ — ตำแหน่งตรงกันทุกไฟล์ */}
          {/* เจ้าของ/แอดมินมี 2 ช่อง (ไม่มีปุ่มรายงาน) ผู้ใช้ทั่วไปมี 3 ช่อง — ชิดขอบขวาเสมอ */}
          <div className={`kg-file-row__actions ${isOwner || !canReport ? "kg-file-row__actions--two" : ""}`}>
            <span className="kg-file-row__slot">
              {previewable && (
                <button className="kg-btn kg-btn-outline kg-btn-sm" onClick={() => setShowPreview((v) => !v)}>
                  {showPreview ? "ซ่อนตัวอย่าง" : "ดูตัวอย่าง"}
                </button>
              )}
            </span>

            {isOwner ? (
              // เจ้าของ: รวมดาวน์โหลด / แทนที่ไฟล์ / ลบไฟล์ ไว้ในเมนู "จัดการไฟล์"
              <span className="kg-file-row__slot">
                <input ref={replaceInputRef} type="file" onChange={handleReplacePick} style={{ display: "none" }} />
                <FileActionMenu
                  busy={downloading || replacing}
                  items={[
                    { label: "ดาวน์โหลด", onClick: handleDownload },
                    file.replaceable && {
                      label: "แทนที่ไฟล์",
                      hint: "ส่งไฟล์ที่แก้แล้วให้แอดมินตรวจสอบ",
                      onClick: () => replaceInputRef.current?.click(),
                    },
                    {
                      label: "ลบไฟล์",
                      danger: true,
                      disabled: !canDelete,
                      hint:
                        file.downloadedCount > 0
                          ? "มีผู้ดาวน์โหลดแล้ว ลบไม่ได้"
                          : !canDelete
                          ? "ต้องมีอย่างน้อย 1 ไฟล์"
                          : undefined,
                      onClick: () => onDelete(file),
                    },
                  ]}
                />
              </span>
            ) : (
              <>
                <span className="kg-file-row__slot">
                  <button className="kg-btn kg-btn-primary kg-btn-sm" onClick={handleDownload} disabled={downloading}>
                    {downloading ? "กำลังโหลด..." : "ดาวน์โหลด"}
                  </button>
                </span>
                {canReport && (
                  <span className="kg-file-row__slot">
                    <button className="kg-btn kg-btn-outline kg-btn-sm" onClick={() => onReport(file)}>
                      รายงานไฟล์
                    </button>
                  </span>
                )}
              </>
            )}
          </div>
          </>
        )}
      </div>

      {downloadError && (
        <div className="kg-file-preview">
          <div className="kg-banner kg-banner--error" style={{ margin: 0 }}>
            {downloadError}
          </div>
        </div>
      )}

      {/* ตัวอย่างแสดงใต้แถวไฟล์เหมือนเดิม แต่ซูมเข้า/ออกได้ */}
      {showPreview && (
        <div className="kg-file-preview">
          <FileViewer
            fileName={file.fileName}
            fileType={file.fileType}
            fetchBlob={() => fetchFileBlob(datasetId, file.fileId, "raw")}
            maxHeight="60vh"
          />
        </div>
      )}
    </div>
  );
}

/** Modal สำหรับเจ้าของข้อมูลเพิ่มไฟล์ (หลายไฟล์ได้) เข้าไปในชุดข้อมูลเดิม */
function AddFileModal({ datasetId, onClose, onSuccess }) {
  const [files, setFiles] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    if (files.length === 0) {
      setError("กรุณาเลือกไฟล์ที่ต้องการเพิ่มอย่างน้อย 1 ไฟล์");
      return;
    }
    setLoading(true);
    try {
      const res = await addFiles(datasetId, files);
      onSuccess(res.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="kg-modal-overlay" onClick={onClose}>
      <div className="kg-modal" onClick={(e) => e.stopPropagation()}>
        <h3 className="kg-modal__title">เพิ่มไฟล์</h3>
        <p className="kg-modal__subtitle">
          เลือกได้หลายไฟล์ ชื่อไฟล์ต้องไม่ซ้ำกับไฟล์ที่มีอยู่แล้วในชุดข้อมูลนี้ — เมื่ออัปโหลด ระบบจะสร้าง Version ใหม่ให้ทันที
        </p>

        {error && <div className="kg-banner kg-banner--error">{error}</div>}

        <form onSubmit={handleSubmit} noValidate>
          <div className="kg-field">
            <label htmlFor="add-file">เลือกไฟล์</label>
            <input
              id="add-file"
              type="file"
              multiple
              onChange={(e) => setFiles(Array.from(e.target.files || []))}
            />
          </div>

          <div className="kg-modal__actions">
            <button type="button" className="kg-btn kg-btn-outline" onClick={onClose}>
              ยกเลิก
            </button>
            <button type="submit" className="kg-btn kg-btn-primary" disabled={loading}>
              {loading ? "กำลังอัปโหลด..." : `เพิ่มไฟล์${files.length > 0 ? ` (${files.length})` : ""}`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function DatasetDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const session = getSession();
  const [editing, setEditing] = useState(searchParams.get("edit") === "1");
  const [savingMeta, setSavingMeta] = useState(false);
  const [metaError, setMetaError] = useState("");

  const [dataset, setDataset] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [deleteFileTarget, setDeleteFileTarget] = useState(null);
  const [downloadingAll, setDownloadingAll] = useState(false);
  const [reportFile, setReportFile] = useState(null); // ไฟล์ที่กำลังรายงาน (รายงานระดับไฟล์)
  const [showAddFileModal, setShowAddFileModal] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [hasApprovedAccess, setHasApprovedAccess] = useState(false);

  function loadDataset() {
    setLoading(true);
    setError("");
    viewDataset(id)
      .then((res) => setDataset(res.data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }

  function checkApprovedAccess() {
    // เช็คว่าเคยได้รับอนุมัติสิทธิ์ชุดข้อมูลนี้ไปแล้วหรือยัง เพื่อซ่อน banner "ขอสิทธิ์" ถ้ามีสิทธิ์แล้ว
    if (session.role !== "USER") return;
    myAccessRequests("APPROVED")
      .then((res) => setHasApprovedAccess(res.data.some((r) => r.datasetId === id)))
      .catch(() => {
        // เช็คไม่สำเร็จ ปล่อยเป็น false ไปก่อน (banner จะยังโชว์อยู่ ไม่ใช่ปัญหาใหญ่)
      });
  }

  useEffect(() => {
    if (!session) {
      navigate("/login");
      return;
    }
    loadDataset();
    checkApprovedAccess();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  function closeEditing() {
    setEditing(false);
    setMetaError("");
    if (searchParams.has("edit")) setSearchParams({}, { replace: true });
  }

  async function handleSaveMeta(payload) {
    setSavingMeta(true);
    setMetaError("");
    try {
      await editDataset(dataset.datasetId, payload);
      closeEditing();
      setSuccessMsg("บันทึกการแก้ไขสำเร็จ");
      setTimeout(() => setSuccessMsg(""), 4000);
      loadDataset();
    } catch (err) {
      setMetaError(err.message);
    } finally {
      setSavingMeta(false);
    }
  }

  async function handleDownloadAll() {
    setError("");
    setDownloadingAll(true);
    try {
      const blob = await fetchDownloadAllBlob(dataset.datasetId);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${dataset.title}.zip`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      loadDataset(); // อัปเดตยอดดาวน์โหลด
    } catch (err) {
      setError(err.message);
    } finally {
      setDownloadingAll(false);
    }
  }

  async function handleReplaceFile(file, picked) {
    const res = await replaceDatasetFile(dataset.datasetId, file.fileId, picked);
    setSuccessMsg(`แทนที่ไฟล์สำเร็จ (Version ${res.data?.currentVersion ?? ""}) ส่งให้ผู้ดูแลระบบตรวจสอบแล้ว`);
    setTimeout(() => setSuccessMsg(""), 5000);
    loadDataset();
  }

  async function handleDeleteFileConfirm() {
    const target = deleteFileTarget;
    setDeleteFileTarget(null);
    try {
      const res = await deleteDatasetFile(dataset.datasetId, target.fileId);
      setSuccessMsg(`ลบไฟล์สำเร็จ (Version ${res.data?.currentVersion ?? ""})`);
      setTimeout(() => setSuccessMsg(""), 4000);
      loadDataset();
    } catch (err) {
      setError(err.message);
    }
  }

  if (!session) return null;

  const isOwner = dataset?.ownerId === session.userId;
  const isAdmin = session.role === "ADMIN";
  const canRequestAccess =
    dataset && !isOwner && dataset.visibility === "PRIVATE" && session.role === "USER" &&
    !hasApprovedAccess;
  const canReportFile = !!dataset && !isOwner && !isAdmin;
  const showFileFlags = isOwner || isAdmin;
  // ไฟล์ที่ผู้ดูคนนี้โหลดได้จริง (ผู้ใช้ทั่วไปไม่รวมไฟล์ที่ถูกรายงาน/ระงับ)
  const downloadableCount = (dataset?.files || []).filter(
    (f) => showFileFlags || !(f.hidden || f.reported)
  ).length;

  // ถ้ายังไม่มีสิทธิ์จริง (Private + ไม่ใช่เจ้าของ/แอดมิน + ยังไม่ได้รับอนุมัติ)
  // ห้ามโชว์ปุ่มดูตัวอย่าง/ดาวน์โหลดเลย ไม่ว่าจะเข้าหน้านี้มาจากทางไหนก็ตาม (ค้นหา, หน้าคำขอ, ฯลฯ)
  // ให้พฤติกรรมตรงกับ teaser ของหน้าค้นหาเป๊ะๆ
  const viewerHasAccess =
    isOwner || isAdmin || dataset?.visibility === "PUBLIC" || hasApprovedAccess;
  const filesRestricted = dataset && !viewerHasAccess;

  return (
    <DashboardShell session={session}>
      <div className="kg-detail-page">
        <div className="kg-detail-toolbar">
          <button className="kg-back-link" onClick={() => navigate(-1)}>
            ← กลับ
          </button>
        </div>

        {loading && <div className="kg-loading">กำลังโหลด...</div>}

        {error && <div className="kg-banner kg-banner--error">{error}</div>}

        {successMsg && <div className="kg-banner kg-banner--success">{successMsg}</div>}

        {dataset && (
          <>
            <div className="kg-detail-header">
              <div
                className="kg-detail-header__thumb"
                style={{ background: thumbnailGradient(dataset.category || dataset.title) }}
              >
                {initialsOf(dataset.category || dataset.title)}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
                  <h1 className="kg-detail-header__title">{dataset.title}</h1>
                </div>
                <div className="kg-detail-header__tags">
                  <span className={`kg-tag ${VISIBILITY_TAG[dataset.visibility]}`}>
                    {VISIBILITY_LABEL[dataset.visibility]}
                  </span>
                  {dataset.category && <span className="kg-tag kg-tag--neutral">{dataset.category}</span>}
                  <span className="kg-tag kg-tag--neutral">Version {dataset.currentVersion ?? 1}</span>
                  {showFileFlags && dataset.reportedFileCount > 0 && (
                    <span className="kg-tag kg-tag--pending">ไฟล์ถูกรายงาน {dataset.reportedFileCount}</span>
                  )}
                  {showFileFlags && dataset.hiddenFileCount > 0 && (
                    <span className="kg-tag kg-tag--rejected">ไฟล์ถูกระงับ {dataset.hiddenFileCount}</span>
                  )}
                  <span className="kg-row__code">{dataset.datasetId}</span>
                </div>
                <p className="kg-detail-header__meta">
                  อัปโหลดโดย {dataset.ownerName} · เมื่อ{" "}
                  {new Date(dataset.uploadDate).toLocaleDateString("th-TH")}
                  {dataset.lastEdit &&
                    ` · แก้ไขล่าสุด ${new Date(dataset.lastEdit).toLocaleDateString("th-TH")}`}
                </p>
                <div className="kg-detail-header__stats">
                  <span className="kg-detail-stat">
                    <strong>{dataset.viewCount ?? 0}</strong>
                    <em>ยอดเข้าดู</em>
                  </span>
                  <span className="kg-detail-stat">
                    <strong>{dataset.downloadCount ?? 0}</strong>
                    <em>ยอดดาวน์โหลด</em>
                  </span>
                  <span className="kg-detail-stat">
                    <strong>{dataset.accessRequestCount ?? 0}</strong>
                    <em>คำขอเข้าถึง</em>
                  </span>
                </div>
              </div>
            </div>

            {showFileFlags && dataset.hiddenFileCount > 0 && (
              <div className="kg-banner kg-banner--error">
                <strong>มีไฟล์ถูกระงับ {dataset.hiddenFileCount} ไฟล์</strong> — ผู้ดูแลระบบยืนยันแล้วว่าไฟล์มีปัญหา
                ผู้ใช้ทั่วไปดูตัวอย่าง ดาวน์โหลด หรือรายงานไฟล์นี้ไม่ได้ (เจ้าของและแอดมินยังเปิดได้)
                {isOwner && (
                  <>
                    {" "}
                    กรุณากด "แทนที่ไฟล์" ที่ไฟล์นั้นเพื่ออัปโหลดไฟล์ที่แก้ไขแล้ว ระบบจะส่งให้แอดมินตรวจสอบอัตโนมัติ
                    (หรือลบไฟล์ได้ หากยังไม่มีผู้ดาวน์โหลด)
                  </>
                )}
              </div>
            )}

            {isOwner && dataset.adminNote && (
              <div className="kg-banner" style={{ background: "#eef1f3", color: "var(--kg-navy)", borderColor: "var(--kg-border)" }}>
                <strong>ข้อความล่าสุดจากผู้ดูแลระบบ:</strong> {dataset.adminNote}
              </div>
            )}

            {canRequestAccess && (
              <div className="kg-banner" style={{ background: "#fdf3dc", color: "#8a6d1f", borderColor: "#f0dca0" }}>
                ชุดข้อมูลนี้เป็นข้อมูลส่วนตัว หากต้องการดูตัวอย่างหรือดาวน์โหลดไฟล์ กรุณาส่งคำขอสิทธิ์ก่อน
                <div style={{ marginTop: 10 }}>
                  <button className="kg-btn kg-btn-primary kg-btn-sm" onClick={() => setShowRequestModal(true)}>
                    ขอสิทธิ์ดาวน์โหลด
                  </button>
                </div>
              </div>
            )}

            {isOwner && !editing && (
              <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 12 }}>
                <button className="kg-btn kg-btn-gold kg-btn-sm" onClick={() => setEditing(true)}>
                  แก้ไขชุดข้อมูล
                </button>
              </div>
            )}

            {isOwner && editing ? (
              <DatasetMetaForm
                dataset={dataset}
                saving={savingMeta}
                serverError={metaError}
                onSave={handleSaveMeta}
                onCancel={closeEditing}
              />
            ) : (
              <>
                <div className="kg-detail-section">
                  <h2 className="kg-detail-section__title">คำอธิบาย</h2>
                  <p className="kg-detail-section__body">{dataset.description}</p>
                </div>

                {dataset.collectionMethod && (
                  <div className="kg-detail-section">
                    <h2 className="kg-detail-section__title">วิธีการเก็บรวบรวม</h2>
                    <p className="kg-detail-section__body">{dataset.collectionMethod}</p>
                  </div>
                )}
              </>
            )}

            <div className="kg-detail-section">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
                <h2 className="kg-detail-section__title" style={{ margin: 0 }}>
                  ไฟล์แนบ {dataset.files?.length ? `(${dataset.files.length})` : ""}
                </h2>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {downloadableCount > 0 && !filesRestricted && (
                  <button className="kg-btn kg-btn-primary kg-btn-sm" onClick={handleDownloadAll} disabled={downloadingAll}>
                    {downloadingAll ? "กำลังเตรียมไฟล์ zip..." : "ดาวน์โหลดทั้งหมด (.zip)"}
                  </button>
                )}
                {showFileFlags && (
                  <button className="kg-btn kg-btn-outline kg-btn-sm" onClick={() => setShowHistory(true)}>
                    ประวัติการแก้ไข
                  </button>
                )}
                {isOwner && (
                  <button className="kg-btn kg-btn-outline kg-btn-sm" onClick={() => setShowAddFileModal(true)}>
                    + เพิ่มไฟล์
                  </button>
                )}
                </div>
              </div>

              {(!dataset.files || dataset.files.length === 0) && (
                <div className="kg-empty" style={{ marginTop: 10 }}>ไม่มีไฟล์แนบในชุดข้อมูลนี้</div>
              )}

              {dataset.files && dataset.files.length > 0 && filesRestricted && (
                <div className="kg-file-list" style={{ marginTop: 10 }}>
                  {dataset.files.map((f) => (
                    <div key={f.fileId} className="kg-file-row">
                      <div className="kg-file-row__main">
                        <div className="kg-file-row__info">
                          <div className="kg-file-row__icon">
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                              <polyline points="14 2 14 8 20 8" />
                            </svg>
                          </div>
                          <div style={{ minWidth: 0 }}>
                            <div className="kg-file-row__name">
                              {f.fileName}
                            </div>
                            <div className="kg-file-row__meta">
                              {f.fileSize}
                              {formatUploadTime(f.uploadedAt) && ` · อัปโหลด ${formatUploadTime(f.uploadedAt)}`}
                            </div>
                          </div>
                        </div>
                        <span className="kg-tag kg-tag--private">ต้องขอสิทธิ์ก่อน</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {dataset.files && dataset.files.length > 0 && !filesRestricted && (
                <div className="kg-file-list" style={{ marginTop: 10 }}>
                  {dataset.files.map((f) => (
                    <FileRow
                      key={f.fileId}
                      datasetId={dataset.datasetId}
                      file={f}
                      canReport={canReportFile}
                      onReport={setReportFile}
                      showFlags={showFileFlags}
                      isOwner={isOwner}
                      canDelete={dataset.files.length > 1 && !(f.downloadedCount > 0)}
                      onDelete={setDeleteFileTarget}
                      onReplace={handleReplaceFile}
                    />
                  ))}
                </div>
              )}

              {filesRestricted && (
                <p className="kg-field-hint" style={{ marginTop: 10 }}>
                  แสดงได้เฉพาะรายชื่อไฟล์เท่านั้น กรุณาส่งคำขอสิทธิ์เพื่อดูตัวอย่างและดาวน์โหลดไฟล์
                </p>
              )}
            </div>
          </>
        )}

        {showRequestModal && dataset && (
          <RequestAccessModal
            dataset={dataset}
            onClose={() => setShowRequestModal(false)}
            onSuccess={() => {
              setShowRequestModal(false);
              setSuccessMsg("ส่งคำขอเข้าถึงข้อมูลสำเร็จ รอการพิจารณาจากเจ้าของข้อมูล");
              setTimeout(() => setSuccessMsg(""), 5000);
            }}
          />
        )}

        {reportFile && dataset && (
          <ReportModal
            dataset={dataset}
            file={reportFile}
            onClose={() => setReportFile(null)}
            onSuccess={() => {
              setReportFile(null);
              setSuccessMsg("ส่งรายงานสำเร็จ ขอบคุณที่แจ้งให้ทราบ");
              setTimeout(() => setSuccessMsg(""), 5000);
            }}
          />
        )}

        {deleteFileTarget && (
          <ConfirmDialog
            title="ลบไฟล์"
            message={`ต้องการลบไฟล์ "${deleteFileTarget.fileName}" ใช่หรือไม่? ไฟล์จะถูกนำออกจากชุดข้อมูลและนับเป็น Version ใหม่ (ผู้ใช้ทั่วไปจะไม่เห็นไฟล์นี้อีก แต่ยังดูย้อนหลังได้จากประวัติการแก้ไข)`}
            confirmLabel="ลบไฟล์"
            danger
            onConfirm={handleDeleteFileConfirm}
            onCancel={() => setDeleteFileTarget(null)}
          />
        )}

        {showAddFileModal && dataset && (
          <AddFileModal
            datasetId={dataset.datasetId}
            onClose={() => setShowAddFileModal(false)}
            onSuccess={(updated) => {
              setShowAddFileModal(false);
              setSuccessMsg(`เพิ่มไฟล์สำเร็จ — ชุดข้อมูลเป็น Version ${updated?.currentVersion ?? ""} แล้ว`);
              setTimeout(() => setSuccessMsg(""), 4000);
              loadDataset();
            }}
          />
        )}

        {showHistory && dataset && (
          <VersionHistoryModal datasetId={dataset.datasetId} onClose={() => setShowHistory(false)} />
        )}
      </div>
    </DashboardShell>
  );
}
