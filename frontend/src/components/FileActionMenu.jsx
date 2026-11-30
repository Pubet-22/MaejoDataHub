import { useEffect, useRef, useState } from "react";

/**
 * ปุ่มเมนูแบบเลื่อนลง ("จัดการไฟล์ ▾") รวมการกระทำหลายอย่างไว้ในปุ่มเดียว
 * items: [{ label, onClick, disabled?, hint?, danger? }]
 */
export default function FileActionMenu({ label = "จัดการไฟล์", items, busy = false }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);

  // ปิดเมนูเมื่อคลิกนอกเมนูหรือกด Esc
  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className="kg-menu" ref={rootRef}>
      <button
        type="button"
        className="kg-btn kg-btn-outline kg-btn-sm"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        disabled={busy}
      >
        {busy ? "กำลังดำเนินการ..." : `${label} ▾`}
      </button>

      {open && (
        <div className="kg-menu__list" role="menu">
          {items
            .filter(Boolean)
            .map((item) => (
              <button
                key={item.label}
                type="button"
                role="menuitem"
                className={`kg-menu__item ${item.danger ? "kg-menu__item--danger" : ""}`}
                disabled={item.disabled}
                onClick={() => {
                  setOpen(false);
                  item.onClick();
                }}
              >
                <span>{item.label}</span>
                {item.hint && <small>{item.hint}</small>}
              </button>
            ))}
        </div>
      )}
    </div>
  );
}
