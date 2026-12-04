package th.ac.mju.datahub.service;

import th.ac.mju.datahub.dto.request.AdminEditDatasetRequest;
import th.ac.mju.datahub.dto.response.*;
import th.ac.mju.datahub.entity.*;
import th.ac.mju.datahub.exception.ResourceNotFoundException;
import th.ac.mju.datahub.exception.ValidationException;
import th.ac.mju.datahub.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import th.ac.mju.datahub.util.Paging;

import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class AdminService {

    private final SystemLogRepository systemLogRepository;
    private final ReportRepository reportRepository;
    private final DatasetRepository datasetRepository;
    private final DatasetFileRepository datasetFileRepository;
    private final UserRepository userRepository;
    private final DataOwnerRepository dataOwnerRepository;
    private final AccessRequestRepository accessRequestRepository;
    private final SystemLogService systemLogService;
    private final ReportService reportService;
    private final DatasetService datasetService;

    /** date (yyyy-MM-dd) = ดูเฉพาะวันนั้น; ถ้าไม่ส่ง date จะใช้ range เดิม (day/week/month/all) — กรองและแบ่งหน้าในฐานข้อมูล */
    public PageResponse<SystemLogResponse> listLogs(String range, String date, String keyword,
                                                    Integer page, Integer size) {
        LocalDateTime from = null;
        LocalDateTime to = null;

        if (date != null && !date.isBlank()) {
            java.time.LocalDate day;
            try {
                day = java.time.LocalDate.parse(date.trim());
            } catch (java.time.format.DateTimeParseException e) {
                throw new ValidationException("รูปแบบวันที่ไม่ถูกต้อง (ต้องเป็น yyyy-MM-dd)");
            }
            from = day.atStartOfDay();
            to = from.plusDays(1);
        } else if ("day".equalsIgnoreCase(range)) {
            from = LocalDateTime.now().minusDays(1);
        } else if ("week".equalsIgnoreCase(range)) {
            from = LocalDateTime.now().minusWeeks(1);
        } else if ("month".equalsIgnoreCase(range)) {
            from = LocalDateTime.now().minusMonths(1);
        }

        Sort newestFirst = Sort.by(Sort.Direction.DESC, "createdAt").and(Sort.by(Sort.Direction.DESC, "systemLogId"));
        var result = systemLogRepository.searchPage(from, to, Paging.likeKeyword(keyword),
                Paging.of(page, size, newestFirst));
        return PageResponse.from(result, this::toLogResponse);
    }

    /** view: "open" = ยังไม่ปิดเคส (ค่าเริ่มต้น), "fixed" = ปิดเคสแล้ว (RESOLVED), "all" = ทั้งหมด */
    public PageResponse<ReportResponse> listAllReports(String view, Integer page, Integer size) {
        ReportStatus status = "fixed".equalsIgnoreCase(view) ? ReportStatus.RESOLVED : null;
        ReportStatus excluded = ("fixed".equalsIgnoreCase(view) || "all".equalsIgnoreCase(view))
                ? null : ReportStatus.RESOLVED;
        var result = reportRepository.searchPage(null, null, status, excluded,
                Paging.of(page, size, ReportService.NEWEST_FIRST));
        return PageResponse.from(result, reportService::toResponse);
    }

    /** จำนวนรายงานแยกตามมุมมอง (สำหรับตัวกรองหน้าแอดมิน) */
    public Map<String, Long> countReports() {
        long all = reportRepository.countByFileIdIsNotNull();
        long fixed = reportRepository.countByFileIdIsNotNullAndStatus(ReportStatus.RESOLVED);
        Map<String, Long> counts = new LinkedHashMap<>();
        counts.put("unfixed", all - fixed);
        counts.put("fixed", fixed);
        counts.put("all", all);
        return counts;
    }

    /** แอดมินยืนยันว่าไฟล์ที่ถูกรายงานมีปัญหาจริง -> ซ่อนไฟล์ (ค้นหา/ขอสิทธิ์ใหม่ไม่ได้ ผู้ที่เคยได้รับอนุมัติยังโหลดซ้ำได้) */
    public ReportResponse confirmReport(String reportId, String adminUsername) {
        Report report = getFileReport(reportId);

        if (report.getStatus() != ReportStatus.PENDING) {
            throw new ValidationException("ยืนยันได้เฉพาะรายงานที่อยู่ในสถานะรอตรวจสอบ");
        }

        report.setStatus(ReportStatus.CONFIRMED);
        report.setAdminFeedback(null);
        Report saved = reportRepository.save(report);

        hideFile(report.getFileId());

        systemLogService.log(adminUsername, "Admin Confirm Report",
                "แอดมินยืนยันว่าไฟล์มีปัญหาจริง ระงับการใช้งานไฟล์ตามรายงาน " + reportId);

        return reportService.toResponse(saved);
    }

    /** แอดมินตรวจแล้วไม่พบปัญหา -> ปิดเคสโดยไม่ซ่อนไฟล์ (ต้องระบุเหตุผล) */
    public ReportResponse dismissReport(String reportId, String reason, String adminUsername) {
        Report report = getFileReport(reportId);

        if (report.getStatus() != ReportStatus.PENDING) {
            throw new ValidationException("ยกเลิกได้เฉพาะรายงานที่อยู่ในสถานะรอตรวจสอบ");
        }

        report.setStatus(ReportStatus.RESOLVED);
        report.setAdminFeedback(reason);
        Report saved = reportRepository.save(report);

        systemLogService.log(adminUsername, "Admin Dismiss Report",
                "แอดมินตรวจสอบแล้วไม่พบปัญหา ปิดรายงาน " + reportId + " เหตุผล: " + reason);

        return reportService.toResponse(saved);
    }

    public ReportResponse approveReport(String reportId, String adminUsername) {
        Report report = reportRepository.findById(reportId)
                .orElseThrow(() -> new ResourceNotFoundException("ไม่พบรายงานที่ระบุ"));

        if (report.getStatus() != ReportStatus.OWNER_FIXED) {
            throw new ValidationException("รายงานนี้ยังไม่ได้อยู่ในสถานะรอตรวจสอบ");
        }

        report.setStatus(ReportStatus.RESOLVED);
        report.setAdminFeedback(null);
        Report saved = reportRepository.save(report);

        unhideFileIfNoOpenProblem(report.getFileId());

        systemLogService.log(adminUsername, "Admin Approve Report",
                "แอดมินตรวจสอบผ่าน ปิดเคสรายงาน " + reportId);

        return reportService.toResponse(saved);
    }

    public ReportResponse rejectReport(String reportId, String feedback, String adminUsername) {
        Report report = reportRepository.findById(reportId)
                .orElseThrow(() -> new ResourceNotFoundException("ไม่พบรายงานที่ระบุ"));

        if (report.getStatus() != ReportStatus.OWNER_FIXED) {
            throw new ValidationException("รายงานนี้ยังไม่ได้อยู่ในสถานะรอตรวจสอบ");
        }

        report.setStatus(ReportStatus.REJECTED);
        report.setAdminFeedback(feedback);
        Report saved = reportRepository.save(report);

        // แก้ไขไม่ผ่าน = ปัญหายังอยู่จริง -> ไฟล์ต้องถูกซ่อนต่อ
        hideFile(report.getFileId());

        systemLogService.log(adminUsername, "Admin Reject Report",
                "แอดมินตรวจสอบไม่ผ่านรายงาน " + reportId + " เหตุผล: " + feedback);

        return reportService.toResponse(saved);
    }

    public PageResponse<DatasetResponse> listAllDatasets(String keyword, String category, String visibility,
                                                         Integer page, Integer size) {
        return datasetService.pageDatasets(null, false, keyword, category, visibility, page, size);
    }

    public DatasetResponse moderateDataset(String datasetId, AdminEditDatasetRequest req, String adminUsername) {
        Dataset dataset = datasetRepository.findById(datasetId)
                .orElseThrow(() -> new ResourceNotFoundException("ไม่พบชุดข้อมูลที่ระบุ"));

        if (req.getVisibility() != null) dataset.setVisibility(req.getVisibility());
        if (req.getStatus() != null) dataset.setStatus(req.getStatus());
        dataset.setAdminNote(req.getReason());
        dataset.setLastEdit(LocalDateTime.now());
        Dataset saved = datasetRepository.save(dataset);

        systemLogService.log(adminUsername, "Admin Edit Dataset",
                "แอดมินแก้ไขสิทธิ์/สถานะชุดข้อมูล " + saved.getTitle() + " เหตุผล: " + req.getReason());

        return datasetService.toResponse(saved);
    }

    public AdminStatsResponse getStats() {
        long totalUsers = userRepository.count();
        long totalDataOwners = dataOwnerRepository.count();
        long totalDatasets = datasetRepository.count();
        long totalDownloads = datasetService.totalCountedDownloads();
        long pendingRequests = accessRequestRepository.findAll().stream()
                .filter(r -> r.getStatus() == RequestStatus.PENDING).count();
        long pendingReports = reportRepository.findAll().stream()
                .filter(r -> r.getFileId() != null && r.getStatus() != ReportStatus.RESOLVED).count();

        return new AdminStatsResponse(totalUsers, totalDataOwners, totalDatasets,
                totalDownloads, pendingRequests, pendingReports);
    }

    // --- helpers (รายงานระดับไฟล์) ---

    private Report getFileReport(String reportId) {
        Report report = reportRepository.findById(reportId)
                .orElseThrow(() -> new ResourceNotFoundException("ไม่พบรายงานที่ระบุ"));
        if (report.getFileId() == null) {
            throw new ValidationException("รายงานนี้เป็นรายงานแบบเก่า (ผูกกับชุดข้อมูล) ไม่สามารถดำเนินการได้");
        }
        return report;
    }

    private void hideFile(String fileId) {
        datasetFileRepository.findById(fileId).ifPresent(f -> {
            if (!Boolean.TRUE.equals(f.getHidden())) {
                f.setHidden(true);
                f.setHiddenAt(LocalDateTime.now());   // เวลาที่เริ่มระงับ ใช้แสดงผลเท่านั้น: ผู้ใช้ทั่วไปทุกคนเข้าถึงไฟล์ไม่ได้ แม้เคยได้รับอนุมัติ (ดู DatasetService.checkFileAccess)
                datasetFileRepository.save(f);
            }
        });
    }

    /** เลิกซ่อนไฟล์เมื่อไม่เหลือรายงานที่ยืนยันแล้วว่ามีปัญหา (CONFIRMED / REJECTED) ค้างอยู่ */
    private void unhideFileIfNoOpenProblem(String fileId) {
        boolean stillProblem = reportRepository.findByFileId(fileId).stream()
                .anyMatch(r -> r.getStatus() == ReportStatus.CONFIRMED || r.getStatus() == ReportStatus.REJECTED);
        if (stillProblem) return;

        datasetFileRepository.findById(fileId).ifPresent(f -> {
            if (Boolean.TRUE.equals(f.getHidden())) {
                f.setHidden(false);
                f.setHiddenAt(null);
                datasetFileRepository.save(f);
            }
        });
    }

    private SystemLogResponse toLogResponse(SystemLog log) {
        String actorName = userRepository.findById(log.getUserId())
                .map(u -> u.getFirstName() + " " + u.getLastName())
                .orElse(log.getUserId());
        return new SystemLogResponse(
                log.getSystemLogId(), log.getUserId(), actorName,
                log.getAction(), log.getDescription(), log.getCreatedAt()
        );
    }
}