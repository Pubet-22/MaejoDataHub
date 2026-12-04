package th.ac.mju.datahub.service;

import th.ac.mju.datahub.dto.request.CreateReportRequest;
import th.ac.mju.datahub.dto.response.ReportResponse;
import th.ac.mju.datahub.entity.*;
import th.ac.mju.datahub.exception.ResourceNotFoundException;
import th.ac.mju.datahub.exception.ValidationException;
import th.ac.mju.datahub.repository.DatasetFileRepository;
import th.ac.mju.datahub.repository.DatasetRepository;
import th.ac.mju.datahub.repository.ReportRepository;
import th.ac.mju.datahub.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.Comparator;
import java.util.List;

@Service
@RequiredArgsConstructor
public class ReportService {

    private final ReportRepository reportRepository;
    private final DatasetRepository datasetRepository;
    private final DatasetFileRepository datasetFileRepository;
    private final UserRepository userRepository;
    private final SystemLogService systemLogService;
    private final DatasetService datasetService;

    /** รายงานระดับ "ไฟล์" — ผู้รายงานต้องเข้าถึงไฟล์นั้นได้จริง (Public หรือได้รับอนุมัติแล้ว) */
    public ReportResponse createReport(CreateReportRequest req, User currentUser) {
        DatasetFile file = datasetFileRepository.findById(req.getFileId())
                .orElseThrow(() -> new ResourceNotFoundException("ไม่พบไฟล์ที่ระบุ"));
        Dataset dataset = datasetRepository.findById(file.getDatasetId())
                .orElseThrow(() -> new ResourceNotFoundException("ไม่พบชุดข้อมูลที่ระบุ"));

        if (dataset.getOwnerId().equals(currentUser.getUserId())) {
            throw new ValidationException("ไม่สามารถรายงานไฟล์ของตนเองได้");
        }

        // กันรายงานซ้ำจากคนเดิมในไฟล์เดิมที่ยังไม่ปิดเคส
        // ต้องเช็กก่อน checkFileAccess: ไฟล์ที่มีรายงานค้างจะถูกล็อก และ checkFileAccess จะตอบข้อความกลางๆ แทน
        if (reportRepository.existsByReporterIdAndFileIdAndStatusNot(
                currentUser.getUserId(), file.getFileId(), ReportStatus.RESOLVED)) {
            throw new ValidationException("คุณได้รายงานไฟล์นี้ไปแล้ว และยังอยู่ระหว่างการตรวจสอบ");
        }

        // ผู้รายงานต้องมีสิทธิ์เห็นไฟล์นี้ (กันการรายงานมั่ว / รายงานไฟล์ Private ที่ยังไม่มีสิทธิ์)
        // ไฟล์ที่ผู้อื่นรายงานไว้แล้วและยังไม่ปิดเคสจะถูกล็อก จึงรายงานซ้ำไม่ได้ (ได้ข้อความว่ากำลังรอตรวจสอบ)
        datasetService.checkFileAccess(dataset, file, currentUser);

        Report report = new Report();
        report.setDatasetId(dataset.getDatasetId());
        report.setFileId(file.getFileId());
        report.setReporterId(currentUser.getUserId());
        report.setReason(req.getReason().trim());
        report.setStatus(ReportStatus.PENDING);
        Report saved = reportRepository.save(report);

        systemLogService.log(currentUser.getUserId(), "Report Data",
                "รายงานปัญหาไฟล์ " + file.getFileName() + " ของชุดข้อมูล " + dataset.getTitle());

        return toResponse(saved);
    }

    public List<ReportResponse> listMyReports(User currentUser, String statusFilter) {
        List<Report> all = reportRepository.findByReporterId(currentUser.getUserId()).stream()
                .filter(r -> r.getFileId() != null)   // รายงานเก่า (ผูกกับ dataset) ถูก freeze
                .toList();
        return filterSortLimit(all, statusFilter);
    }

    public List<ReportResponse> listReportsForOwner(User currentUser, String statusFilter) {
        if (currentUser.getRole() != Role.DATA_OWNER) {
                throw new ValidationException("เฉพาะเจ้าของข้อมูลเท่านั้นที่เข้าถึงส่วนนี้ได้");
        }
        List<String> myDatasetIds = datasetRepository.findByOwnerId(currentUser.getUserId())
                .stream().map(Dataset::getDatasetId).toList();

        if (myDatasetIds.isEmpty()) {
                return List.of();
        }
        List<Report> all = reportRepository.findByDatasetIdIn(myDatasetIds).stream()
                .filter(r -> r.getFileId() != null)   // รายงานเก่า (ผูกกับ dataset) ถูก freeze
                .toList();
        return filterSortLimit(all, statusFilter);
        }

    private List<ReportResponse> filterSortLimit(List<Report> all, String statusFilter) {
        List<Report> filtered = (statusFilter == null || statusFilter.isBlank())
                ? all
                : all.stream().filter(r -> r.getStatus().name().equalsIgnoreCase(statusFilter)).toList();

        List<Report> sorted = filtered.stream()
                .sorted(Comparator.comparing(Report::getReportDate).reversed())
                .toList();

        // แสดงทั้งหมด (ไม่จำกัด 5 รายการอีกแล้ว)
        return sorted.stream().map(this::toResponse).toList();
    }

    ReportResponse toResponse(Report r) {
        String datasetTitle = datasetRepository.findById(r.getDatasetId())
                .map(Dataset::getTitle).orElse("(ไม่พบชุดข้อมูล)");
        String reporterName = userRepository.findById(r.getReporterId())
                .map(u -> u.getFirstName() + " " + u.getLastName()).orElse("(ไม่พบผู้ใช้)");
        DatasetFile file = r.getFileId() == null ? null
                : datasetFileRepository.findById(r.getFileId()).orElse(null);
        DatasetFile replaced = r.getReplacedFileId() == null ? null
                : datasetFileRepository.findById(r.getReplacedFileId()).orElse(null);
        String fileName = r.getFileId() == null ? null : (file == null ? "(ไม่พบไฟล์)" : file.getFileName());

        return new ReportResponse(
                r.getReportId(), r.getDatasetId(), datasetTitle,
                r.getReporterId(), reporterName, r.getReason(), r.getStatus(),
                r.getAdminFeedback(), r.getReportDate(),
                r.getFileId(), fileName,
                file == null ? null : file.getFileSize(), shortSha(file),
                file == null ? null : file.getUploadedAt(),
                r.getReplacedFileId(),
                replaced == null ? null : replaced.getFileName(),
                replaced == null ? null : replaced.getFileSize(), shortSha(replaced),
                replaced == null ? null : replaced.getUploadedAt()
        );
    }

    private String shortSha(DatasetFile f) {
        return f == null || f.getSha256() == null ? null : f.getSha256().substring(0, 12);
    }
}