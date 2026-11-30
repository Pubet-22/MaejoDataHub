import { useState } from "react";
import { CATEGORY_OPTIONS } from "../constants/categories";

/**
 * ฟอร์มแก้ไข metadata ของชุดข้อมูลแบบ inline (ใช้ในหน้ารายละเอียด)
 * ปุ่มบันทึกจะใช้ได้ก็ต่อเมื่อมีการเปลี่ยนค่าจริงเมื่อเทียบกับค่าตั้งต้น (dirty-check)
 */
export default function DatasetMetaForm({ dataset, saving, serverError, onSave, onCancel }) {
  const initial = {
    title: dataset.title || "",
    description: dataset.description || "",
    collectionMethod: dataset.collectionMethod || "",
    category: dataset.category || "",
    visibility: dataset.visibility || "PRIVATE",
  };
  const [form, setForm] = useState(initial);
  const [errors, setErrors] = useState({});

  const isDirty = Object.keys(initial).some((k) => form[k].trim() !== initial[k].trim());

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

    setErrors(next);
    return Object.keys(next).length === 0;
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (!isDirty || !validate()) return;
    onSave({
      title: form.title.trim(),
      description: form.description.trim(),
      collectionMethod: form.collectionMethod.trim(),
      category: form.category.trim(),
      visibility: form.visibility,
    });
  }

  return (
    <form className="kg-detail-section" onSubmit={handleSubmit} noValidate>
      <h2 className="kg-detail-section__title">แก้ไขข้อมูลชุดข้อมูล</h2>

      {serverError && <div className="kg-banner kg-banner--error">{serverError}</div>}

      <div className={`kg-field ${errors.title ? "kg-field--invalid" : ""}`}>
        <label htmlFor="meta-title">หัวข้อ</label>
        <input id="meta-title" name="title" value={form.title} onChange={handleChange} />
        {errors.title ? (
          <span className="kg-field-error">{errors.title}</span>
        ) : (
          <span className="kg-field-hint">10-50 ตัวอักษร</span>
        )}
      </div>

      <div className={`kg-field ${errors.description ? "kg-field--invalid" : ""}`}>
        <label htmlFor="meta-description">คำอธิบาย</label>
        <textarea id="meta-description" name="description" value={form.description} onChange={handleChange} />
        {errors.description && <span className="kg-field-error">{errors.description}</span>}
      </div>

      <div className="kg-field">
        <label htmlFor="meta-collectionMethod">วิธีการเก็บรวบรวม</label>
        <input
          id="meta-collectionMethod"
          name="collectionMethod"
          value={form.collectionMethod}
          onChange={handleChange}
        />
      </div>

      <div className={`kg-field ${errors.category ? "kg-field--invalid" : ""}`}>
        <label htmlFor="meta-category">หมวดหมู่</label>
        <select id="meta-category" name="category" value={form.category} onChange={handleChange}>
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
        <label htmlFor="meta-visibility">สิทธิ์การเข้าถึง</label>
        <select id="meta-visibility" name="visibility" value={form.visibility} onChange={handleChange}>
          <option value="PRIVATE">Private — ต้องขอสิทธิ์ก่อนเข้าถึง</option>
          <option value="PUBLIC">Public — เปิดเผยสาธารณะ</option>
        </select>
      </div>

      <div className="kg-modal__actions" style={{ justifyContent: "flex-start" }}>
        <button type="submit" className="kg-btn kg-btn-primary" disabled={saving || !isDirty}>
          {saving ? "กำลังบันทึก..." : "บันทึกการแก้ไข"}
        </button>
        <button type="button" className="kg-btn kg-btn-outline" onClick={onCancel} disabled={saving}>
          ยกเลิก
        </button>
        {!isDirty && <span className="kg-field-hint">ยังไม่มีการเปลี่ยนแปลง</span>}
      </div>
    </form>
  );
}
