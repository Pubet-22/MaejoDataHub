-- ============================================================================
-- แทนที่ไฟล์ที่ถูกรายงาน (replace file) + SHA-256 ของไฟล์
-- Hibernate (ddl-auto=update) เพิ่มคอลัมน์ให้เองตอนสตาร์ท:
--   dataset_file.sha256, archived, archived_at, replaced_by_file_id
--   report.replaced_file_id
-- (คอลัมน์ report.snapshot_before / fix_summary จากรอบก่อนไม่ได้ใช้แล้ว จะลบหรือปล่อยไว้ก็ได้)
-- ============================================================================

USE maejo_datahub;

-- ถ้าเคยรัน files_download_log.sql เวอร์ชันเก่าที่สร้าง unique index ชื่อไฟล์ไว้ ให้ลบทิ้ง
-- (ไฟล์เก่าที่ถูกแทนที่ใช้ชื่อซ้ำกับไฟล์ใหม่ได้) — ถ้าไม่เคยสร้าง คำสั่งนี้จะ error ว่าไม่มี index ให้ข้ามไปได้
ALTER TABLE dataset_file DROP INDEX uq_dataset_file_name;

-- (ไม่บังคับ) ลบคอลัมน์ที่เลิกใช้
-- ALTER TABLE report DROP COLUMN snapshot_before, DROP COLUMN fix_summary;
