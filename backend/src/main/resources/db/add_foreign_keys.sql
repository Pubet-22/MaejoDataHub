-- ============================================================================
-- เพิ่ม FOREIGN KEY constraint ให้ตรงกับความสัมพันธ์จริงของแอป
--
-- ปัจจุบัน entity ทุกตัวเก็บ "กุญแจอ้างอิง" (owner_id, requester_id, ...) เป็น
-- VARCHAR ธรรมดา ไม่มี @ManyToOne/@JoinColumn ในโค้ด Java เลย Hibernate
-- (ddl-auto=update) จึงไม่เคยสร้าง FK ให้ ฐานข้อมูลจึงไม่บังคับความสัมพันธ์ใดๆ
-- สคริปต์นี้เพิ่ม FK เข้าไปตรงๆ ที่ระดับ SQL โดยไม่ต้องแก้โค้ด Java เลย เพราะ
-- ทุกที่ในโค้ดเรียกผ่าน repository.findById(...) อยู่แล้ว ไม่ได้พึ่งพา JPA
-- relationship object ใดๆ — ปลอดภัยต่อโค้ดที่มีอยู่ 100%
--
-- ข้อยกเว้นที่ตั้งใจ "ไม่" เพิ่ม FK ให้:
--   system_log.user_id  ->  user.user_id
-- เพราะเวลาแอดมิน (ตาราง admin แยกจาก user) ทำรายการ เช่น อนุมัติ/ปฏิเสธ
-- รายงาน หรือแก้ไขชุดข้อมูล ระบบจะบันทึก system_log.user_id เป็น "username
-- ของแอดมิน" ไม่ใช่ user_id จริงของตาราง user (ดู AdminService.java,
-- DatasetService.getFileForAdmin) ถ้าใส่ FK ตรงนี้ การกระทำของแอดมินทุกครั้ง
-- จะ insert log ไม่ผ่านทันที (FK constraint violation) — เป็นจุดที่ควรแก้ใน
-- โค้ดก่อน (เช่น แยกคอลัมน์ actor_type หรือเก็บ admin username คนละคอลัมน์)
-- ไม่ใช่แก้ที่ฐานข้อมูลตรงๆ
--
-- ก่อนรัน: ให้สำรองฐานข้อมูลก่อน (mysqldump) เพราะการเพิ่ม FK จะ "ล้มเหลว
-- ทันที" ถ้ามีข้อมูลเก่าที่อ้างอิง id ที่ไม่มีอยู่จริงหลงเหลืออยู่ (ข้อมูลกำพร้า/
-- orphan) — รัน SECTION 0 ก่อนเสมอเพื่อเช็คว่ามีข้อมูลกำพร้าหรือไม่
-- ============================================================================

USE maejo_datahub;

-- ----------------------------------------------------------------------------
-- SECTION 0: เช็คข้อมูลกำพร้าก่อนรัน ALTER TABLE จริง
-- ถ้า query ไหนคืนแถวมา ต้องแก้/ลบแถวนั้นก่อน ไม่งั้น SECTION 1 จะ error
-- ----------------------------------------------------------------------------

SELECT 'dataset.owner_id ไม่มีผู้ใช้จริง' AS problem, d.dataset_id, d.owner_id
FROM dataset d LEFT JOIN user u ON u.user_id = d.owner_id
WHERE u.user_id IS NULL;

SELECT 'dataset_file.dataset_id ไม่มีชุดข้อมูลจริง' AS problem, f.file_id, f.dataset_id
FROM dataset_file f LEFT JOIN dataset d ON d.dataset_id = f.dataset_id
WHERE d.dataset_id IS NULL;

SELECT 'access_request.dataset_id ไม่มีชุดข้อมูลจริง' AS problem, a.access_request_id, a.dataset_id
FROM access_request a LEFT JOIN dataset d ON d.dataset_id = a.dataset_id
WHERE d.dataset_id IS NULL;

SELECT 'access_request.requester_id ไม่มีผู้ใช้จริง' AS problem, a.access_request_id, a.requester_id
FROM access_request a LEFT JOIN user u ON u.user_id = a.requester_id
WHERE u.user_id IS NULL;

