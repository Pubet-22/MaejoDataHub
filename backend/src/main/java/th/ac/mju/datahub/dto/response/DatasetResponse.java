package th.ac.mju.datahub.dto.response;

import th.ac.mju.datahub.entity.DatasetStatus;
import th.ac.mju.datahub.entity.Visibility;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class DatasetResponse {
    private String datasetId;
    private String title;
    private String description;
    private String collectionMethod;
    private String category;
    private Visibility visibility;
    private DatasetStatus status;
    private LocalDateTime uploadDate;
    private LocalDateTime lastEdit;
    private String ownerId;
    private String ownerName;
    private List<FileInfo> files;
    private Integer viewCount;
    private Integer downloadCount;
    private Long accessRequestCount;
    private Integer reportedFileCount;   // จำนวนไฟล์ที่มีรายงานค้างอยู่
    private Integer hiddenFileCount;     // จำนวนไฟล์ที่ถูกระงับ
    private String adminNote;
    private Integer currentVersion;      // Version ล่าสุดของชุดข้อมูล (Active)

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class FileInfo {
        private String fileId;
        private String fileName;
        private String fileSize;
        private String fileType;
        private LocalDateTime uploadedAt;
        private Integer version;           // ไฟล์นี้ถูกเพิ่มเข้ามาใน Version ไหนของชุดข้อมูล
        private Boolean hidden;
        private LocalDateTime hiddenAt;
        private Boolean reported;
        private Boolean replaceable;      // มีรายงานรอแก้ไข → เจ้าของแทนที่ไฟล์ได้ (false ถ้ารอแอดมินตรวจอยู่)
        private Integer downloadedCount;   // จำนวนครั้งที่ไฟล์นี้ถูกดาวน์โหลด (ถ้า > 0 เจ้าของลบไฟล์ไม่ได้)
    }
}