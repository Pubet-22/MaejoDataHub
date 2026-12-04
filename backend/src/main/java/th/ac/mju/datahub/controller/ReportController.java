package th.ac.mju.datahub.controller;

import th.ac.mju.datahub.dto.request.CreateReportRequest;
import th.ac.mju.datahub.dto.response.ApiResponse;
import th.ac.mju.datahub.dto.response.PageResponse;
import th.ac.mju.datahub.dto.response.ReportResponse;
import th.ac.mju.datahub.security.CurrentUserProvider;
import th.ac.mju.datahub.service.ReportService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;


@RestController
@RequestMapping("/api/reports")
@RequiredArgsConstructor
public class ReportController {

    private final ReportService reportService;
    private final CurrentUserProvider currentUserProvider;

    @PostMapping
    public ApiResponse<ReportResponse> create(@Valid @RequestBody CreateReportRequest req) {
        var result = reportService.createReport(req, currentUserProvider.getCurrentUser());
        return ApiResponse.success("ส่งรายงานสำเร็จ", result);
    }

    @GetMapping("/my")
    public ApiResponse<PageResponse<ReportResponse>> myReports(
            @RequestParam(required = false) String status,
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size) {
        var result = reportService.listMyReports(currentUserProvider.getCurrentUser(), status, page, size);
        return ApiResponse.success("ดึงรายการรายงานสำเร็จ", result);
    }

    @GetMapping("/owner")
    public ApiResponse<PageResponse<ReportResponse>> ownerReports(
            @RequestParam(required = false) String status,
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size) {
        var result = reportService.listReportsForOwner(currentUserProvider.getCurrentUser(), status, page, size);
        return ApiResponse.success("ดึงรายการรายงานสำเร็จ", result);
    }
}