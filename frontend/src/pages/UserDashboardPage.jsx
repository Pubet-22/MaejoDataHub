import { useEffect, useState, useCallback, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import DashboardShell from "../components/DashboardShell";
import DatasetRow from "../components/DatasetRow";
import FilterSelect from "../components/FilterSelect";
import PrivateDatasetPreviewModal from "../components/PrivateDatasetPreviewModal";
import RequestAccessModal from "../components/RequestAccessModal";
import AccessRequestTile from "../components/AccessRequestTile";
import Pagination from "../components/Pagination";
import { getSession } from "../utils/session";
import { searchDatasets } from "../api/dataset";
import { myAccessRequests, allMyAccessRequests } from "../api/accessRequest";
import { CATEGORY_OPTIONS } from "../constants/categories";
import { EMPTY_PAGE, fetchPage, scrollToTop } from "../utils/paging";

const TABS = [
  { key: "search", label: "ค้นหาข้อมูล" },
  { key: "requests", label: "คำขอของฉัน" },
];

const REQUEST_STATUS_FILTERS = [
  { value: "", label: "ทั้งหมด" },
  { value: "PENDING", label: "รอพิจารณา" },
  { value: "APPROVED", label: "อนุมัติแล้ว" },
  { value: "REJECTED", label: "ปฏิเสธแล้ว" },
];

const VISIBILITY_FILTERS = [
  { value: "", label: "สิทธิ์ทั้งหมด" },
  { value: "PUBLIC", label: "Public เท่านั้น" },
  { value: "PRIVATE", label: "Private เท่านั้น" },
];

export default function UserDashboardPage() {
  const navigate = useNavigate();
  const session = getSession();

  // ใช้ URL query (?tab=) เก็บ tab ปัจจุบัน เพื่อให้ปุ่ม/การกดย้อนกลับของเบราว์เซอร์
  // พากลับมาที่ tab เดิมได้ถูกต้อง แทนที่จะรีเซ็ตกลับ tab แรกเสมอ
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get("tab") || "search";
  function setActiveTab(tab) {
    setSearchParams({ tab });
  }

  const [keyword, setKeyword] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [visibilityFilter, setVisibilityFilter] = useState("");
  const categoryOptions = [
    { value: "", label: "หมวดหมู่ทั้งหมด" },
    ...CATEGORY_OPTIONS.map((c) => ({ value: c, label: c })),
  ];
  const [statusFilter, setStatusFilter] = useState("");
  const [datasetPage, setDatasetPage] = useState(EMPTY_PAGE);
  const [approvedDatasetIds, setApprovedDatasetIds] = useState(new Set());
  const [requestPage, setRequestPage] = useState(EMPTY_PAGE);
  const datasets = datasetPage.items;
  const requests = requestPage.items;
  // ตัวกรองที่ใช้ค้นหาล่าสุด — ใช้ตอนเปลี่ยนหน้า (ข้อความที่พิมพ์ค้างไว้แต่ยังไม่กดค้นหาจะไม่ถูกนำมาใช้)
  const datasetQuery = useRef({ kw: "", cat: "", vis: "" });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [previewTarget, setPreviewTarget] = useState(null);
  const [requestTarget, setRequestTarget] = useState(null);
  const [successMsg, setSuccessMsg] = useState("");

  const loadDatasets = useCallback((kw, cat, vis, page = 0) => {
    datasetQuery.current = { kw, cat, vis };
    setLoading(true);
    setError("");
    fetchPage((p) => searchDatasets(kw, cat, vis, p), page)
      .then(setDatasetPage)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const loadRequests = useCallback((status, page = 0) => {
    setLoading(true);
    setError("");
    fetchPage((p) => myAccessRequests(status, p), page)
      .then(setRequestPage)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const loadApprovedAccess = useCallback(() => {
    // ดึงคำขอที่ได้รับอนุมัติแล้วทั้งหมด (ไม่จำกัด 5 เพราะระบุ status ชัดเจน)
    // เพื่อรู้ว่าชุดข้อมูล Private ไหนที่ผู้ใช้เปิดดูแบบเต็มได้แล้วบ้าง
    allMyAccessRequests("APPROVED")
      .then((res) => setApprovedDatasetIds(new Set(res.data.items.map((r) => r.datasetId))))
      .catch(() => {
        // ถ้าดึงไม่สำเร็จ ปล่อยเป็น set ว่างไปก่อน ไม่บล็อกหน้าค้นหา (จะเห็น teaser แทนหน้าเต็มชั่วคราว)
      });
  }, []);

  useEffect(() => {
    if (!session || session.role !== "USER") {
      navigate("/login");
      return;
    }
    loadApprovedAccess();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!session || session.role !== "USER") return;
    if (activeTab === "search") {
      loadDatasets(keyword, categoryFilter, visibilityFilter);
      loadApprovedAccess();
    } else {
      loadRequests(statusFilter);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  function handleSearchSubmit() {
    setActiveTab("search");
    loadDatasets(keyword, categoryFilter, visibilityFilter);
  }

  function handleCategoryChange(value) {
    setCategoryFilter(value);
    loadDatasets(keyword, value, visibilityFilter);
  }

  function handleVisibilityChange(value) {
    setVisibilityFilter(value);
    loadDatasets(keyword, categoryFilter, value);
  }

  function handleStatusFilterChange(value) {
    setStatusFilter(value);
    loadRequests(value);
  }

  function handleDatasetPageChange(page) {
    const { kw, cat, vis } = datasetQuery.current;
    loadDatasets(kw, cat, vis, page);
    scrollToTop();
  }

  function handleRequestPageChange(page) {
    loadRequests(statusFilter, page);
    scrollToTop();
  }

  function handleResend(request) {
    // ส่งคำขอใหม่ = อัปเดตคำขอเดิม (resendId) ไม่ใช่สร้างคำขอใหม่ กันคำขอเก่าค้างไว้
    setRequestTarget({
      datasetId: request.datasetId,
      title: request.datasetTitle,
      resendId: request.accessRequestId,
      initialReason: request.reason,
    });
  }

  const hasAnyFilter = keyword || categoryFilter || visibilityFilter;

  if (!session) return null;

  return (
    <DashboardShell
      session={session}
      tabs={TABS}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      searchValue={keyword}
      onSearchChange={setKeyword}
      onSearchSubmit={handleSearchSubmit}
    >
      {error && <div className="kg-banner kg-banner--error">{error}</div>}
      {successMsg && <div className="kg-banner kg-banner--success">{successMsg}</div>}

      {activeTab === "search" && (
        <>
          <section className="kg-hero">
            <h1 className="kg-hero__title">ค้นหาชุดข้อมูลด้านเกษตรและวิทยาศาสตร์</h1>
            <p className="kg-hero__subtitle">
              {hasAnyFilter
                ? `ผลลัพธ์ที่ตรงเงื่อนไข ${datasetPage.totalItems} รายการ`
                : `ชุดข้อมูลทั้งหมด ${datasetPage.totalItems} รายการ เรียงจากใหม่สุด — พิมพ์คำค้นหาหรือเลือกหมวดหมู่ด้านล่างเพื่อกรอง`}
            </p>
          </section>

          <div className="kg-chips" role="group" aria-label="กรองตามหมวดหมู่">
            {categoryOptions.map((c) => (
              <button
                key={c.value}
                type="button"
                className={`kg-chip ${categoryFilter === c.value ? "kg-chip--active" : ""}`}
                onClick={() => handleCategoryChange(c.value)}
              >
                {c.label}
              </button>
            ))}
            <span className="kg-chips__spacer" />
            <FilterSelect
              ariaLabel="กรองตามสิทธิ์การเข้าถึง"
              value={visibilityFilter}
              onChange={handleVisibilityChange}
              options={VISIBILITY_FILTERS}
            />
          </div>

          {loading && <div className="kg-loading">กำลังโหลด...</div>}

          {!loading && datasets.length === 0 && (
            <div className="kg-empty">ไม่พบชุดข้อมูลที่ตรงกับเงื่อนไข</div>
          )}

          {!loading && datasets.length > 0 && (
            <div className="kg-list">
              {datasets.map((d) => (
                <DatasetRow
                  key={d.datasetId}
                  dataset={d}
                  isOwner={false}
                  hasAccess={approvedDatasetIds.has(d.datasetId)}
                  previewOnlyIfPrivate
                  onPreviewPrivate={setPreviewTarget}
                  onRequestAccess={setRequestTarget}
                />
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

      {activeTab === "requests" && (
        <>
          <div className="kg-content__header">
            <div>
              <h1 className="kg-content__title">คำขอของฉัน</h1>
              <p className="kg-content__subtitle">
                ทั้งหมด {requestPage.totalItems} รายการ
              </p>
            </div>
            <FilterSelect
              ariaLabel="กรองตามสถานะคำขอ"
              value={statusFilter}
              onChange={handleStatusFilterChange}
              options={REQUEST_STATUS_FILTERS}
            />
          </div>

          {loading && <div className="kg-loading">กำลังโหลด...</div>}

          {!loading && requests.length === 0 && (
            <div className="kg-empty">คุณยังไม่เคยส่งคำขอเข้าถึงข้อมูล</div>
          )}

          {!loading && (
            <div className="kg-list">
              {requests.map((r) => (
                <AccessRequestTile
                  key={r.accessRequestId}
                  request={r}
                  mode="mine"
                  onResend={handleResend}
                />
              ))}
            </div>
          )}

          {!loading && (
            <Pagination
              page={requestPage.page}
              totalPages={requestPage.totalPages}
              totalItems={requestPage.totalItems}
              pageSize={requestPage.size}
              onChange={handleRequestPageChange}
            />
          )}
        </>
      )}

      {previewTarget && (
        <PrivateDatasetPreviewModal
          dataset={previewTarget}
          onClose={() => setPreviewTarget(null)}
          onRequestAccess={setRequestTarget}
        />
      )}

      {requestTarget && (
        <RequestAccessModal
          dataset={requestTarget}
          resendId={requestTarget.resendId}
          initialReason={requestTarget.initialReason}
          onClose={() => setRequestTarget(null)}
          onSuccess={() => {
            const wasResend = Boolean(requestTarget.resendId);
            setRequestTarget(null);
            setSuccessMsg(
              wasResend
                ? "ส่งคำขอใหม่สำเร็จ รอการพิจารณาจากเจ้าของข้อมูลอีกครั้ง"
                : "ส่งคำขอเข้าถึงข้อมูลสำเร็จ รอการพิจารณาจากเจ้าของข้อมูล"
            );
            setTimeout(() => setSuccessMsg(""), 4000);
            if (activeTab === "requests") loadRequests(statusFilter, requestPage.page);
            loadApprovedAccess();
          }}
        />
      )}
    </DashboardShell>
  );
}
