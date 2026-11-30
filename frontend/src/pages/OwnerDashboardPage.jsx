import { useEffect, useState, useCallback } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import DashboardShell from "../components/DashboardShell";
import DatasetRow from "../components/DatasetRow";
import FilterSelect from "../components/FilterSelect";
import UploadDatasetModal from "../components/UploadDatasetModal";
import ConfirmDialog from "../components/ConfirmDialog";
import AccessRequestTile from "../components/AccessRequestTile";
import ReportTile from "../components/ReportTile";
import { getSession } from "../utils/session";
import { myDatasets, deleteDataset } from "../api/dataset";
import { ownerAccessRequests, approveAccessRequest, rejectAccessRequest } from "../api/accessRequest";
import { ownerReports } from "../api/report";
import { replaceDatasetFile } from "../api/dataset";
import { CATEGORY_OPTIONS } from "../constants/categories";

const TABS = [
  { key: "datasets", label: "ชุดข้อมูลของฉัน" },
  { key: "requests", label: "คำขอเข้าถึงข้อมูล" },
  { key: "reports", label: "รายงานปัญหา" },
];

const REQUEST_STATUS_FILTERS = [
  { value: "", label: "ทั้งหมด" },
  { value: "PENDING", label: "รอพิจารณา" },
  { value: "APPROVED", label: "อนุมัติแล้ว" },
  { value: "REJECTED", label: "ปฏิเสธแล้ว" },
];

const REPORT_STATUS_FILTERS = [
  { value: "", label: "ทั้งหมด" },
  { value: "PENDING", label: "รอแอดมินตรวจสอบ" },
  { value: "CONFIRMED", label: "ยืนยันแล้ว ไฟล์ถูกระงับ" },
  { value: "OWNER_FIXED", label: "ส่งแอดมินตรวจสอบแล้ว" },
  { value: "REJECTED", label: "ไม่ผ่าน ต้องแก้ไขใหม่" },
  { value: "RESOLVED", label: "ตรวจสอบผ่านแล้ว" },
];

const VISIBILITY_FILTERS = [
  { value: "", label: "สิทธิ์ทั้งหมด" },
  { value: "PUBLIC", label: "Public เท่านั้น" },
  { value: "PRIVATE", label: "Private เท่านั้น" },
];

