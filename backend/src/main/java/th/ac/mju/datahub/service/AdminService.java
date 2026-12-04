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
import java.util.Comparator;

import java.time.LocalDateTime;
import java.util.List;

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

    /** date (yyyy-MM-dd) = ดูเฉพาะวันนั้น; ถ้าไม่ส่ง date จะใช้ range เดิม (day/week/month/all) */
    public List<SystemLogResponse> listLogs(String range, String date, String keyword) {
        List<SystemLog> all = systemLogRepository.findAll(Sort.by(Sort.Direction.DESC, "createdAt"));

        if (date != null && !date.isBlank()) {
            java.time.LocalDate day;
            try {
                day = java.time.LocalDate.parse(date.trim());
            } catch (java.time.format.DateTimeParseException e) {
                throw new ValidationException("รูปแบบวันที่ไม่ถูกต้อง (ต้องเป็น yyyy-MM-dd)");
            }
            LocalDateTime start = day.atStartOfDay();
            LocalDateTime end = start.plusDays(1);
            all = all.stream().filter(l -> !l.getCreatedAt().isBefore(start) && l.getCreatedAt().isBefore(end)).toList();
            range = "all";
        }

        LocalDateTime cutoff;
        if ("day".equalsIgnoreCase(range)) {
            cutoff = LocalDateTime.now().minusDays(1);
        } else if ("week".equalsIgnoreCase(range)) {
            cutoff = LocalDateTime.now().minusWeeks(1);
        } else if ("month".equalsIgnoreCase(range)) {
            cutoff = LocalDateTime.now().minusMonths(1);
        } else {
            cutoff = null;
        }

        List<SystemLog> filtered = (cutoff == null)
                ? all
                : all.stream().filter(l -> l.getCreatedAt().isAfter(cutoff)).toList();

        if (keyword != null && !keyword.isBlank()) {
            String kw = keyword.trim().toLowerCase();
            filtered = filtered.stream().filter(l ->
                    (l.getAction() != null && l.getAction().toLowerCase().contains(kw))
                            || (l.getDescription() != null && l.getDescription().toLowerCase().contains(kw))
                            || (l.getUserId() != null && l.getUserId().toLowerCase().contains(kw))
            ).toList();
        }

        return filtered.stream().map(this::toLogResponse).toList();
    }

    /** view: "open" = ยังไม่ปิดเคส (ค่าเริ่มต้น), "fixed" = ปิดเคสแล้ว (RESOLVED), "all" = ทั้งหมด */
    public List<ReportResponse> listAllReports(String view) {
        return reportRepository.findAll().stream()
                .filter(r -> r.getFileId() != null)   // รายงานเก่า (ผูกกับ dataset) ถูก freeze ไม่แสดง
                .filter(r -> "all".equalsIgnoreCase(view)
                        || ("fixed".equalsIgnoreCase(view) ? r.getStatus() == ReportStatus.RESOLVED
                                                           : r.getStatus() != ReportStatus.RESOLVED))
                .sorted(Comparator.comparing(Report::getReportDate).reversed())
                .map(reportService::toResponse)
                .toList();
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

    public List<DatasetResponse> listAllDatasets(String keyword, String category, String visibility) {
        List<Dataset> all = datasetRepository.findAll();

        List<Dataset> filtered = all.stream()
            .filter(d -> keyword == null || keyword.isBlank()
                    || d.getTitle().toLowerCase().contains(keyword.trim().toLowerCase()))
            .filter(d -> category == null || category.isBlank() || category.equalsIgnoreCase(d.getCategory()))
            .filter(d -> visibility == null || visibility.isBlank()
                    || visibility.equalsIgnoreCase(d.getVisibility().name()))
            .sorted(Comparator.comparing(Dataset::getUploadDate).reversed())
            .toList();

        boolean noFilterAtAll = (keyword == null || keyword.isBlank())
            && (category == null || category.isBlank())
            && (visibility == null || visibility.isBlank());

        if (noFilterAtAll) {
            filtered = filtered.stream().limit(5).toList();
        }

        return filtered.stream().map(datasetService::toResponse).toList();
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