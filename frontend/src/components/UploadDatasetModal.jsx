import { useState } from "react";
import { uploadDataset } from "../api/dataset";
import { CATEGORY_OPTIONS } from "../constants/categories";

const INITIAL_FORM = {
  title: "",
  description: "",
  collectionMethod: "",
  category: "",
  visibility: "PRIVATE",
};

export default function UploadDatasetModal({ onClose, onSuccess }) {
  const [form, setForm] = useState(INITIAL_FORM);
  const [files, setFiles] = useState([]);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [loading, setLoading] = useState(false);

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: undefined }));
  }

  function validate() {
    const next = {};
    if (!form.title.trim()) next.title = "กรุณากรอกหัวข้อ";
    else if (form.title.trim().length < 10 || form.title.trim().length > 50)
      next.title = "หัวข้อต้องมีความยาว 10-50 ตัวอักษร";

    if (!form.description.trim()) next.description = "กรุณากรอกคำอธิบาย";
    else if (form.description.trim().length > 500)
      next.description = "คำอธิบายต้องไม่เกิน 500 ตัวอักษร";

    if (!form.category) next.category = "กรุณาเลือกหมวดหมู่";

    if (files.length === 0) next.file = "กรุณาเลือกไฟล์ที่ต้องการอัปโหลดอย่างน้อย 1 ไฟล์";
    else if (files.length > 20) next.file = "อัปโหลดได้ครั้งละไม่เกิน 20 ไฟล์";
    else {
      const seen = new Set();
      for (const f of files) {
        const key = f.name.trim().toLowerCase();
        if (seen.has(key)) {
          next.file = `ชื่อไฟล์ซ้ำกัน: ${f.name}`;
          break;
        }
        seen.add(key);
      }
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setServerError("");
    if (!validate()) return;

    const formData = new FormData();
    formData.append("title", form.title.trim());
    formData.append("description", form.description.trim());
    formData.append("collectionMethod", form.collectionMethod.trim());
    formData.append("category", form.category.trim());
    formData.append("visibility", form.visibility);
    files.forEach((f) => formData.append("files", f));

    setLoading(true);
    try {
      await uploadDataset(formData);
      onSuccess();
    } catch (err) {
      setServerError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="kg-modal-overlay" onClick={onClose}>
      <div className="kg-modal" onClick={(e) => e.stopPropagation()}>
        <h3 className="kg-modal__title">อัปโหลดชุดข้อมูลใหม่</h3>
        <p className="kg-modal__subtitle">กรอกรายละเอียด Metadata และเลือกไฟล์ที่ต้องการเผยแพร่</p>

        {serverError && <div className="kg-banner kg-banner--error">{serverError}</div>}

        <form onSubmit={handleSubmit} noValidate>
          <div className={`kg-field ${errors.title ? "kg-field--invalid" : ""}`}>
            <label htmlFor="title">หัวข้อ</label>
            <input
              id="title"
              name="title"
              value={form.title}
              onChange={handleChange}
              placeholder="เช่น สถิติน้ำฝนปี 2568"
            />
            {errors.title ? (
              <span className="kg-field-error">{errors.title}</span>
            ) : (
              <span className="kg-field-hint">10-50 ตัวอักษร</span>
            )}
          </div>

          <div className={`kg-field ${errors.description ? "kg-field--invalid" : ""}`}>
            <label htmlFor="description">คำอธิบาย</label>
            <textarea
              id="description"
              name="description"
              value={form.description}
              onChange={handleChange}
              placeholder="รายละเอียดและที่มาของข้อมูล"
            />
            {errors.description && <span className="kg-field-error">{errors.description}</span>}
          </div>

          <div className="kg-field">
            <label htmlFor="collectionMethod">วิธีการเก็บรวบรวม (ไม่บังคับ)</label>
            <input
              id="collectionMethod"
              name="collectionMethod"
              value={form.collectionMethod}
              onChange={handleChange}
              placeholder="เช่น เก็บจากสถานีตรวจวัดอัตโนมัติ"
            />
          </div>

          <div className={`kg-field ${errors.category ? "kg-field--invalid" : ""}`}>
            <label htmlFor="category">หมวดหมู่</label>
            <select id="category" name="category" value={form.category} onChange={handleChange}>
              <option value="">— เลือกหมวดหมู่ —</option>
              {CATEGORY_OPTIONS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            {errors.category && <span className="kg-field-error">{errors.category}</span>}
          </div>

          <div className="kg-field">
            <label htmlFor="visibility">สิทธิ์การเข้าถึง</label>
            <select id="visibility" name="visibility" value={form.visibility} onChange={handleChange}>
              <option value="PRIVATE">Private — ต้องขอสิทธิ์ก่อนเข้าถึง</option>
              <option value="PUBLIC">Public — เปิดเผยสาธารณะ</option>
            </select>
          </div>

          <div className={`kg-field ${errors.file ? "kg-field--invalid" : ""}`}>
            <label htmlFor="file">ไฟล์ข้อมูล (เลือกได้หลายไฟล์)</label>
            <input
              id="file"
              name="file"
              type="file"
              multiple
              onChange={(e) => {
                setFiles(Array.from(e.target.files || []));
                setErrors((prev) => ({ ...prev, file: undefined }));
              }}
            />
            {files.length > 0 && (
              <ul style={{ margin: "6px 0 0", paddingLeft: 18, fontSize: 13 }}>
                {files.map((f, i) => (
                  <li key={`${f.name}-${i}`}>
                    {f.name}{" "}
                    <button
                      type="button"
                      className="kg-btn kg-btn-outline kg-btn-sm"
                      style={{ marginLeft: 6 }}
                      onClick={() => setFiles((prev) => prev.filter((_, idx) => idx !== i))}
                    >
                      เอาออก
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {errors.file ? (
              <span className="kg-field-error">{errors.file}</span>
            ) : (
              <span className="kg-field-hint">ชื่อไฟล์ห้ามซ้ำกันภายในชุดข้อมูลเดียวกัน</span>
            )}
          </div>

          <div className="kg-modal__actions">
            <button type="button" className="kg-btn kg-btn-outline" onClick={onClose}>
              ยกเลิก
            </button>
            <button type="submit" className="kg-btn kg-btn-primary" disabled={loading}>
              {loading ? "กำลังอัปโหลด..." : "อัปโหลด"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
