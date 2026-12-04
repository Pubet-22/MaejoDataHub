package th.ac.mju.datahub.service;

import th.ac.mju.datahub.dto.request.CreateReportRequest;
import th.ac.mju.datahub.dto.response.PageResponse;
import th.ac.mju.datahub.dto.response.ReportResponse;
import th.ac.mju.datahub.entity.*;
import th.ac.mju.datahub.exception.ResourceNotFoundException;
import th.ac.mju.datahub.exception.ValidationException;
import th.ac.mju.datahub.repository.DatasetFileRepository;
import th.ac.mju.datahub.repository.DatasetRepository;
import th.ac.mju.datahub.repository.ReportRepository;
import th.ac.mju.datahub.repository.UserRepository;
import th.ac.mju.datahub.util.Paging;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;


@Service
@RequiredArgsConstructor
public class ReportService {

    private final ReportRepository reportRepository;
    private final DatasetRepository datasetRepository;
    private final DatasetFileRepository datasetFileRepository;
    private final UserRepository userRepository;
    private final SystemLogService systemLogService;
    private final DatasetService datasetService;

    /** ใหม่สุดก่อน (reportId เป็นตัวตัดสินเมื่อเวลาเท่ากัน ให้ลำดับหน้าคงที่) */
    public static final Sort NEWEST_FIRST =
            Sort.by(Sort.Direction.DESC, "reportDate").and(Sort.by(Sort.Direction.DESC, "reportId"));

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

    public PageResponse<ReportResponse> listMyReports(User currentUser, String statusFilter,
                                                      Integer page, Integer size) {
        return pageReports(currentUser.getUserId(), null, statusFilter, page, size);
    }

    public PageResponse<ReportResponse> listReportsForOwner(User currentUser, String statusFilter,
                                                            Integer page, Integer size) {
        if (currentUser.getRole() != Role.DATA_OWNER) {
            throw new ValidationException("เฉพาะเจ้าของข้อมูลเท่านั้นที่เข้าถึงส่วนนี้ได้");
        }
        return pageReports(null, currentUser.getUserId(), statusFilter, page, size);
    }

    /** กรอง เรียง (ใหม่สุดก่อน) และแบ่งหน้าในฐานข้อมูล — รายงานเก่าที่ผูกกับ dataset (fileId = null) ถูก freeze ไม่แสดง */
    private PageResponse<ReportResponse> pageReports(String reporterId, String ownerId, String statusFilter,
                                                     Integer page, Integer size) {
        ReportStatus status;
        try {
            status = Paging.parseEnum(ReportStatus.class, statusFilter);
        } catch (IllegalArgumentException e) {
            return PageResponse.empty(Paging.DEFAULT_SIZE);
        }
        var result = reportRepository.searchPage(reporterId, ownerId, status, null,
                Paging.of(page, size, NEWEST_FIRST));
        return PageResponse.from(result, this::toResponse);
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