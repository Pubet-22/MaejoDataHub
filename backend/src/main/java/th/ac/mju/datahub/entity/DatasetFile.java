package th.ac.mju.datahub.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Entity
@Table(name = "dataset_file")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class DatasetFile {

    @Id
    @Column(name = "file_id", length = 50)
    private String fileId;

    @Column(name = "file_name", length = 255, nullable = false)
    private String fileName;

    @Column(name = "file_path", length = 500, nullable = false)
    private String filePath;

    @Column(name = "file_size", length = 50)
    private String fileSize;

    @Column(name = "file_type", length = 150)
    private String fileType;

    @Column(name = "uploaded_at", nullable = false)
    private LocalDateTime uploadedAt;

    // FK -> Dataset.datasetId
    @Column(name = "dataset_id", length = 50, nullable = false)
    private String datasetId;

    // ไฟล์ถูกซ่อนเพราะแอดมินยืนยันแล้วว่ามีปัญหาจริง (ค้นหา/ขอสิทธิ์ใหม่ไม่ได้)
    // คนที่ได้รับอนุมัติ "ก่อน" hiddenAt ยังโหลดซ้ำได้ตามปกติ
    @Column(name = "hidden", nullable = false, columnDefinition = "TINYINT(1) NOT NULL DEFAULT 0")
    private Boolean hidden = false;

    @Column(name = "hidden_at")
    private LocalDateTime hiddenAt;

    // SHA-256 ของเนื้อไฟล์ (ใช้พิสูจน์ว่าไฟล์ที่ "แทนที่" ต่างจากไฟล์เดิมจริง) — ไฟล์เก่าอาจเป็น null คำนวณตอนจำเป็น
    @Column(name = "sha256", length = 64)
    private String sha256;

    // ไฟล์ที่ถูกแทนที่แล้ว: เก็บไว้เป็นประวัติให้แอดมินตรวจ ผู้ใช้/เจ้าของเข้าไม่ถึง และไม่แสดงในรายการ
    @Column(name = "archived", nullable = false, columnDefinition = "TINYINT(1) NOT NULL DEFAULT 0")
    private Boolean archived = false;

    @Column(name = "archived_at")
    private LocalDateTime archivedAt;

    // ชี้ไปที่ไฟล์ใหม่ที่มาแทนไฟล์นี้
    @Column(name = "replaced_by_file_id", length = 50)
    private String replacedByFileId;

    // Version ของชุดข้อมูลที่ไฟล์นี้ถูกเพิ่มเข้ามา (File Versioning)
    @Column(name = "added_in_version", nullable = false, columnDefinition = "INT NOT NULL DEFAULT 1")
    private Integer addedInVersion = 1;

    // Version ที่ไฟล์นี้ถูกนำออก (แทนที่/ลบ) — null = ยังอยู่ใน Version ล่าสุด
    // ไฟล์ที่ถูกนำออกยังเก็บไว้จริง (archived) ให้เจ้าของและแอดมินเปิด/ดาวน์โหลดย้อนหลังได้
    @Column(name = "removed_in_version")
    private Integer removedInVersion;

    @PrePersist
    protected void onCreate() {
        this.uploadedAt = LocalDateTime.now();
        if (this.fileId == null) {
            this.fileId = "F" + java.util.UUID.randomUUID().toString().replace("-", "");
        }
    }
}