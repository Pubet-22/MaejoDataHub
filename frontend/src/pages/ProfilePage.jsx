import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import DashboardShell from "../components/DashboardShell";
import { getSession } from "../utils/session";
import { getProfile, updateProfile } from "../api/user";
import { POSITION_OPTIONS, FACULTY_OPTIONS } from "../constants/formOptions";

const NAME_PATTERN = /^[A-Za-zก-๙]+$/;

export default function ProfilePage() {
  const navigate = useNavigate();
  const session = getSession();

  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState(null);
  const [initialForm, setInitialForm] = useState(null); // ค่าตั้งต้นที่โหลดมา ใช้เทียบ dirty-check
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [serverError, setServerError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  useEffect(() => {
    if (!session) {
      navigate("/login");
      return;
    }
    setLoading(true);
    getProfile()
      .then((res) => {
        setProfile(res.data);
        const loaded = {
          firstName: res.data.firstName || "",
          lastName: res.data.lastName || "",
          position: res.data.position || "",
          faculty: res.data.faculty || "",
          departments: res.data.departments || "",
          phone: res.data.phone || "",
          contactInfo: res.data.contactInfo || "",
        };
        setInitialForm(loaded);
        setForm(loaded);
      })
      .catch((err) => setServerError(err.message))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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

    setErrors(next);
    return Object.keys(next).length === 0;
  }

  const isDirty =
    !!form && !!initialForm && Object.keys(initialForm).some((k) => (form[k] || "").trim() !== initialForm[k].trim());

  async function handleSubmit(e) {
    e.preventDefault();
    setServerError("");
    setSuccessMsg("");
    if (!validate()) return;

    setSaving(true);
    try {
      const res = await updateProfile({
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        position: form.position,
        faculty: form.faculty,
        departments: form.departments.trim(),
        phone: form.phone.trim(),
        contactInfo: form.contactInfo.trim(),
      });
      setProfile(res.data);
      setInitialForm({
        firstName: res.data.firstName || "",
        lastName: res.data.lastName || "",
        position: res.data.position || "",
        faculty: res.data.faculty || "",
        departments: res.data.departments || "",
        phone: res.data.phone || "",
        contactInfo: res.data.contactInfo || "",
      });
      setSuccessMsg("บันทึกข้อมูลส่วนตัวสำเร็จ");
      setTimeout(() => setSuccessMsg(""), 4000);
    } catch (err) {
      setServerError(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (!session) return null;

  return (
    <DashboardShell session={session}>
      <div className="kg-detail-page">
        <button className="kg-back-link" onClick={() => navigate(-1)}>
          ← กลับ
        </button>

        <h1 className="kg-detail-header__title" style={{ marginBottom: 4 }}>
          ข้อมูลส่วนตัว
        </h1>
        <p className="kg-content__subtitle" style={{ marginBottom: 22 }}>
          แก้ไขข้อมูลบัญชีของคุณ
        </p>

        {loading && <div className="kg-loading">กำลังโหลด...</div>}

        {serverError && <div className="kg-banner kg-banner--error">{serverError}</div>}
        {successMsg && <div className="kg-banner kg-banner--success">{successMsg}</div>}

        {profile && form && (
          <>
            <div className="kg-detail-section">
              <h2 className="kg-detail-section__title">ข้อมูลบัญชี (แก้ไขไม่ได้)</h2>
              <div className="kg-file-row" style={{ padding: 14 }}>
                <div className="kg-row__meta" style={{ display: "flex", gap: 24, flexWrap: "wrap" }}>
                  <span>Username: {profile.username}</span>
                  <span>Email: {profile.email}</span>
                  <span>สิทธิ์: {profile.role === "DATA_OWNER" ? "เจ้าของข้อมูล" : "ผู้ใช้ข้อมูล"}</span>
                  <span>สมัครเมื่อ: {new Date(profile.createdAt).toLocaleDateString("th-TH")}</span>
                </div>
              </div>
            </div>

            <div className="kg-detail-section">
              <h2 className="kg-detail-section__title">แก้ไขข้อมูลส่วนตัว</h2>

              <form className="kg-profile-form" onSubmit={handleSubmit} noValidate>
                <div className="kg-form-row">
                  <div className={`kg-field ${errors.firstName ? "kg-field--invalid" : ""}`}>
                    <label htmlFor="firstName">ชื่อ</label>
                    <input
                      id="firstName"
                      name="firstName"
                      value={form.firstName}
                      onChange={handleChange}
                    />
                    {errors.firstName && <span className="kg-field-error">{errors.firstName}</span>}
                  </div>

                  <div className={`kg-field ${errors.lastName ? "kg-field--invalid" : ""}`}>
                    <label htmlFor="lastName">นามสกุล</label>
                    <input
                      id="lastName"
                      name="lastName"
                      value={form.lastName}
                      onChange={handleChange}
                    />
                    {errors.lastName && <span className="kg-field-error">{errors.lastName}</span>}
                  </div>
                </div>

                <div className={`kg-field ${errors.position ? "kg-field--invalid" : ""}`}>
                  <label htmlFor="position">ตำแหน่ง</label>
                  <select id="position" name="position" value={form.position} onChange={handleChange}>
                    <option value="">— เลือกตำแหน่ง —</option>
                    {POSITION_OPTIONS.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                  {errors.position && <span className="kg-field-error">{errors.position}</span>}
                </div>

                <div className="kg-form-row">
                  <div className={`kg-field ${errors.faculty ? "kg-field--invalid" : ""}`}>
                    <label htmlFor="faculty">คณะ</label>
                    <select id="faculty" name="faculty" value={form.faculty} onChange={handleChange}>
                      <option value="">— เลือกคณะ —</option>
                      {FACULTY_OPTIONS.map((f) => (
                        <option key={f} value={f}>
                          {f}
                        </option>
                      ))}
                    </select>
                    {errors.faculty && <span className="kg-field-error">{errors.faculty}</span>}
                  </div>

                  <div className={`kg-field ${errors.departments ? "kg-field--invalid" : ""}`}>
                    <label htmlFor="departments">สาขา</label>
                    <input
                      id="departments"
                      name="departments"
                      value={form.departments}
                      onChange={handleChange}
                      placeholder="เช่น เทคโนโลยีสารสนเทศ"
                    />
                    {errors.departments && <span className="kg-field-error">{errors.departments}</span>}
                  </div>
                </div>

                <div className="kg-field">
                  <label htmlFor="phone">เบอร์โทรศัพท์ (ไม่บังคับ)</label>
                  <input
                    id="phone"
                    name="phone"
                    value={form.phone}
                    onChange={handleChange}
                    placeholder="08xxxxxxxx"
                  />
                </div>

                <div className="kg-field">
                  <label htmlFor="contactInfo">ข้อมูลติดต่อเพิ่มเติม (ไม่บังคับ)</label>
                  <textarea
                    id="contactInfo"
                    name="contactInfo"
                    value={form.contactInfo}
                    onChange={handleChange}
                    placeholder="เช่น Line ID, ที่อยู่สำหรับติดต่องาน"
                  />
                </div>

                <button type="submit" className="kg-btn kg-btn-primary" disabled={saving || !isDirty}>
                  {saving ? "กำลังบันทึก..." : "บันทึกการเปลี่ยนแปลง"}
                </button>
              </form>
            </div>
          </>
        )}
      </div>
    </DashboardShell>
  );
}
