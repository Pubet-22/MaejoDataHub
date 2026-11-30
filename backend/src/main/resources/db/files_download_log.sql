-- ============================================================================
-- DownloadLog + ชื่อไฟล์ห้ามซ้ำในชุดข้อมูลเดียวกัน
-- Hibernate (ddl-auto=update) สร้างตาราง download_log และคอลัมน์ access_request.previous_request_id ให้เอง
-- รันสคริปต์นี้หลังสตาร์ทแอปครั้งแรก เพื่อเพิ่ม FK และ unique index
-- ============================================================================

USE maejo_datahub;

-- หมายเหตุ: ไม่สร้าง UNIQUE (dataset_id, file_name) เพราะไฟล์เก่าที่ถูก "แทนที่" (archived) เก็บชื่อเดิมไว้
-- ความไม่ซ้ำของชื่อไฟล์ตรวจที่ระดับโปรแกรม (ไม่นับไฟล์ที่ archived)

ALTER TABLE download_log
  ADD CONSTRAINT fk_download_log_file    FOREIGN KEY (file_id)    REFERENCES dataset_file (file_id) ON DELETE CASCADE,
  ADD CONSTRAINT fk_download_log_dataset FOREIGN KEY (dataset_id) REFERENCES dataset (dataset_id)   ON DELETE CASCADE,
  ADD CONSTRAINT fk_download_log_user    FOREIGN KEY (user_id)    REFERENCES user (user_id);

ALTER TABLE access_request
  ADD CONSTRAINT fk_access_request_previous FOREIGN KEY (previous_request_id) REFERENCES access_request (access_request_id) ON DELETE SET NULL;
