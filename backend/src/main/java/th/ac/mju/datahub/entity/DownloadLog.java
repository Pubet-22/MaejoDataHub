package th.ac.mju.datahub.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.UUID;

/**
 * บันทึกว่าใครดาวน์โหลดไฟล์ไหนไปแล้ว (ระดับไฟล์)
 * - ใช้เช็คเงื่อนไข "เจ้าของลบไฟล์ไม่ได้ถ้ามีคนโหลดไปแล้ว"
 * - source = "ALL"  : มาจากปุ่ม "ดาวน์โหลดทั้งหมด" (นับเป็น 1 download ของชุดข้อมูล)
 * - source = "FILE" : โหลดทีละไฟล์ (บันทึกไว้ แต่ไม่นับเป็น download)
 */
@Entity
@Table(name = "download_log")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class DownloadLog {

    @Id
    @Column(name = "download_log_id", length = 50)
    private String downloadLogId;

    // FK -> DatasetFile.fileId
    @Column(name = "file_id", length = 50, nullable = false)
    private String fileId;

    // FK -> Dataset.datasetId
    @Column(name = "dataset_id", length = 50, nullable = false)
    private String datasetId;

    // FK -> User.userId (ผู้ดาวน์โหลด)
    @Column(name = "user_id", length = 50, nullable = false)
    private String userId;

    @Column(name = "source", length = 10, nullable = false)
    private String source;

    @Column(name = "downloaded_at", nullable = false)
    private LocalDateTime downloadedAt;

    @PrePersist
    protected void onCreate() {
        this.downloadedAt = LocalDateTime.now();
        if (this.downloadLogId == null) {
            // ใช้ UUID แทน currentTimeMillis เพราะโหลดทั้งหมดสร้างหลายแถวใน millisecond เดียวกัน
            this.downloadLogId = "DL" + UUID.randomUUID().toString().replace("-", "");
        }
    }
}
