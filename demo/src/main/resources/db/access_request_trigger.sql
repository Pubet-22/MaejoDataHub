-- ============================================================================
-- data_owner.total_requests = จำนวน "ผู้ขอที่ไม่ซ้ำ" ต่อชุดข้อมูล รวมทุกชุดข้อมูลของเจ้าของข้อมูลคนนั้น
--   (1 user ขอ dataset เดียวกันกี่ครั้งก็นับ 1; ส่งคำขอใหม่หลังถูกปฏิเสธไม่ทำให้ยอดเพิ่ม)
--
-- โค้ด Java ไม่ได้ +1 ให้ total_requests อีกแล้ว — ต้องรันสคริปต์นี้เพื่อให้ trigger ทำงาน
-- รันครั้งเดียว (ถ้ามี trigger เดิมชื่อเดียวกันจะถูกลบแล้วสร้างใหม่)
--
-- ข้อจำกัด: MySQL ไม่ยิง trigger เมื่อแถวถูกลบโดย FK ON DELETE CASCADE
-- จึงมีการ recalc ให้เองใน SECTION 3 (รันซ้ำเมื่อไรก็ได้ถ้ายอดเพี้ยน เช่นหลังลบ dataset)
-- ============================================================================

USE maejo_datahub;

DROP TRIGGER IF EXISTS trg_access_request_after_insert;
DROP TRIGGER IF EXISTS trg_access_request_after_delete;

DELIMITER $$

CREATE TRIGGER trg_access_request_after_insert
AFTER INSERT ON access_request
FOR EACH ROW
BEGIN
  DECLARE v_owner VARCHAR(50);
  SELECT owner_id INTO v_owner FROM dataset WHERE dataset_id = NEW.dataset_id;

  UPDATE data_owner
  SET total_requests = (
    SELECT COUNT(*) FROM (
      SELECT DISTINCT a.dataset_id, a.requester_id
      FROM access_request a
      JOIN dataset d ON d.dataset_id = a.dataset_id
      WHERE d.owner_id = v_owner
    ) AS t
  )
  WHERE user_id = v_owner;
END$$

CREATE TRIGGER trg_access_request_after_delete
AFTER DELETE ON access_request
FOR EACH ROW
BEGIN
  DECLARE v_owner VARCHAR(50);
  SELECT owner_id INTO v_owner FROM dataset WHERE dataset_id = OLD.dataset_id;

  IF v_owner IS NOT NULL THEN
    UPDATE data_owner
    SET total_requests = (
      SELECT COUNT(*) FROM (
        SELECT DISTINCT a.dataset_id, a.requester_id
        FROM access_request a
        JOIN dataset d ON d.dataset_id = a.dataset_id
        WHERE d.owner_id = v_owner
      ) AS t
    )
    WHERE user_id = v_owner;
  END IF;
END$$

DELIMITER ;

-- SECTION 3: recalc ครั้งเดียวสำหรับข้อมูลที่มีอยู่แล้ว (และใช้ซ้ำได้เมื่อยอดเพี้ยน)
UPDATE data_owner o
SET o.total_requests = (
  SELECT COUNT(*) FROM (
    SELECT DISTINCT a.dataset_id, a.requester_id, d.owner_id
    FROM access_request a
    JOIN dataset d ON d.dataset_id = a.dataset_id
  ) AS t
  WHERE t.owner_id = o.user_id
);
