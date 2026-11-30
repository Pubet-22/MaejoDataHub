package com.example.demo.controller;

import com.example.demo.dto.request.CreateReportRequest;
import com.example.demo.dto.response.ApiResponse;
import com.example.demo.dto.response.ReportResponse;
import com.example.demo.security.CurrentUserProvider;
import com.example.demo.service.ReportService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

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
    public ApiResponse<List<ReportResponse>> myReports(@RequestParam(required = false) String status) {
        var result = reportService.listMyReports(currentUserProvider.getCurrentUser(), status);
        return ApiResponse.success("ดึงรายการรายงานสำเร็จ", result);
    }

    @GetMapping("/owner")
    public ApiResponse<List<ReportResponse>> ownerReports(@RequestParam(required = false) String status) {
        var result = reportService.listReportsForOwner(currentUserProvider.getCurrentUser(), status);
        return ApiResponse.success("ดึงรายการรายงานสำเร็จ", result);
    }
}