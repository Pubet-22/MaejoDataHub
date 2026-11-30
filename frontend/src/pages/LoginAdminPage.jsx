import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import AuthLayout from "../components/AuthLayout";
import { loginAdmin } from "../api/auth";
import { saveSession } from "../utils/session";

export default function LoginAdminPage() {
  const navigate = useNavigate();

  const [form, setForm] = useState({ username: "", password: "" });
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
    if (!form.username.trim()) next.username = "กรุณากรอกชื่อผู้ใช้";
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
      const res = await loginAdmin({ username: form.username.trim(), password: form.password });
      saveSession(res.data);
      navigate("/dashboard/admin");
    } catch (err) {
      setServerError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout
      tag="Form · Login · Admin"
      title="เข้าสู่ระบบผู้ดูแลระบบ"
      subtitle="สำหรับผู้ดูแลระบบเท่านั้น"
      footer={
        <p className="auth-switch">
          กลับไปเข้าสู่ระบบผู้ใช้ทั่วไป? <Link to="/login">คลิกที่นี่</Link>
        </p>
      }
    >
      {serverError && <div className="auth-banner auth-banner--error">{serverError}</div>}

      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <div className={`field ${errors.username ? "field--invalid" : ""}`}>
          <label htmlFor="username">ชื่อผู้ใช้</label>
          <input
            id="username"
            name="username"
            value={form.username}
            onChange={handleChange}
            placeholder="admin"
            autoComplete="username"
          />
          {errors.username && <span className="field-error">{errors.username}</span>}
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
