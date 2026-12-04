package th.ac.mju.datahub.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Entity
@Table(name = "access_request")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class AccessRequest {

    @Id
    @Column(name = "access_request_id", length = 50)
    private String accessRequestId;

    @Column(name = "request_date", nullable = false)
    private LocalDateTime requestDate;

    @Column(name = "response_date")
    private LocalDateTime responseDate;

    @Column(name = "reject_reason", columnDefinition = "TEXT")
    private String rejectReason;

    @Column(name = "attachment_file_name", length = 255)
    private String attachmentFileName;

    @Column(name = "attachment_file_path", length = 500)
    private String attachmentFilePath;

    // เพิ่มจากเอกสาร: ใน Basic Flow ต้องมีสถานะ Pending/Approved/Rejected
    // แต่ตาราง Data Dictionary หน้า 124 ไม่ได้ระบุคอลัมน์นี้ไว้ชัดเจน — เพิ่มให้เพราะจำเป็นต่อ use case
    @Enumerated(EnumType.STRING)
    @Column(name = "status", length = 20, nullable = false)
    private RequestStatus status;

    @Column(name = "reason", length = 500)
    private String reason;

    // FK -> User.userId (ผู้ขอเข้าถึง)
    @Column(name = "requester_id", length = 50, nullable = false)
    private String requesterId;

    // FK -> Dataset.datasetId
    @Column(name = "dataset_id", length = 50, nullable = false)
    private String datasetId;

    // ถ้าคำขอนี้เกิดจากการ "ส่งคำขอใหม่" หลังถูกปฏิเสธ จะชี้ไปที่คำขอเดิม (แถวเดิมถูกล็อกถาวร ไม่แก้ไขอีก)
    @Column(name = "previous_request_id", length = 50)
    private String previousRequestId;

    @PrePersist
    protected void onCreate() {
        this.requestDate = LocalDateTime.now();
        if (this.accessRequestId == null) {
            this.accessRequestId = "AR" + java.util.UUID.randomUUID().toString().replace("-", "");
        }
        if (this.status == null) {
            this.status = RequestStatus.PENDING;
        }
    }
}