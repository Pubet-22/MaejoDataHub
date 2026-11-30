package th.ac.mju.datahub.repository;

import th.ac.mju.datahub.entity.Report;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ReportRepository extends JpaRepository<Report, String> {
    List<Report> findByDatasetId(String datasetId);
    List<Report> findByReporterId(String reporterId);
    List<Report> findByDatasetIdIn(List<String> datasetIds);
    List<Report> findByFileId(String fileId);
    boolean existsByReporterIdAndFileIdAndStatusNot(
            String reporterId, String fileId, th.ac.mju.datahub.entity.ReportStatus status);
}