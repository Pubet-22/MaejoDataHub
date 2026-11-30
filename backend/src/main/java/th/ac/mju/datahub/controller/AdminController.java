package th.ac.mju.datahub.controller;

import th.ac.mju.datahub.dto.request.AdminEditDatasetRequest;
import th.ac.mju.datahub.dto.response.*;
import th.ac.mju.datahub.entity.ReportStatus;
import th.ac.mju.datahub.service.AdminService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
public class AdminController {

    private final AdminService adminService;

    private String currentAdminUsername() {
        return SecurityContextHolder.getContext().getAuthentication().getName();
    }

    @GetMapping("/logs")
    public ApiResponse<List<SystemLogResponse>> logs(
            @RequestParam(required = false, defaultValue = "day") String range,
            @RequestParam(required = false) String date,
            @RequestParam(required = false) String keyword) {
        return ApiResponse.success("ดึงข้อมูล System Log สำเร็จ", adminService.listLogs(range, date, keyword));
    }

    @GetMapping("/reports")
    public ApiResponse<List<ReportResponse>> reports(@RequestParam(required = false, defaultValue = "open") String view) {
        return ApiResponse.success("ดึงรายงานทั้งหมดสำเร็จ", adminService.listAllReports(view));
    }

    @PutMapping("/reports/{id}/confirm")
    public ApiResponse<ReportResponse> confirmReport(@PathVariable String id) {
        var result = adminService.confirmReport(id, currentAdminUsername());
        return ApiResponse.success("ยืนยันปัญหาและระงับไฟล์สำเร็จ", result);
    }

    @PutMapping("/reports/{id}/dismiss")
    public ApiResponse<ReportResponse> dismissReport(@PathVariable String id, @Valid @RequestBody th.ac.mju.datahub.dto.request.AdminRejectReportRequest req) {
        var result = adminService.dismissReport(id, req.getFeedback(), currentAdminUsername());
        return ApiResponse.success("ปิดรายงานสำเร็จ (ไม่พบปัญหา)", result);
    }

    @PutMapping("/reports/{id}/approve")
    public ApiResponse<ReportResponse> approveReport(@PathVariable String id) {
        var result = adminService.approveReport(id, currentAdminUsername());
        return ApiResponse.success("อนุมัติรายงานสำเร็จ", result);
    }

    @PutMapping("/reports/{id}/reject")
    public ApiResponse<ReportResponse> rejectReport(@PathVariable String id, @Valid @RequestBody th.ac.mju.datahub.dto.request.AdminRejectReportRequest req) {
        var result = adminService.rejectReport(id, req.getFeedback(), currentAdminUsername());
        return ApiResponse.success("ตีกลับรายงานสำเร็จ", result);
    }

    @GetMapping("/datasets")
    public ApiResponse<List<DatasetResponse>> allDatasets(
        @RequestParam(required = false) String keyword,
        @RequestParam(required = false) String category,
        @RequestParam(required = false) String visibility) {
        return ApiResponse.success("ดึงรายการชุดข้อมูลทั้งหมดสำเร็จ",
            adminService.listAllDatasets(keyword, category, visibility));
    }

    @PutMapping("/datasets/{id}/moderate")
    public ApiResponse<DatasetResponse> moderate(@PathVariable String id, @Valid @RequestBody AdminEditDatasetRequest req) {
        var result = adminService.moderateDataset(id, req, currentAdminUsername());
        return ApiResponse.success("แก้ไขชุดข้อมูลสำเร็จ", result);
    }

    @GetMapping("/stats")
    public ApiResponse<AdminStatsResponse> stats() {
        return ApiResponse.success("ดึงสถิติสำเร็จ", adminService.getStats());
    }
}