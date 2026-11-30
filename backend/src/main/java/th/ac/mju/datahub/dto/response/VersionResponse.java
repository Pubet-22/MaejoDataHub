package th.ac.mju.datahub.dto.response;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.List;

/** 1 แถวของ "ประวัติการแก้ไข" — Version หนึ่งพร้อมรายชื่อไฟล์ที่ถูกเพิ่ม/นำออกใน Version นั้น */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class VersionResponse {
    private String versionId;
    private Integer versionNumber;
    private String changeType;          // INITIAL / ADD / REPLACE / DELETE
    private String createdBy;           // ชื่อผู้ทำรายการ
    private LocalDateTime createdAt;
    private String note;
    private Boolean active;             // true = Version ล่าสุดที่ผู้ใช้ทั่วไปเห็น
    private Integer addedCount;
    private Integer removedCount;
    private List<VersionFile> files;

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class VersionFile {
        private String fileId;
        private String fileName;        // ชื่อไฟล์ (เก็บชื่อเดิมไว้ในประวัติ)
        private String fileSize;
        private String fileType;
        private String action;          // ADDED / REMOVED
    }
}
