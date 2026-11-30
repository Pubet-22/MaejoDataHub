import { useEffect, useRef, useState } from "react";
import * as XLSX from "xlsx";
import * as pdfjsLib from "pdfjs-dist";
import { getAttachmentKind } from "../utils/attachmentKind";

pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.mjs`;

// ซูมเข้าครั้งละ 10% สูงสุด 150% (ทุกชนิดไฟล์)
const MIN_ZOOM = 1;
const MAX_ZOOM = 1.5;
const ZOOM_STEP = 0.1;
const MAX_ROWS = 200;
const MAX_COLS = 30;
const MAX_TEXT_CHARS = 50000;

/** แยก CSV แบบรองรับเครื่องหมายคำพูด (ฟิลด์ที่มี comma อยู่ข้างใน) */
function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length && rows.length < MAX_ROWS; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") {
      row.push(cell);
      cell = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else cell += ch;
  }
  if ((cell !== "" || row.length > 0) && rows.length < MAX_ROWS) {
    row.push(cell);
    rows.push(row);
  }
  return rows.map((r) => r.slice(0, MAX_COLS));
}

/**
 * ตัวดูไฟล์แบบฝังในหน้า (ใช้ทั้งไฟล์ในชุดข้อมูลและไฟล์แนบของคำขอ) ซูมเข้า/ออกได้ทุกชนิดที่แสดงได้:
 * รูปภาพ, PDF (เลื่อนหน้าได้), CSV/Excel (ตาราง), ไฟล์ข้อความ
 */
export default function FileViewer({ fileName, fileType, fetchBlob, maxHeight = "65vh" }) {
  const kind = getAttachmentKind(fileName, fileType);
  const fetchRef = useRef(fetchBlob); // เก็บฟังก์ชันดึงไฟล์ล่าสุดไว้ ไม่ให้ effect โหลดซ้ำเมื่อ parent render ใหม่

  const [content, setContent] = useState(null); // { type, data }
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [zoom, setZoom] = useState(1);

  const pdfDocRef = useRef(null);
  const [pdfPage, setPdfPage] = useState(1);
  const [pdfNumPages, setPdfNumPages] = useState(1);
  const [pdfImage, setPdfImage] = useState(null);
  const [pdfRendering, setPdfRendering] = useState(false);

  useEffect(() => {
    let objectUrl = null;
    let cancelled = false;

    (async () => {
      setLoading(true);
      setError("");
      setContent(null);
      try {
        const blob = await fetchRef.current();
        if (cancelled) return;

        if (kind === "image") {
          objectUrl = URL.createObjectURL(blob);
          setContent({ type: "image", data: objectUrl });
        } else if (kind === "pdf") {
          const doc = await pdfjsLib.getDocument({ data: await blob.arrayBuffer() }).promise;
          if (cancelled) return;
          pdfDocRef.current = doc;
          setPdfNumPages(doc.numPages);
          setContent({ type: "pdf", data: null });
        } else if (kind === "table") {
          let rows;
          if (/\.csv$/i.test(fileName)) {
            rows = parseCsv(await blob.text());
          } else {
            const wb = XLSX.read(await blob.arrayBuffer(), { type: "array" });
            rows = XLSX.utils
              .sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, defval: "" })
              .slice(0, MAX_ROWS)
              .map((r) => r.slice(0, MAX_COLS).map((c) => String(c)));
          }
          if (!cancelled) setContent({ type: "table", data: rows });
        } else if (kind === "text") {
          const text = await blob.text();
          if (!cancelled) setContent({ type: "text", data: text.slice(0, MAX_TEXT_CHARS) });
        } else {
          setContent({ type: "unsupported", data: null });
        }
      } catch (err) {
        if (!cancelled) setError(err.message || "ไม่สามารถโหลดไฟล์ได้");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [kind, fileName]);

  // PDF: เรนเดอร์หน้าที่เลือกเป็นภาพความละเอียดสูง แล้วซูมด้วยการขยายภาพ
  useEffect(() => {
    if (content?.type !== "pdf" || !pdfDocRef.current) return undefined;
    let cancelled = false;

    (async () => {
      setPdfRendering(true);
      try {
        const page = await pdfDocRef.current.getPage(pdfPage);
        const viewport = page.getViewport({ scale: 2.5 });
        const canvas = document.createElement("canvas");
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        await page.render({ canvasContext: canvas.getContext("2d"), viewport }).promise;
        if (!cancelled) setPdfImage(canvas.toDataURL());
      } catch (err) {
        if (!cancelled) setError("ไม่สามารถแสดงหน้า PDF นี้ได้: " + err.message);
      } finally {
        if (!cancelled) setPdfRendering(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [content, pdfPage]);

  function changeZoom(delta) {
    setZoom((z) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Math.round((z + delta) * 10) / 10)));
  }

  const imageSrc = content?.type === "image" ? content.data : content?.type === "pdf" ? pdfImage : null;

  return (
    <div>
        {loading && <p className="kg-detail-row__value">กำลังโหลดไฟล์...</p>}

        {!loading && error && (
          <p className="kg-request__reason" style={{ color: "var(--kg-red)" }}>
            {error}
          </p>
        )}

        {!loading && !error && content && content.type !== "unsupported" && (
          <>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8, flexWrap: "wrap" }}>
              <button
                type="button"
                className="kg-btn kg-btn-outline kg-btn-sm"
                onClick={() => changeZoom(-ZOOM_STEP)}
                disabled={zoom <= MIN_ZOOM}
                aria-label="ซูมออก"
              >
                −
              </button>
              <span style={{ minWidth: 48, textAlign: "center", fontSize: 13 }}>{Math.round(zoom * 100)}%</span>
              <button
                type="button"
                className="kg-btn kg-btn-outline kg-btn-sm"
                onClick={() => changeZoom(ZOOM_STEP)}
                disabled={zoom >= MAX_ZOOM}
                aria-label="ซูมเข้า"
              >
                +
              </button>
              <button
                type="button"
                className="kg-btn kg-btn-outline kg-btn-sm"
                onClick={() => setZoom(MIN_ZOOM)}
                disabled={zoom === MIN_ZOOM}
              >
                รีเซ็ต
              </button>

              {content.type === "pdf" && (
                <span style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 8 }}>
                  <button
                    type="button"
                    className="kg-btn kg-btn-outline kg-btn-sm"
                    onClick={() => setPdfPage((p) => p - 1)}
                    disabled={pdfPage <= 1 || pdfRendering}
                  >
                    ← ก่อนหน้า
                  </button>
                  <span style={{ fontSize: 12.5 }}>
                    หน้า {pdfPage} / {pdfNumPages}
                  </span>
                  <button
                    type="button"
                    className="kg-btn kg-btn-outline kg-btn-sm"
                    onClick={() => setPdfPage((p) => p + 1)}
                    disabled={pdfPage >= pdfNumPages || pdfRendering}
                  >
                    ถัดไป →
                  </button>
                </span>
              )}
            </div>

            {/* เนื้อหาที่ซูมแล้วเลื่อนดูได้ในกรอบ; Ctrl + ล้อเมาส์ซูมได้ */}
            <div
              style={{ overflow: "auto", maxHeight, borderRadius: 8, border: "1px solid var(--kg-border)" }}
              onWheel={(e) => {
                if (e.ctrlKey || e.metaKey) {
                  e.preventDefault();
                  changeZoom(e.deltaY < 0 ? ZOOM_STEP : -ZOOM_STEP);
                }
              }}
            >
              {imageSrc && (
                <img
                  src={imageSrc}
                  alt={fileName}
                  // height/maxHeight/margin ต้องกำหนดทับ: CSS ของ .kg-file-preview img จำกัดความสูง 420px ทำให้ภาพถูกบีบ
                  style={{ width: `${zoom * 100}%`, height: "auto", maxWidth: "none", maxHeight: "none", margin: 0, display: "block" }}
                />
              )}
              {content.type === "pdf" && !imageSrc && <p style={{ padding: 16 }}>กำลังแสดงหน้า PDF...</p>}

              {content.type === "table" && (
                <table className="kg-table" style={{ fontSize: `${13 * zoom}px` }}>
                  <thead>
                    <tr>
                      {content.data[0]?.map((cell, i) => (
                        <th key={i}>{cell}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {content.data.slice(1).map((row, r) => (
                      <tr key={r}>
                        {row.map((cell, c) => (
                          <td key={c}>{cell}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}

              {content.type === "text" && (
                <pre style={{ margin: 0, padding: 12, whiteSpace: "pre-wrap", fontSize: `${13 * zoom}px` }}>
                  {content.data}
                </pre>
              )}
            </div>
            <span className="kg-field-hint">กด Ctrl + ล้อเมาส์เพื่อซูม</span>
          </>
        )}

    </div>
  );
}
