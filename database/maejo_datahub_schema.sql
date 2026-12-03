-- ============================================================================
-- Maejo DataHub: โครงสร้างฐานข้อมูล (ไม่มีข้อมูล)
--
-- มีครบ: ตาราง 10 ตาราง, FOREIGN KEY 13 ตัว, trigger 2 ตัว
-- (เท่ากับที่ Hibernate สร้าง + สคริปต์ทั้งหมดใน backend/src/main/resources/db/)
--
-- วิธีใช้: import ไฟล์นี้ก่อนรัน backend ครั้งแรก
--   mysql -u root -p < database/maejo_datahub_schema.sql
-- หรือเปิดใน MySQL Workbench แล้วกด Execute
--
-- บัญชีแอดมินเริ่มต้นถูกสร้างอัตโนมัติตอน backend สตาร์ทครั้งแรก
--   username: admin / password: Admin123!
-- ทดสอบกับ MySQL 5.7 แล้ว
-- ============================================================================

CREATE DATABASE IF NOT EXISTS `maejo_datahub` DEFAULT CHARACTER SET utf8 COLLATE utf8_general_ci;
USE `maejo_datahub`;

--
-- ------------------------------------------------------

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `access_request`
--

DROP TABLE IF EXISTS `access_request`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `access_request` (
  `access_request_id` varchar(50) NOT NULL,
  `attachment_file_name` varchar(255) DEFAULT NULL,
  `attachment_file_path` varchar(500) DEFAULT NULL,
  `dataset_id` varchar(50) NOT NULL,
  `previous_request_id` varchar(50) DEFAULT NULL,
  `reason` varchar(500) DEFAULT NULL,
  `reject_reason` text,
  `request_date` datetime(6) NOT NULL,
  `requester_id` varchar(50) NOT NULL,
  `response_date` datetime(6) DEFAULT NULL,
  `status` enum('APPROVED','PENDING','REJECTED') NOT NULL,
  PRIMARY KEY (`access_request_id`),
  KEY `fk_access_request_dataset` (`dataset_id`),
  KEY `fk_access_request_requester` (`requester_id`),
  KEY `fk_access_request_previous` (`previous_request_id`),
  CONSTRAINT `fk_access_request_dataset` FOREIGN KEY (`dataset_id`) REFERENCES `dataset` (`dataset_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_access_request_previous` FOREIGN KEY (`previous_request_id`) REFERENCES `access_request` (`access_request_id`) ON DELETE SET NULL,
  CONSTRAINT `fk_access_request_requester` FOREIGN KEY (`requester_id`) REFERENCES `user` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8 */ ;
/*!50003 SET character_set_results = utf8 */ ;
/*!50003 SET collation_connection  = utf8_general_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'STRICT_TRANS_TABLES,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50003 TRIGGER trg_access_request_after_insert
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
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8 */ ;
/*!50003 SET character_set_results = utf8 */ ;
/*!50003 SET collation_connection  = utf8_general_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'STRICT_TRANS_TABLES,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50003 TRIGGER trg_access_request_after_delete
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
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;

--
-- Table structure for table `admin`
--

DROP TABLE IF EXISTS `admin`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `admin` (
  `username` varchar(50) NOT NULL,
  `password` varchar(255) NOT NULL,
  PRIMARY KEY (`username`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `data_owner`
--

DROP TABLE IF EXISTS `data_owner`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `data_owner` (
  `user_id` varchar(50) NOT NULL,
  `rejected_requests` int(11) NOT NULL,
  `total_approve` int(11) NOT NULL,
  `total_downloads` int(11) NOT NULL,
  `total_requests` int(11) NOT NULL,
  PRIMARY KEY (`user_id`),
  CONSTRAINT `fk_data_owner_user` FOREIGN KEY (`user_id`) REFERENCES `user` (`user_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `dataset`
--

DROP TABLE IF EXISTS `dataset`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `dataset` (
  `dataset_id` varchar(50) NOT NULL,
  `admin_note` text,
  `category` varchar(100) DEFAULT NULL,
  `collection_method` text,
  `description` text,
  `download_count` int(11) NOT NULL,
  `last_edit` datetime(6) DEFAULT NULL,
  `owner_id` varchar(50) NOT NULL,
  `status` enum('ACTIVE','BLOCKED','HIDDEN') NOT NULL,
  `title` varchar(255) NOT NULL,
  `upload_date` datetime(6) NOT NULL,
  `view_count` int(11) NOT NULL,
  `visibility` enum('PRIVATE','PUBLIC') NOT NULL,
  PRIMARY KEY (`dataset_id`),
  KEY `fk_dataset_owner` (`owner_id`),
  CONSTRAINT `fk_dataset_owner` FOREIGN KEY (`owner_id`) REFERENCES `user` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `dataset_file`
--

DROP TABLE IF EXISTS `dataset_file`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `dataset_file` (
  `file_id` varchar(50) NOT NULL,
  `added_in_version` int(11) NOT NULL DEFAULT '1',
  `archived` tinyint(1) NOT NULL DEFAULT '0',
  `archived_at` datetime(6) DEFAULT NULL,
  `dataset_id` varchar(50) NOT NULL,
  `file_name` varchar(255) NOT NULL,
  `file_path` varchar(500) NOT NULL,
  `file_size` varchar(50) DEFAULT NULL,
  `file_type` varchar(150) DEFAULT NULL,
  `hidden` tinyint(1) NOT NULL DEFAULT '0',
  `hidden_at` datetime(6) DEFAULT NULL,
  `removed_in_version` int(11) DEFAULT NULL,
  `replaced_by_file_id` varchar(50) DEFAULT NULL,
  `sha256` varchar(64) DEFAULT NULL,
  `uploaded_at` datetime(6) NOT NULL,
  PRIMARY KEY (`file_id`),
  KEY `fk_dataset_file_dataset` (`dataset_id`),
  CONSTRAINT `fk_dataset_file_dataset` FOREIGN KEY (`dataset_id`) REFERENCES `dataset` (`dataset_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `dataset_version`
--

DROP TABLE IF EXISTS `dataset_version`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `dataset_version` (
  `version_id` varchar(50) NOT NULL,
  `change_type` enum('ADD','DELETE','INITIAL','REPLACE') NOT NULL,
  `created_at` datetime(6) NOT NULL,
  `created_by` varchar(50) DEFAULT NULL,
  `dataset_id` varchar(50) NOT NULL,
  `note` varchar(500) DEFAULT NULL,
  `version_number` int(11) NOT NULL,
  PRIMARY KEY (`version_id`),
  UNIQUE KEY `uq_dataset_version_no` (`dataset_id`,`version_number`),
  CONSTRAINT `fk_dataset_version_dataset` FOREIGN KEY (`dataset_id`) REFERENCES `dataset` (`dataset_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `download_log`
--

DROP TABLE IF EXISTS `download_log`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `download_log` (
  `download_log_id` varchar(50) NOT NULL,
  `dataset_id` varchar(50) NOT NULL,
  `downloaded_at` datetime(6) NOT NULL,
  `file_id` varchar(50) NOT NULL,
  `source` varchar(10) NOT NULL,
  `user_id` varchar(50) NOT NULL,
  PRIMARY KEY (`download_log_id`),
  KEY `fk_download_log_file` (`file_id`),
  KEY `fk_download_log_dataset` (`dataset_id`),
  KEY `fk_download_log_user` (`user_id`),
  CONSTRAINT `fk_download_log_dataset` FOREIGN KEY (`dataset_id`) REFERENCES `dataset` (`dataset_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_download_log_file` FOREIGN KEY (`file_id`) REFERENCES `dataset_file` (`file_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_download_log_user` FOREIGN KEY (`user_id`) REFERENCES `user` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `report`
--

DROP TABLE IF EXISTS `report`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `report` (
  `report_id` varchar(50) NOT NULL,
  `admin_feedback` text,
  `dataset_id` varchar(50) NOT NULL,
  `file_id` varchar(50) DEFAULT NULL,
  `reason` text NOT NULL,
  `replaced_file_id` varchar(50) DEFAULT NULL,
  `report_date` datetime(6) NOT NULL,
  `reporter_id` varchar(50) NOT NULL,
  `status` enum('CONFIRMED','OWNER_FIXED','PENDING','REJECTED','RESOLVED') NOT NULL,
  PRIMARY KEY (`report_id`),
  KEY `fk_report_dataset` (`dataset_id`),
  KEY `fk_report_reporter` (`reporter_id`),
  KEY `fk_report_file` (`file_id`),
  CONSTRAINT `fk_report_dataset` FOREIGN KEY (`dataset_id`) REFERENCES `dataset` (`dataset_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_report_file` FOREIGN KEY (`file_id`) REFERENCES `dataset_file` (`file_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_report_reporter` FOREIGN KEY (`reporter_id`) REFERENCES `user` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `system_log`
--

DROP TABLE IF EXISTS `system_log`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `system_log` (
  `system_log_id` varchar(50) NOT NULL,
  `action` varchar(100) NOT NULL,
  `created_at` datetime(6) NOT NULL,
  `description` text,
  `user_id` varchar(50) NOT NULL,
  PRIMARY KEY (`system_log_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `user`
--

DROP TABLE IF EXISTS `user`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `user` (
  `user_id` varchar(50) NOT NULL,
  `contact_info` text,
  `created_at` datetime(6) NOT NULL,
  `departments` varchar(100) DEFAULT NULL,
  `email` varchar(100) NOT NULL,
  `faculty` varchar(100) DEFAULT NULL,
  `first_name` varchar(100) NOT NULL,
  `last_name` varchar(100) NOT NULL,
  `password` varchar(255) NOT NULL,
  `phone` varchar(20) DEFAULT NULL,
  `position` varchar(100) DEFAULT NULL,
  `role` enum('ADMIN','DATA_OWNER','USER') NOT NULL,
  `username` varchar(100) NOT NULL,
  PRIMARY KEY (`user_id`),
  UNIQUE KEY `UKob8kqyqqgmefl0aco34akdtpe` (`email`),
  UNIQUE KEY `UKsb8bbouer5wak8vyiiy4pf2bx` (`username`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping routines for database 'maejo_datahub'
--
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed
