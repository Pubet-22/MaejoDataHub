package th.ac.mju.datahub.dto.response;

import th.ac.mju.datahub.entity.ReportStatus;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ReportResponse {
    private String reportId;
    private String datasetId;
    private String datasetTitle;
    private String reporterId;
    private String reporterName;
    private String reason;
    private ReportStatus status;
    private String adminFeedback;
    private LocalDateTime reportDate;
    private String fileId;
    private String fileName;
    private String fileSize;
    private String fileSha;               // SHA-256 ย่อ (12 ตัวแรก) ของไฟล์ปัจจุบัน
    private LocalDateTime fileUploadedAt; // เวลาอัปโหลดไฟล์ปัจจุบัน
    private String replacedFileId;        // ไฟล์เดิมที่ถูกแทนที่ (ถ้ามี)
    private String replacedFileName;
    private String replacedFileSize;
    private String replacedFileSha;
    private LocalDateTime replacedFileUploadedAt;   // เวลาอัปโหลดไฟล์เดิม
}