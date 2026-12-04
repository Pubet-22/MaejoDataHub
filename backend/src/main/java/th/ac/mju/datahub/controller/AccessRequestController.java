package th.ac.mju.datahub.controller;

import th.ac.mju.datahub.dto.request.RejectAccessRequest;
import th.ac.mju.datahub.dto.response.AccessRequestResponse;
import th.ac.mju.datahub.dto.response.ApiResponse;
import th.ac.mju.datahub.dto.response.PageResponse;
import th.ac.mju.datahub.entity.AccessRequest;
import th.ac.mju.datahub.exception.ValidationException;
import th.ac.mju.datahub.security.CurrentUserProvider;
import th.ac.mju.datahub.service.AccessRequestService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.MediaTypeFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;

@RestController
@RequestMapping("/api/access-requests")
@RequiredArgsConstructor
public class AccessRequestController {

    private final AccessRequestService accessRequestService;
    private final CurrentUserProvider currentUserProvider;

    private boolean isAdmin() {
        return SecurityContextHolder.getContext().getAuthentication().getAuthorities()
                .stream().anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN"));
    }

    @PostMapping(consumes = "multipart/form-data")
    public ApiResponse<AccessRequestResponse> requestAccess(
            @RequestParam String datasetId,
            @RequestParam String reason,
            @RequestParam(required = false) MultipartFile file) {
        var result = accessRequestService.requestAccess(datasetId, reason, file, currentUserProvider.getCurrentUser());
        return ApiResponse.success("ส่งคำขอเข้าถึงข้อมูลสำเร็จ", result);
    }

    @GetMapping("/my")
    public ApiResponse<PageResponse<AccessRequestResponse>> myRequests(
            @RequestParam(required = false) String status,
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size) {
        var result = accessRequestService.listMyRequests(currentUserProvider.getCurrentUser(), status, page, size);
        return ApiResponse.success("ดึงรายการคำขอสำเร็จ", result);
    }

    @GetMapping("/owner")
    public ApiResponse<PageResponse<AccessRequestResponse>> ownerRequests(
            @RequestParam(required = false) String status,
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size) {
        var result = accessRequestService.listRequestsForOwner(currentUserProvider.getCurrentUser(), status, page, size);
        return ApiResponse.success("ดึงรายการคำขอสำเร็จ", result);
    }

    @PutMapping("/{id}/approve")
    public ApiResponse<AccessRequestResponse> approve(@PathVariable String id) {
        var result = accessRequestService.approve(id, currentUserProvider.getCurrentUser());
        return ApiResponse.success("อนุมัติคำขอสำเร็จ", result);
    }

    @PutMapping("/{id}/reject")
    public ApiResponse<AccessRequestResponse> reject(
            @PathVariable String id, @Valid @RequestBody RejectAccessRequest body) {
        var result = accessRequestService.reject(id, body, currentUserProvider.getCurrentUser());
        return ApiResponse.success("ปฏิเสธคำขอสำเร็จ", result);
    }

    @PutMapping(value = "/{id}/resend", consumes = "multipart/form-data")
    public ApiResponse<AccessRequestResponse> resend(
            @PathVariable String id,
            @RequestParam(required = false) String reason,
            @RequestParam(required = false) MultipartFile file) {
        var result = accessRequestService.resendRequest(id, reason, file, currentUserProvider.getCurrentUser());
        return ApiResponse.success("ส่งคำขอใหม่สำเร็จ", result);
    }

    @GetMapping("/{id}/attachment")
    public ResponseEntity<Resource> attachment(@PathVariable String id) {
        if (isAdmin()) {
            throw new ValidationException("ผู้ดูแลระบบไม่มีสิทธิ์ดูไฟล์แนบของคำขอ");
        }
        AccessRequest request = accessRequestService.getForAttachment(id, currentUserProvider.getCurrentUser());

        if (request.getAttachmentFilePath() == null) {
            throw new ValidationException("คำขอนี้ไม่มีไฟล์แนบ");
        }

        Path path = Paths.get(request.getAttachmentFilePath());
        if (!Files.isReadable(path)) {
            throw new ValidationException("ไม่สามารถเปิดไฟล์แนบได้: ไม่พบไฟล์บนเซิร์ฟเวอร์");
        }

        // เดา content-type จากนามสกุลไฟล์ เพื่อให้เบราว์เซอร์แสดงรูปภาพแบบ inline ได้
        // (ไม่ต้องดาวน์โหลดก่อนถึงจะดูได้) แทนที่จะบังคับเป็น octet-stream เสมอ
        MediaType mediaType = MediaTypeFactory.getMediaType(request.getAttachmentFileName())
                .orElse(MediaType.APPLICATION_OCTET_STREAM);
        // builder encode ชื่อไฟล์ภาษาไทยให้ถูกต้อง (ต่อ string ตรงๆ ชื่อไทยจะกลายเป็นช่องว่าง)
        String disposition = ContentDisposition.inline()
                .filename(request.getAttachmentFileName(), StandardCharsets.UTF_8).build().toString();

        return ResponseEntity.ok()
                .contentType(mediaType)
                .header(HttpHeaders.CONTENT_DISPOSITION, disposition)
                .body(new FileSystemResource(path));
    }
}