SELECT 'report.dataset_id ไม่มีชุดข้อมูลจริง' AS problem, r.report_id, r.dataset_id
FROM report r LEFT JOIN dataset d ON d.dataset_id = r.dataset_id
WHERE d.dataset_id IS NULL;

SELECT 'report.reporter_id ไม่มีผู้ใช้จริง' AS problem, r.report_id, r.reporter_id
FROM report r LEFT JOIN user u ON u.user_id = r.reporter_id
WHERE u.user_id IS NULL;

SELECT 'data_owner.user_id ไม่มีผู้ใช้จริง' AS problem, o.user_id
FROM data_owner o LEFT JOIN user u ON u.user_id = o.user_id
WHERE u.user_id IS NULL;

-- ----------------------------------------------------------------------------
-- SECTION 1: เพิ่ม FOREIGN KEY จริง
--
-- - ตารางที่เป็น "ของ" ชุดข้อมูลโดยตรง (dataset_file, access_request, report)
--   ใช้ ON DELETE CASCADE: ลบ dataset แล้วแถวลูกหายตามไปด้วยอัตโนมัติ
--   (dataset_file ถูกโค้ด DatasetService.delete() ลบมือไว้ก่อนอยู่แล้ว —
--   CASCADE ตรงนี้เป็นตาข่ายนิรภัยเผื่อมีทางลบ dataset อื่นในอนาคตที่ลืมลบไฟล์
--   ก่อน ส่วน access_request/report ปัจจุบันโค้ดไม่ได้ลบตามเลย ทำให้เกิด
--   ข้อมูลกำพร้าเวลาเจ้าของลบชุดข้อมูลที่เคยมีคนขอสิทธิ์/รายงานไว้ — CASCADE
--   จุดนี้แก้บั๊กนั้นไปในตัว)
-- - ตารางที่อ้างอิงถึง "คน" (dataset.owner_id, access_request.requester_id,
--   report.reporter_id, data_owner.user_id) ปล่อยเป็นค่า default (RESTRICT)
--   เพราะระบบยังไม่มีฟีเจอร์ลบผู้ใช้อยู่แล้ว ไม่กระทบพฤติกรรมปัจจุบัน
-- ----------------------------------------------------------------------------

ALTER TABLE dataset
  ADD CONSTRAINT fk_dataset_owner
  FOREIGN KEY (owner_id) REFERENCES user (user_id);

ALTER TABLE dataset_file
  ADD CONSTRAINT fk_dataset_file_dataset
  FOREIGN KEY (dataset_id) REFERENCES dataset (dataset_id)
  ON DELETE CASCADE;

ALTER TABLE access_request
  ADD CONSTRAINT fk_access_request_dataset
  FOREIGN KEY (dataset_id) REFERENCES dataset (dataset_id)
  ON DELETE CASCADE,
  ADD CONSTRAINT fk_access_request_requester
  FOREIGN KEY (requester_id) REFERENCES user (user_id);

ALTER TABLE report
  ADD CONSTRAINT fk_report_dataset
  FOREIGN KEY (dataset_id) REFERENCES dataset (dataset_id)
  ON DELETE CASCADE,
  ADD CONSTRAINT fk_report_reporter
  FOREIGN KEY (reporter_id) REFERENCES user (user_id);

ALTER TABLE data_owner
  ADD CONSTRAINT fk_data_owner_user
  FOREIGN KEY (user_id) REFERENCES user (user_id)
  ON DELETE CASCADE;

-- ----------------------------------------------------------------------------
-- SECTION 2 (ตรวจสอบ): แสดง FK ทั้งหมดที่เพิ่มเข้าไปในฐานข้อมูลนี้
-- ----------------------------------------------------------------------------

SELECT table_name, constraint_name, column_name, referenced_table_name, referenced_column_name
FROM information_schema.key_column_usage
WHERE table_schema = 'maejo_datahub' AND referenced_table_name IS NOT NULL
ORDER BY table_name;
