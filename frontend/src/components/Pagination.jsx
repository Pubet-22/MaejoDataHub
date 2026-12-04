/**
 * แถบเปลี่ยนหน้า — page เริ่มที่ 0 (ตรงกับ API) แต่แสดงผลเริ่มที่ 1
 * ซ่อนตัวเองเมื่อมีหน้าเดียว
 */
export default function Pagination({ page, totalPages, totalItems, pageSize, onChange }) {
  if (!totalPages || totalPages <= 1) return null;

  const first = page * pageSize + 1;
  const last = Math.min((page + 1) * pageSize, totalItems);

  return (
    <nav className="kg-pagination" aria-label="เปลี่ยนหน้า">
      <span className="kg-pagination__info">
        {first}–{last} จาก {totalItems} รายการ
      </span>
      <div className="kg-pagination__pages">
        <button
          type="button"
          className="kg-pagination__btn"
          onClick={() => onChange(page - 1)}
          disabled={page === 0}
          aria-label="หน้าก่อนหน้า"
        >
          ‹
        </button>
        {pageNumbers(page, totalPages).map((n, i) =>
          n === null ? (
            <span key={`gap-${i}`} className="kg-pagination__gap">
              …
            </span>
          ) : (
            <button
              key={n}
              type="button"
              className={`kg-pagination__btn ${n === page ? "kg-pagination__btn--active" : ""}`}
              onClick={() => onChange(n)}
              aria-current={n === page ? "page" : undefined}
            >
              {n + 1}
            </button>
          )
        )}
        <button
          type="button"
          className="kg-pagination__btn"
          onClick={() => onChange(page + 1)}
          disabled={page >= totalPages - 1}
          aria-label="หน้าถัดไป"
        >
          ›
        </button>
      </div>
    </nav>
  );
}

/** หน้าแรก หน้าสุดท้าย และหน้ารอบๆ หน้าปัจจุบัน; null = ช่องว่าง (…) */
function pageNumbers(page, totalPages) {
  const wanted = new Set([0, totalPages - 1, page - 1, page, page + 1]);
  const sorted = [...wanted].filter((n) => n >= 0 && n < totalPages).sort((a, b) => a - b);
  const result = [];
  sorted.forEach((n, i) => {
    if (i > 0 && n - sorted[i - 1] > 1) result.push(null);
    result.push(n);
  });
  return result;
}
