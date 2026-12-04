package th.ac.mju.datahub.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Entity
@Table(name = "report")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class Report {

    @Id
    @Column(name = "report_id", length = 50)
    private String reportId;

    @Column(name = "reason", columnDefinition = "TEXT", nullable = false)
    private String reason;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", length = 20, nullable = false)
    private ReportStatus status;

    @Column(name = "report_date", nullable = false)
    private LocalDateTime reportDate;

    // FK -> User.userId (ผู้แจ้งปัญหา)
    @Column(name = "reporter_id", length = 50, nullable = false)
    private String reporterId;

    // FK -> Dataset.datasetId
    @Column(name = "dataset_id", length = 50, nullable = false)
    private String datasetId;

    // FK -> DatasetFile.fileId — รายงานใหม่ผูกระดับ "ไฟล์"
    // fileId == null คือรายงานเก่าที่ผูกกับ dataset: freeze ไว้ ไม่นำมาปนกับ logic ใหม่
    @Column(name = "file_id", length = 50)
    private String fileId;

    @Column(name = "admin_feedback", columnDefinition = "TEXT")
    private String adminFeedback;

    // ถ้าเจ้าของ "แทนที่ไฟล์" เพื่อแก้ปัญหา จะชี้ไปที่ไฟล์เดิม (file_id ชี้ไฟล์ใหม่) ให้แอดมินเทียบก่อน-หลัง
    @Column(name = "replaced_file_id", length = 50)
    private String replacedFileId;

    @PrePersist
    protected void onCreate() {
        this.reportDate = LocalDateTime.now();
        if (this.reportId == null) {
            this.reportId = "R" + java.util.UUID.randomUUID().toString().replace("-", "");
        }
        if (this.status == null) {
            this.status = ReportStatus.PENDING;
        }
    }
}