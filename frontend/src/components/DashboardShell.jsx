import { Link, useNavigate } from "react-router-dom";
import { clearSession } from "../utils/session";
import "../styles/dashboard.css";

function initials(name = "") {
  const parts = name.trim().split(" ").filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

export default function DashboardShell({
  session,
  tabs,
  activeTab,
  onTabChange,
  searchValue,
  onSearchChange,
  onSearchSubmit,
  children,
}) {
  const navigate = useNavigate();

  function handleLogout() {
    clearSession();
    navigate("/login");
  }

  const roleLabel = session?.role === "DATA_OWNER" ? "เจ้าของข้อมูล" : "ผู้ใช้ข้อมูล";

  return (
    <div className="dashboard-shell">
      <header className="kg-navbar">
        <div className="kg-navbar__brand">
          <div className="kg-navbar__logo">MJU</div>
          <span className="kg-navbar__title">Data Hub</span>
        </div>

        {onSearchSubmit && (
          <form
            className="kg-navbar__search"
            onSubmit={(e) => {
              e.preventDefault();
              onSearchSubmit();
            }}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="7" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input
              type="text"
              placeholder="ค้นหาชุดข้อมูล..."
              value={searchValue}
              onChange={(e) => onSearchChange(e.target.value)}
            />
          </form>
        )}

        <div className="kg-navbar__user">
          {session?.role === "ADMIN" ? (
            <>
              <div className="kg-avatar">{initials(session?.username)}</div>
              <div style={{ display: "flex", flexDirection: "column", lineHeight: 1.2 }}>
                <span className="kg-navbar__username">{session?.username}</span>
                <span className="kg-navbar__role">{roleLabel}</span>
              </div>
            </>
          ) : (
            <Link to="/profile" className="kg-navbar__profile" title="แก้ไขข้อมูลส่วนตัว">
              <div className="kg-avatar">{initials(session?.username)}</div>
              <div style={{ display: "flex", flexDirection: "column", lineHeight: 1.2 }}>
                <span className="kg-navbar__username">{session?.username}</span>
                <span className="kg-navbar__role">{roleLabel} · แก้ไขโปรไฟล์</span>
              </div>
            </Link>
          )}
          <button className="kg-logout" onClick={handleLogout}>
            ออกจากระบบ
          </button>
        </div>
      </header>

      <div className="kg-body">
        {tabs && (
          <aside className="kg-sidebar">
            <div className="kg-sidebar__label">เมนู</div>
            {tabs.map((tab) => (
              <button
                key={tab.key}
                className={`kg-nav-item ${activeTab === tab.key ? "kg-nav-item--active" : ""}`}
                onClick={() => onTabChange(tab.key)}
              >
                {tab.label}
              </button>
            ))}
          </aside>
        )}

        <div className="kg-content">{children}</div>
      </div>
    </div>
  );
}
