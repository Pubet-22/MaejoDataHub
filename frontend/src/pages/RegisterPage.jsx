import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import AuthLayout from "../components/AuthLayout";
import { registerUser } from "../api/auth";
import { POSITION_OPTIONS, FACULTY_OPTIONS } from "../constants/formOptions";

const EMAIL_PATTERN = /^[A-Za-z0-9._%+-]+@mju\.ac\.th$/;
const NAME_PATTERN = /^[A-Za-zก-๙]+$/;
const PASSWORD_PATTERN = /^[A-Za-z0-9!#_.]{6,50}$/;

const INITIAL_FORM = {
  firstName: "",
  lastName: "",
  position: "",
  faculty: "",
  departments: "",
  email: "",
  password: "",
  confirmPassword: "",
};

export default function RegisterPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState(INITIAL_FORM);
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

    if (!form.firstName.trim()) next.firstName = "กรุณากรอกชื่อ";
    else if (!NAME_PATTERN.test(form.firstName.trim()))
      next.firstName = "ใช้ตัวอักษรไทย/อังกฤษเท่านั้น ห้ามเว้นวรรค";

    if (!form.lastName.trim()) next.lastName = "กรุณากรอกนามสกุล";
    else if (!NAME_PATTERN.test(form.lastName.trim()))
      next.lastName = "ใช้ตัวอักษรไทย/อังกฤษเท่านั้น ห้ามเว้นวรรค";

    if (!form.position) next.position = "กรุณาเลือกตำแหน่ง";
    if (!form.faculty) next.faculty = "กรุณาเลือกคณะ";
    if (!form.departments.trim()) next.departments = "กรุณากรอกสาขา";

    if (!form.email.trim()) next.email = "กรุณากรอกอีเมล";
    else if (!EMAIL_PATTERN.test(form.email.trim()))
      next.email = "อีเมลต้องลงท้ายด้วย @mju.ac.th";

    if (!form.password) next.password = "กรุณากรอกรหัสผ่าน";
    else if (!PASSWORD_PATTERN.test(form.password))
      next.password = "6-50 ตัวอักษร ใช้ได้เฉพาะ A-Z a-z 0-9 และ ! # _ .";

    if (form.confirmPassword !== form.password)
      next.confirmPassword = "รหัสผ่านไม่ตรงกัน";

    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setServerError("");
    if (!validate()) return;

    setLoading(true);
    try {
      await registerUser({
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        position: form.position,
        faculty: form.faculty,
        departments: form.departments.trim(),
        email: form.email.trim(),
        password: form.password,
      });
      navigate("/login", {
        state: { successMessage: "สมัครสมาชิกสำเร็จ กรุณาเข้าสู่ระบบ" },
      });
    } catch (err) {
      setServerError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout
      tag="Form · Register"
      title="สมัครสมาชิก"
      subtitle="กรอกข้อมูลเพื่อเข้าใช้งานระบบข้อมูลกลางด้านการเกษตรและวิทยาศาสตร์"
      footer={
        <>
          <p className="auth-switch">
            มีบัญชีอยู่แล้ว? <Link to="/login">เข้าสู่ระบบ</Link>
          </p>
          <p className="auth-switch">
            ต้องการสมัครเป็นเจ้าของข้อมูล? <Link to="/register-owner">คลิกที่นี่</Link>
          </p>
        </>
      }
    >
      {serverError && <div className="auth-banner auth-banner--error">{serverError}</div>}

      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <div className="field-row">
          <div className={`field ${errors.firstName ? "field--invalid" : ""}`}>
            <label htmlFor="firstName">ชื่อ</label>
            <input
              id="firstName"
              name="firstName"
              value={form.firstName}
              onChange={handleChange}
              placeholder="สมชาย"
            />
            {errors.firstName && <span className="field-error">{errors.firstName}</span>}
          </div>

          <div className={`field ${errors.lastName ? "field--invalid" : ""}`}>
            <label htmlFor="lastName">นามสกุล</label>
            <input
              id="lastName"
              name="lastName"
              value={form.lastName}
              onChange={handleChange}
              placeholder="ดีงาม"
            />
            {errors.lastName && <span className="field-error">{errors.lastName}</span>}
          </div>
        </div>

        <div className={`field ${errors.position ? "field--invalid" : ""}`}>
          <label htmlFor="position">ตำแหน่ง</label>
          <select id="position" name="position" value={form.position} onChange={handleChange}>
            <option value="">— เลือกตำแหน่ง —</option>
            {POSITION_OPTIONS.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
          {errors.position && <span className="field-error">{errors.position}</span>}
        </div>

        <div className="field-row">
          <div className={`field ${errors.faculty ? "field--invalid" : ""}`}>
            <label htmlFor="faculty">คณะ</label>
            <select id="faculty" name="faculty" value={form.faculty} onChange={handleChange}>
              <option value="">— เลือกคณะ —</option>
              {FACULTY_OPTIONS.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
            {errors.faculty && <span className="field-error">{errors.faculty}</span>}
          </div>

          <div className={`field ${errors.departments ? "field--invalid" : ""}`}>
            <label htmlFor="departments">สาขา</label>
            <input
              id="departments"
              name="departments"
              value={form.departments}
              onChange={handleChange}
              placeholder="เช่น เทคโนโลยีสารสนเทศ"
            />
            {errors.departments && <span className="field-error">{errors.departments}</span>}
          </div>
        </div>

        <div className={`field ${errors.email ? "field--invalid" : ""}`}>
          <label htmlFor="email">อีเมล</label>
          <input
            id="email"
            name="email"
            type="email"
            value={form.email}
            onChange={handleChange}
            placeholder="somchai@mju.ac.th"
            autoComplete="email"
          />
          {errors.email ? (
            <span className="field-error">{errors.email}</span>
          ) : (
            <span className="field-hint">ต้องลงท้ายด้วย @mju.ac.th</span>
          )}
        </div>

        <div className="field-row">
          <div className={`field ${errors.password ? "field--invalid" : ""}`}>
            <label htmlFor="password">รหัสผ่าน</label>
            <input
              id="password"
              name="password"
              type="password"
              value={form.password}
              onChange={handleChange}
              placeholder="••••••••"
              autoComplete="new-password"
            />
            {errors.password ? (
              <span className="field-error">{errors.password}</span>
            ) : (
              <span className="field-hint">6-50 ตัวอักษร A-Z a-z 0-9 ! # _ .</span>
            )}
          </div>

          <div className={`field ${errors.confirmPassword ? "field--invalid" : ""}`}>
            <label htmlFor="confirmPassword">ยืนยันรหัสผ่าน</label>
            <input
              id="confirmPassword"
              name="confirmPassword"
              type="password"
              value={form.confirmPassword}
              onChange={handleChange}
              placeholder="••••••••"
              autoComplete="new-password"
            />
            {errors.confirmPassword && (
              <span className="field-error">{errors.confirmPassword}</span>
            )}
          </div>
        </div>

        <button className="auth-submit" type="submit" disabled={loading}>
          {loading ? "กำลังสมัครสมาชิก..." : "สมัครสมาชิก"}
        </button>
      </form>
    </AuthLayout>
  );
}
