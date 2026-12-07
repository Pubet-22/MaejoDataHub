import { useEffect, useState, useCallback, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import DashboardShell from "../components/DashboardShell";
import DatasetRow from "../components/DatasetRow";
import FilterSelect from "../components/FilterSelect";
import AdminReportTile from "../components/AdminReportTile";
import ModerateModal from "../components/ModerateModal";
import Pagination from "../components/Pagination";
import { getSession } from "../utils/session";
import {
  getStats,
  getLogs,
  getAllReports,
  getReportCounts,
  approveReportAdmin,
  rejectReportAdmin,
  getAllDatasetsAdmin,
  confirmReportAdmin,
  dismissReportAdmin,
} from "../api/admin";
import { viewDataset } from "../api/dataset";
import { CATEGORY_OPTIONS } from "../constants/categories";
import { EMPTY_PAGE, fetchPage, scrollToTop } from "../utils/paging";

const TABS = [
  { key: "stats", label: "สถิติระบบ" },
  { key: "datasets", label: "ชุดข้อมูลทั้งหมด" },
  { key: "reports", label: "รายงานทั้งหมด" },
  { key: "logs", label: "System Logs" },
];

// วันที่ปัจจุบันตามเวลาเครื่อง รูปแบบ yyyy-MM-dd (ใช้เป็นค่าเริ่มต้นของ date picker หน้า Logs)
function todayString() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

const REPORT_VIEW_OPTIONS = [
  { key: "unfixed", label: "ยังไม่แก้ไข" },
  { key: "fixed", label: "แก้ไขแล้ว" },
  { key: "all", label: "ทั้งหมด" },
];

const DATASET_CATEGORY_FILTERS = [
  { value: "", label: "หมวดหมู่ทั้งหมด" },
  ...CATEGORY_OPTIONS.map((c) => ({ value: c, label: c })),
];

const DATASET_VISIBILITY_FILTERS = [
  { value: "", label: "สิทธิ์ทั้งหมด" },
  { value: "PUBLIC", label: "Public เท่านั้น" },
  { value: "PRIVATE", label: "Private เท่านั้น" },
];

export default function AdminDashboardPage() {
  const navigate = useNavigate();
  const session = getSession();

  // ใช้ URL query (?tab=) เก็บ tab ปัจจุบัน เพื่อให้ปุ่ม/การกดย้อนกลับของเบราว์เซอร์
  // พากลับมาที่ tab เดิมได้ถูกต้อง แทนที่จะรีเซ็ตกลับ tab แรกเสมอ
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get("tab") || "stats";
  function setActiveTab(tab) {
    setSearchParams({ tab });
  }

  const [stats, setStats] = useState(null);
  const [datasetPage, setDatasetPage] = useState(EMPTY_PAGE);
  const [datasetKeyword, setDatasetKeyword] = useState("");
  const [datasetCategory, setDatasetCategory] = useState("");
  const [datasetVisibility, setDatasetVisibility] = useState("");
  const [reportPage, setReportPage] = useState(EMPTY_PAGE);
  const [reportCounts, setReportCounts] = useState({ unfixed: 0, fixed: 0, all: 0 });
  const [logPage, setLogPage] = useState(EMPTY_PAGE);
  const datasets = datasetPage.items;
  const reports = reportPage.items;
  const logs = logPage.items;
  // ตัวกรองที่ใช้ค้นหาล่าสุด — ใช้ตอนเปลี่ยนหน้า/โหลดซ้ำ (คำที่พิมพ์ค้างไว้แต่ยังไม่กดค้นหาจะไม่ถูกนำมาใช้)
  const datasetQuery = useRef({ kw: "", cat: "", vis: "" });
  const logQuery = useRef({ date: "", keyword: "" });
  const [logDate, setLogDate] = useState(todayString());
  const [reportView, setReportView] = useState("unfixed");
  const [logKeyword, setLogKeyword] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [moderateTarget, setModerateTarget] = useState(null);

  const loadStats = useCallback(() => {
    setLoading(true);
    setError("");
    getStats().then((res) => setStats(res.data)).catch((err) => setError(err.message)).finally(() => setLoading(false));
  }, []);

  const loadDatasets = useCallback((kw, cat, vis, page = 0) => {
    datasetQuery.current = { kw, cat, vis };
    setLoading(true);
    setError("");
    fetchPage((p) => getAllDatasetsAdmin(kw, cat, vis, p), page)
      .then(setDatasetPage)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const loadReports = useCallback((view, page = 0) => {
    setLoading(true);
    setError("");
    Promise.all([fetchPage((p) => getAllReports(view, p), page), getReportCounts()])
      .then(([pageData, countsRes]) => {
        setReportPage(pageData);
        setReportCounts(countsRes.data);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const loadLogs = useCallback((date, keyword, page = 0) => {
    logQuery.current = { date, keyword };
    setLoading(true);
    setError("");
    fetchPage((p) => getLogs(date, keyword, p), page)
      .then(setLogPage)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!session || session.role !== "ADMIN") {
      navigate("/login-admin");
      return;
    }
    if (activeTab === "stats") loadStats();
    else if (activeTab === "datasets") loadDatasets(datasetKeyword, datasetCategory, datasetVisibility);
    else if (activeTab === "reports") loadReports(reportView);
    else loadLogs(logDate, logKeyword);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  function handleLogDateChange(value) {
    setLogDate(value);
    loadLogs(value, logKeyword);
  }

  function handleLogSearchSubmit(e) {
    e.preventDefault();
    loadLogs(logDate, logKeyword);
  }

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

  function reloadDatasets(page = datasetPage.page) {
    const { kw, cat, vis } = datasetQuery.current;
    loadDatasets(kw, cat, vis, page);
  }

  function reloadReports(page = reportPage.page) {
    loadReports(reportView, page);
  }

  function handleReportViewChange(view) {
    setReportView(view);
    loadReports(view, 0);
  }

  function handleDatasetPageChange(page) {
    reloadDatasets(page);
    scrollToTop();
  }

  function handleReportPageChange(page) {
    reloadReports(page);
    scrollToTop();
  }

  function handleLogPageChange(page) {
    const { date, keyword } = logQuery.current;
    loadLogs(date, keyword, page);
    scrollToTop();
  }

  async function handleConfirmReport(id) {
    await confirmReportAdmin(id);
    reloadReports();
  }

  async function handleDismissReport(id, feedback) {
    await dismissReportAdmin(id, feedback);
    reloadReports();
  }

  async function handleApproveReport(id) {
    await approveReportAdmin(id);
    reloadReports();
  }

  async function handleRejectReport(id, feedback) {
    await rejectReportAdmin(id, feedback);
    reloadReports();
  }

  async function handleManageDatasetFromReport(datasetId) {
    try {
      const res = await viewDataset(datasetId);
      setModerateTarget(res.data);
    } catch (err) {
      setError(err.message);
    }
  }

  if (!session) return null;

  return (
    <DashboardShell session={session} tabs={TABS} activeTab={activeTab} onTabChange={setActiveTab}>
      {error && <div className="kg-banner kg-banner--error">{error}</div>}

      {activeTab === "stats" && (
        <>
          <div className="kg-content__header">
            <div>
              <h1 className="kg-content__title">สถิติระบบ</h1>
              <p className="kg-content__subtitle">ภาพรวมการใช้งานทั้งหมดในระบบ</p>
            </div>
          </div>

          {loading && <div className="kg-loading">กำลังโหลด...</div>}

          {!loading && stats && (
            <div className="kg-stat-grid">
              <div className="kg-stat-card">
                <div className="kg-stat-card__value">{stats.totalUsers}</div>
                <div className="kg-stat-card__label">ผู้ใช้ทั้งหมด</div>
              </div>
              <div className="kg-stat-card">
                <div className="kg-stat-card__value">{stats.totalDataOwners}</div>
                <div className="kg-stat-card__label">เจ้าของข้อมูล</div>
              </div>
              <div className="kg-stat-card">
                <div className="kg-stat-card__value">{stats.totalDatasets}</div>
                <div className="kg-stat-card__label">ชุดข้อมูลทั้งหมด</div>
              </div>
              <div className="kg-stat-card">
                <div className="kg-stat-card__value">{stats.totalDownloads}</div>
                <div className="kg-stat-card__label">ยอดดาวน์โหลดสะสม</div>
              </div>
              <div className="kg-stat-card kg-stat-card--warning">
                <div className="kg-stat-card__value">{stats.pendingAccessRequests}</div>
                <div className="kg-stat-card__label">คำขอรอพิจารณา</div>
              </div>
              <div className="kg-stat-card kg-stat-card--warning">
                <div className="kg-stat-card__value">{stats.pendingReports}</div>
                <div className="kg-stat-card__label">รายงานที่ยังไม่ปิดเคส</div>
              </div>
            </div>
          )}
        </>
      )}

      {activeTab === "datasets" && (
        <>
          <div className="kg-content__header">
            <div>
              <h1 className="kg-content__title">ชุดข้อมูลทั้งหมด</h1>
              <p className="kg-content__subtitle">
                {datasetKeyword || datasetCategory || datasetVisibility
                  ? `ผลลัพธ์ที่ตรงเงื่อนไข (${datasetPage.totalItems})`
                  : `ทั้งหมด ${datasetPage.totalItems} รายการในระบบ (ใหม่สุดก่อน)`}
              </p>
            </div>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <FilterSelect
                ariaLabel="กรองตามหมวดหมู่"
                value={datasetCategory}
                onChange={handleDatasetCategoryChange}
                options={DATASET_CATEGORY_FILTERS}
              />
              <FilterSelect
                ariaLabel="กรองตามสิทธิ์การเข้าถึง"
                value={datasetVisibility}
                onChange={handleDatasetVisibilityChange}
                options={DATASET_VISIBILITY_FILTERS}
              />
            </div>
          </div>

          <form className="search-input-group" onSubmit={handleDatasetSearchSubmit} style={{ marginBottom: 18 }}>
            <input
              type="text"
              placeholder="ค้นหาชุดข้อมูลจากชื่อเรื่อง..."
              value={datasetKeyword}
              onChange={(e) => setDatasetKeyword(e.target.value)}
            />
            <button type="submit" className="kg-btn kg-btn-outline">
              ค้นหา
            </button>
          </form>

          {loading && <div className="kg-loading">กำลังโหลด...</div>}

          {!loading && datasets.length === 0 && <div className="kg-empty">ไม่พบชุดข้อมูลที่ตรงกับเงื่อนไข</div>}

          {!loading && datasets.length > 0 && (
            <div className="kg-list">
              {datasets.map((d) => (
                <DatasetRow key={d.datasetId} dataset={d} isAdmin onModerate={setModerateTarget} />
              ))}
            </div>
          )}

          {!loading && (
            <Pagination
              page={datasetPage.page}
              totalPages={datasetPage.totalPages}
              totalItems={datasetPage.totalItems}
              pageSize={datasetPage.size}
              onChange={handleDatasetPageChange}
            />
          )}
        </>
      )}

      {activeTab === "reports" && (
        <>
          <div className="kg-content__header">
            <div>
              <h1 className="kg-content__title">รายงานทั้งหมด</h1>
              <p className="kg-content__subtitle">
                ยังไม่แก้ไข {reportCounts.unfixed} · แก้ไขแล้ว {reportCounts.fixed} · ทั้งหมด {reportCounts.all}
              </p>
            </div>
            <FilterSelect
              ariaLabel="กรองรายงาน"
              value={reportView}
              onChange={handleReportViewChange}
              options={REPORT_VIEW_OPTIONS.map((o) => ({
                value: o.key,
                label: `${o.label} (${reportCounts[o.key]})`,
              }))}
            />
          </div>

          {loading && <div className="kg-loading">กำลังโหลด...</div>}

          {!loading && reports.length === 0 && <div className="kg-empty">ไม่มีรายงานในหมวดนี้</div>}

          {!loading && (
            <div className="kg-list kg-rpt-list">
              {reports.length > 0 && (
                <div className="kg-rpt-head" aria-hidden="true">
                  <span>ไฟล์ / ชุดข้อมูล</span>
                  <span>ปัญหาที่รายงาน</span>
                  <span>ผู้รายงาน</span>
                  <span>สถานะ</span>
                  <span />
                </div>
              )}
              {reports.map((r) => (
                <AdminReportTile
                  key={r.reportId}
                  report={r}
                  onConfirm={handleConfirmReport}
                  onDismiss={handleDismissReport}
                  onApprove={handleApproveReport}
                  onReject={handleRejectReport}
                  onManageDataset={handleManageDatasetFromReport}
                />
              ))}
            </div>
          )}

          {!loading && (
            <Pagination
              page={reportPage.page}
              totalPages={reportPage.totalPages}
              totalItems={reportPage.totalItems}
              pageSize={reportPage.size}
              onChange={handleReportPageChange}
            />
          )}
        </>
      )}

      {activeTab === "logs" && (
        <>
          <div className="kg-content__header">
            <div>
              <h1 className="kg-content__title">System Logs</h1>
              <p className="kg-content__subtitle">ประวัติกิจกรรมในระบบ ({logPage.totalItems})</p>
            </div>
            <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13.5 }}>
              วันที่
              <input
                type="date"
                aria-label="เลือกวันที่"
                value={logDate}
                max={todayString()}
                onChange={(e) => handleLogDateChange(e.target.value)}
                style={{
                  colorScheme: "light", // กันไอคอนปฏิทินกลายเป็นสีขาวบนพื้นขาวเมื่อเครื่องใช้ธีมมืด
                  cursor: "pointer",
                  padding: "8px 10px",
                  border: "1px solid var(--kg-border)",
                  borderRadius: 8,
                  color: "var(--kg-text)",
                  background: "var(--kg-bg)",
                  fontFamily: "inherit",
                }}
              />
              {logDate && (
                <button type="button" className="kg-btn kg-btn-outline kg-btn-sm" onClick={() => handleLogDateChange("")}>
                  ดูทั้งหมด
                </button>
              )}
            </label>
          </div>

          <form className="search-input-group" onSubmit={handleLogSearchSubmit} style={{ marginBottom: 18 }}>
            <input
              type="text"
              placeholder="ค้นหาจาก action, รายละเอียด หรือผู้ทำรายการ..."
              value={logKeyword}
              onChange={(e) => setLogKeyword(e.target.value)}
            />
            <button type="submit" className="kg-btn kg-btn-outline">
              ค้นหา
            </button>
          </form>

          {loading && <div className="kg-loading">กำลังโหลด...</div>}

          {!loading && logs.length === 0 && <div className="kg-empty">ไม่พบบันทึกกิจกรรมที่ตรงเงื่อนไข</div>}

          {!loading && logs.length > 0 && (
            <div className="kg-table-wrap" style={{ maxHeight: "70vh" }}>
              <table className="kg-table">
                <thead>
                  <tr>
                    <th>เวลา</th>
                    <th>ผู้ทำรายการ</th>
                    <th>การกระทำ</th>
                    <th>รายละเอียด</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((log) => (
                    <tr key={log.systemLogId}>
                      <td>{new Date(log.createdAt).toLocaleString("th-TH")}</td>
                      <td>{log.actorName}</td>
                      <td>{log.action}</td>
                      <td>{log.description}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {!loading && (
            <Pagination
              page={logPage.page}
              totalPages={logPage.totalPages}
              totalItems={logPage.totalItems}
              pageSize={logPage.size}
              onChange={handleLogPageChange}
            />
          )}
        </>
      )}

      {moderateTarget && (
        <ModerateModal
          dataset={moderateTarget}
          onClose={() => setModerateTarget(null)}
          onSuccess={() => {
            setModerateTarget(null);
            if (activeTab === "datasets") reloadDatasets();
            if (activeTab === "reports") reloadReports();
          }}
        />
      )}
    </DashboardShell>
  );
}
