package th.ac.mju.datahub.repository;

import th.ac.mju.datahub.entity.Report;
import th.ac.mju.datahub.entity.ReportStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ReportRepository extends JpaRepository<Report, String> {
    List<Report> findByDatasetId(String datasetId);
    List<Report> findByReporterId(String reporterId);
    List<Report> findByDatasetIdIn(List<String> datasetIds);
    List<Report> findByFileId(String fileId);
    boolean existsByReporterIdAndFileIdAndStatusNot(
            String reporterId, String fileId, th.ac.mju.datahub.entity.ReportStatus status);

    long countByFileIdIsNotNull();

    long countByFileIdIsNotNullAndStatus(ReportStatus status);

    /**
     * รายงานระดับไฟล์แบบแบ่งหน้า (รายงานเก่าที่ fileId เป็น null ถูก freeze ไม่แสดง)
     * reporterId = ของผู้รายงาน, ownerId = ชุดข้อมูลของเจ้าของคนนี้, status = เท่ากับ, excludedStatus = ไม่เท่ากับ; null = ไม่กรอง
     */
    @Query("SELECT r FROM Report r WHERE r.fileId IS NOT NULL "
            + "AND (:reporterId IS NULL OR r.reporterId = :reporterId) "
            + "AND (:ownerId IS NULL OR r.datasetId IN (SELECT d.datasetId FROM Dataset d WHERE d.ownerId = :ownerId)) "
            + "AND (:status IS NULL OR r.status = :status) "
            + "AND (:excludedStatus IS NULL OR r.status <> :excludedStatus)")
    Page<Report> searchPage(@Param("reporterId") String reporterId,
                            @Param("ownerId") String ownerId,
                            @Param("status") ReportStatus status,
                            @Param("excludedStatus") ReportStatus excludedStatus,
                            Pageable pageable);
}