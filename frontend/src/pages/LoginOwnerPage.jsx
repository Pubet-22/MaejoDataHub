import { useState } from "react";
import { useLocation, useNavigate, Link } from "react-router-dom";
import AuthLayout from "../components/AuthLayout";
import { loginDataOwner } from "../api/auth";
import { saveSession } from "../utils/session";

const EMAIL_PATTERN = /^[A-Za-z0-9._%+-]+@mju\.ac\.th$/;

export default function LoginOwnerPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const successMessage = location.state?.successMessage;

  const [form, setForm] = useState({ email: "", password: "" });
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
    if (!form.email.trim()) next.email = "กรุณากรอกอีเมล";
    else if (!EMAIL_PATTERN.test(form.email.trim()))
      next.email = "อีเมลต้องลงท้ายด้วย @mju.ac.th";

    if (!form.password) next.password = "กรุณากรอกรหัสผ่าน";

    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setServerError("");
    if (!validate()) return;

    setLoading(true);
    try {
      const res = await loginDataOwner({
        email: form.email.trim(),
        password: form.password,
      });
      saveSession(res.data);
      navigate("/dashboard/owner");
    } catch (err) {
      setServerError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout
      tag="Form · Login · Data Owner"
      title="เข้าสู่ระบบเจ้าของข้อมูล"
      subtitle="สำหรับอาจารย์ นักวิจัย และหน่วยงานที่นำเข้าข้อมูลสู่ระบบ"
      footer={
        <>
          <p className="auth-switch">
            ยังไม่มีบัญชีเจ้าของข้อมูล? <Link to="/register-owner">สมัครสมาชิก</Link>
          </p>
          <p className="auth-switch">
            เข้าสู่ระบบในฐานะผู้ใช้ทั่วไป? <Link to="/login">คลิกที่นี่</Link>
          </p>
        </>
      }
    >
      {successMessage && <div className="auth-banner auth-banner--success">{successMessage}</div>}
      {serverError && <div className="auth-banner auth-banner--error">{serverError}</div>}

      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <div className={`field ${errors.email ? "field--invalid" : ""}`}>
          <label htmlFor="email">อีเมล</label>
          <input
            id="email"
            name="email"
            type="email"
            placeholder="vipa@mju.ac.th"
            value={form.email}
            onChange={handleChange}
            autoComplete="email"
          />
          {errors.email && <span className="field-error">{errors.email}</span>}
        </div>

        <div className={`field ${errors.password ? "field--invalid" : ""}`}>
          <label htmlFor="password">รหัสผ่าน</label>
          <input
            id="password"
            name="password"
            type="password"
            placeholder="••••••••"
            value={form.password}
            onChange={handleChange}
            autoComplete="current-password"
          />
          {errors.password && <span className="field-error">{errors.password}</span>}
        </div>

        <button className="auth-submit" type="submit" disabled={loading}>
          {loading ? "กำลังเข้าสู่ระบบ..." : "เข้าสู่ระบบ"}
        </button>
      </form>
    </AuthLayout>
  );
}
