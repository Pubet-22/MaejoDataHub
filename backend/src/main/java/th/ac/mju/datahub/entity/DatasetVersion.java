package th.ac.mju.datahub.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.UUID;

/**
 * ประวัติ Version ของชุดข้อมูล (แบบ Kaggle: เลข Version อยู่ระดับชุดข้อมูล)
 * - เลขสูงสุดของชุดข้อมูล = Version ที่ใช้งานอยู่ (Active) ที่ผู้ใช้ทั่วไปเห็น
 * - ไฟล์ที่เปลี่ยนในแต่ละ Version ดูจาก DatasetFile.addedInVersion / removedInVersion
 */
@Entity
@Table(name = "dataset_version",
        uniqueConstraints = @UniqueConstraint(name = "uq_dataset_version_no",
                columnNames = {"dataset_id", "version_number"}))
@Data
@NoArgsConstructor
@AllArgsConstructor
public class DatasetVersion {

    @Id
    @Column(name = "version_id", length = 50)
    private String versionId;

    // FK -> Dataset.datasetId
    @Column(name = "dataset_id", length = 50, nullable = false)
    private String datasetId;

    @Column(name = "version_number", nullable = false)
    private Integer versionNumber;

    @Enumerated(EnumType.STRING)
    @Column(name = "change_type", length = 20, nullable = false)
    private VersionChangeType changeType;

    // FK -> User.userId (ผู้ทำให้เกิด Version นี้)
    @Column(name = "created_by", length = 50)
    private String createdBy;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    @Column(name = "note", length = 500)
    private String note;

    @PrePersist
    protected void onCreate() {
        if (this.createdAt == null) {
            this.createdAt = LocalDateTime.now();
        }
        if (this.versionId == null) {
            this.versionId = "DV" + UUID.randomUUID().toString().replace("-", "");
        }
    }
}