export default function OwnerDashboardPage() {
  const navigate = useNavigate();
  const session = getSession();

  // ใช้ URL query (?tab=) เก็บ tab ปัจจุบัน เพื่อให้ปุ่ม/การกดย้อนกลับของเบราว์เซอร์
  // พากลับมาที่ tab เดิมได้ถูกต้อง แทนที่จะรีเซ็ตกลับ tab แรกเสมอ
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get("tab") || "datasets";
  function setActiveTab(tab) {
    setSearchParams({ tab });
  }

  const [datasetKeyword, setDatasetKeyword] = useState("");
  const [datasetCategory, setDatasetCategory] = useState("");
  const [datasetVisibility, setDatasetVisibility] = useState("");
  const categoryOptions = [
    { value: "", label: "หมวดหมู่ทั้งหมด" },
    ...CATEGORY_OPTIONS.map((c) => ({ value: c, label: c })),
  ];
  const [requestStatus, setRequestStatus] = useState("");
  const [reportStatus, setReportStatus] = useState("");

  const [datasets, setDatasets] = useState([]);
  const [requests, setRequests] = useState([]);
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [showUpload, setShowUpload] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadDatasets = useCallback((kw, cat, vis) => {
    setLoading(true);
    setError("");
    myDatasets(kw, cat, vis)
      .then((res) => setDatasets(res.data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const loadRequests = useCallback((status) => {
    setLoading(true);
    setError("");
    ownerAccessRequests(status)
      .then((res) => setRequests(res.data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const loadReports = useCallback((status) => {
    setLoading(true);
    setError("");
    ownerReports(status)
      .then((res) => setReports(res.data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!session || session.role !== "DATA_OWNER") {
      navigate("/login-owner");
      return;
    }
    if (activeTab === "datasets") loadDatasets(datasetKeyword, datasetCategory, datasetVisibility);
    else if (activeTab === "requests") loadRequests(requestStatus);
    else loadReports(reportStatus);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  function handleDatasetSearchSubmit(e) {
    e.preventDefault();
    loadDatasets(datasetKeyword, datasetCategory, datasetVisibility);
  }

  function handleDatasetCategoryChange(value) {
    setDatasetCategory(value);
    loadDatasets(datasetKeyword, value, datasetVisibility);
  }

  function handleDatasetVisibilityChange(value) {
    setDatasetVisibility(value);
    loadDatasets(datasetKeyword, datasetCategory, value);
  }

  function handleRequestStatusChange(value) {
    setRequestStatus(value);
    loadRequests(value);
  }

  function handleReportStatusChange(value) {
    setReportStatus(value);
    loadReports(value);
  }

  async function handleDeleteConfirm() {
    try {
      await deleteDataset(deleteTarget.datasetId);
      setDeleteTarget(null);
      loadDatasets(datasetKeyword, datasetCategory, datasetVisibility);
    } catch (err) {
      setError(err.message);
      setDeleteTarget(null);
    }
  }

  async function handleApprove(id) {
    await approveAccessRequest(id);
    loadRequests(requestStatus);
  }

  async function handleReject(id, rejectReason) {
    await rejectAccessRequest(id, rejectReason);
    loadRequests(requestStatus);
  }

  // แทนที่ไฟล์ที่ถูกรายงาน → ระบบส่งให้แอดมินตรวจสอบอัตโนมัติ
  async function handleReplaceFile(report, file) {
    await replaceDatasetFile(report.datasetId, report.fileId, file);
    loadReports(reportStatus);
  }

  if (!session) return null;

  return (
    <DashboardShell session={session} tabs={TABS} activeTab={activeTab} onTabChange={setActiveTab}>
      {error && <div className="kg-banner kg-banner--error">{error}</div>}

      {activeTab === "datasets" && (
        <>
          <div className="kg-content__header">
            <div>
              <h1 className="kg-content__title">ชุดข้อมูลของฉัน</h1>
              <p className="kg-content__subtitle">
                {datasetKeyword || datasetCategory || datasetVisibility
                  ? `ผลลัพธ์ที่ตรงเงื่อนไข (${datasets.length})`
                  : `ล่าสุด ${datasets.length} รายการ`}
              </p>
            </div>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
              <FilterSelect
                ariaLabel="กรองตามหมวดหมู่"
                value={datasetCategory}
                onChange={handleDatasetCategoryChange}
                options={categoryOptions}
              />
              <FilterSelect
                ariaLabel="กรองตามสิทธิ์การเข้าถึง"
                value={datasetVisibility}
                onChange={handleDatasetVisibilityChange}
                options={VISIBILITY_FILTERS}
              />
              <button className="kg-btn kg-btn-primary" onClick={() => setShowUpload(true)}>
                + อัปโหลดข้อมูลใหม่
              </button>
            </div>
          </div>

          <form className="search-input-group" onSubmit={handleDatasetSearchSubmit} style={{ marginBottom: 18 }}>
            <input
              type="text"
              placeholder="ค้นหาชุดข้อมูลของฉันจากชื่อเรื่อง..."
              value={datasetKeyword}
              onChange={(e) => setDatasetKeyword(e.target.value)}
            />
            <button type="submit" className="kg-btn kg-btn-outline">
              ค้นหา
            </button>
          </form>

          {loading && <div className="kg-loading">กำลังโหลด...</div>}

          {!loading && datasets.length === 0 && (
            <div className="kg-empty">ยังไม่มีชุดข้อมูล — เริ่มอัปโหลดชุดแรกของคุณได้เลย</div>
          )}

          {!loading && datasets.length > 0 && (
            <div className="kg-list">
              {datasets.map((d) => (
                <DatasetRow
                  key={d.datasetId}
                  dataset={d}
                  isOwner
                  onEdit={(d) => navigate(`/dataset/${d.datasetId}?edit=1`)}
                  onDelete={setDeleteTarget}
                />
              ))}
            </div>
          )}
        </>
      )}

      {activeTab === "requests" && (
        <>
          <div className="kg-content__header">
            <div>
              <h1 className="kg-content__title">คำขอเข้าถึงข้อมูล</h1>
              <p className="kg-content__subtitle">
                คำขอทั้งหมดรวมประวัติการอนุมัติ ({requests.length})
              </p>
            </div>
            <FilterSelect value={requestStatus} onChange={handleRequestStatusChange} options={REQUEST_STATUS_FILTERS} />
          </div>

          {loading && <div className="kg-loading">กำลังโหลด...</div>}

          {!loading && requests.length === 0 && (
            <div className="kg-empty">ยังไม่มีคำขอเข้าถึงข้อมูลในขณะนี้</div>
          )}

          {!loading && (
            <div className="kg-list">
              {requests.map((r) => (
                <AccessRequestTile
                  key={r.accessRequestId}
                  request={r}
                  mode="owner"
                  onApprove={handleApprove}
                  onReject={handleReject}
                />
              ))}
            </div>
          )}
        </>
      )}

      {activeTab === "reports" && (
        <>
          <div className="kg-content__header">
            <div>
              <h1 className="kg-content__title">รายงานปัญหา</h1>
              <p className="kg-content__subtitle">
                รายงานทั้งหมดรวมประวัติที่ปิดเคสแล้ว ({reports.length})
              </p>
            </div>
            <FilterSelect value={reportStatus} onChange={handleReportStatusChange} options={REPORT_STATUS_FILTERS} />
          </div>

          {loading && <div className="kg-loading">กำลังโหลด...</div>}

          {!loading && reports.length === 0 && (
            <div className="kg-empty">ไม่มีรายงานที่ต้องดำเนินการในขณะนี้</div>
          )}

          {!loading && (
            <div className="kg-list">
              {reports.map((r) => (
                <ReportTile key={r.reportId} report={r} onReplace={handleReplaceFile} />
              ))}
            </div>
          )}
        </>
      )}

      {showUpload && (
        <UploadDatasetModal
          onClose={() => setShowUpload(false)}
          onSuccess={() => {
            setShowUpload(false);
            loadDatasets(datasetKeyword, datasetCategory, datasetVisibility);
          }}
        />
      )}

      {deleteTarget && (
        <ConfirmDialog
          title="ยืนยันการลบชุดข้อมูล"
          message={`ต้องการลบ "${deleteTarget.title}" ใช่หรือไม่ การลบไม่สามารถย้อนกลับได้`}
          confirmLabel="ลบข้อมูล"
          danger
          onConfirm={handleDeleteConfirm}
          onCancel={() => setDeleteTarget(null)}
        />
      )}
    </DashboardShell>
  );
}
