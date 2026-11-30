-- ============================================================================
-- ย้าย Report จากผูกกับ Dataset -> ผูกกับ DatasetFile + ซ่อนไฟล์ระดับไฟล์
--
-- ไม่ต้องรันสคริปต์นี้ก่อนสตาร์ท: Hibernate (ddl-auto=update) จะเพิ่มคอลัมน์ให้เองตอนสตาร์ท
--   report.file_id            (nullable)  -- รายงานเก่า = NULL = freeze ไม่ migrate
--   dataset_file.hidden       (default 0)
--   dataset_file.hidden_at
-- สคริปต์นี้ใช้ "หลังสตาร์ทแอปครั้งแรกแล้ว" เพื่อเพิ่ม FOREIGN KEY ให้ report.file_id
-- ============================================================================

USE maejo_datahub;

-- ตรวจข้อมูลกำพร้า (ต้องไม่มีแถวคืนมา)
SELECT 'report.file_id ไม่มีไฟล์จริง' AS problem, r.report_id, r.file_id
FROM report r LEFT JOIN dataset_file f ON f.file_id = r.file_id
WHERE r.file_id IS NOT NULL AND f.file_id IS NULL;

ALTER TABLE report
  ADD CONSTRAINT fk_report_file
  FOREIGN KEY (file_id) REFERENCES dataset_file (file_id)
  ON DELETE CASCADE;

-- (ทางเลือก) ดูรายงานเก่าที่ถูก freeze
-- SELECT report_id, dataset_id, status, reason FROM report WHERE file_id IS NULL;
