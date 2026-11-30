-- ============================================================================
-- File Versioning & Audit Log (Version ระดับชุดข้อมูล แบบ Kaggle)
--
-- Hibernate (ddl-auto=update) สร้างให้เองตอนสตาร์ท backend — ไม่ต้องรันอะไรก่อน:
--   ตารางใหม่ dataset_version (version_id, dataset_id, version_number, change_type,
--                              created_by, created_at, note) + unique (dataset_id, version_number)
--   dataset_file.added_in_version   (INT NOT NULL DEFAULT 1)
--   dataset_file.removed_in_version (INT NULL — มีค่า = ไฟล์ถูกนำออกใน Version นั้น)
--
-- ชุดข้อมูลเดิมที่สร้างก่อนมีระบบนี้: ระบบสร้าง Version 1 ให้อัตโนมัติ "ตอนเปิดประวัติ
-- หรือตอนมีการเพิ่ม/แทนที่/ลบไฟล์ครั้งถัดไป" (ไม่ต้อง backfill ด้วย SQL)
-- ไฟล์ที่เคยถูกแทนที่ไว้ก่อนหน้า (archived) จะถูกจัดเป็น Version ต่อท้ายตามเวลาที่แทนที่
--
-- สคริปต์นี้ "ไม่บังคับ" — ใช้เพิ่ม FK และเช็คผลเท่านั้น
-- ============================================================================

USE maejo_datahub;

-- (ไม่บังคับ) FK: ลบชุดข้อมูลแล้วประวัติ Version หายตาม
-- ต้องรันหลังสตาร์ท backend ครั้งแรก (ให้ Hibernate สร้างตารางก่อน)
ALTER TABLE dataset_version
  ADD CONSTRAINT fk_dataset_version_dataset
  FOREIGN KEY (dataset_id) REFERENCES dataset (dataset_id) ON DELETE CASCADE;

-- เช็คประวัติของชุดข้อมูลหนึ่งชุด (ใส่ dataset_id ที่ต้องการ)
-- SELECT version_number, change_type, created_by, created_at, note
--   FROM dataset_version WHERE dataset_id = 'DSxxxxxxxxxxxxx' ORDER BY version_number DESC;

-- เช็คว่าไฟล์ไหนอยู่ Version ไหน (removed_in_version เป็น NULL = ยังใช้งานอยู่)
-- SELECT file_name, added_in_version, removed_in_version, archived
--   FROM dataset_file WHERE dataset_id = 'DSxxxxxxxxxxxxx' ORDER BY added_in_version, uploaded_at;
