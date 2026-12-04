package th.ac.mju.datahub.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Entity
@Table(name = "dataset")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class Dataset {

    @Id
    @Column(name = "dataset_id", length = 50)
    private String datasetId;

    @Column(name = "title", length = 255, nullable = false)
    private String title;

    @Column(name = "description", columnDefinition = "TEXT")
    private String description;

    @Column(name = "collection_method", columnDefinition = "TEXT")
    private String collectionMethod;

    @Column(name = "category", length = 100)
    private String category;

    @Enumerated(EnumType.STRING)
    @Column(name = "visibility", length = 20, nullable = false)
    private Visibility visibility;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", length = 20, nullable = false)
    private DatasetStatus status;

    @Column(name = "upload_date", nullable = false)
    private LocalDateTime uploadDate;

    @Column(name = "last_edit")
    private LocalDateTime lastEdit;

    @Column(name = "view_count", nullable = false)
    private Integer viewCount = 0;

    @Column(name = "download_count", nullable = false)
    private Integer downloadCount = 0;

    @Column(name = "admin_note", columnDefinition = "TEXT")
    private String adminNote;

    // FK -> User.userId (เจ้าของชุดข้อมูล)
    @Column(name = "owner_id", length = 50, nullable = false)
    private String ownerId;

    @PrePersist
    protected void onCreate() {
        this.uploadDate = LocalDateTime.now();
        if (this.datasetId == null) {
            this.datasetId = "DS" + java.util.UUID.randomUUID().toString().replace("-", "");
        }
        if (this.status == null) {
            this.status = DatasetStatus.ACTIVE;
        }
    }
}