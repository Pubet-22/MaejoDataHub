package th.ac.mju.datahub.controller;

import th.ac.mju.datahub.dto.request.EditDatasetRequest;
import th.ac.mju.datahub.dto.request.UploadDatasetRequest;
import th.ac.mju.datahub.dto.response.ApiResponse;
import th.ac.mju.datahub.dto.response.PageResponse;
import th.ac.mju.datahub.dto.response.DatasetResponse;
import th.ac.mju.datahub.dto.response.VersionResponse;
import th.ac.mju.datahub.security.CurrentUserProvider;
import th.ac.mju.datahub.service.DatasetService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import th.ac.mju.datahub.entity.DatasetFile;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;

import jakarta.servlet.http.HttpServletResponse;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;

import java.io.IOException;
import java.io.OutputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;

import java.nio.charset.StandardCharsets;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.zip.ZipEntry;
import java.util.zip.ZipOutputStream;
import org.springframework.http.ContentDisposition;

@RestController
@RequestMapping("/api/datasets")
@RequiredArgsConstructor
public class DatasetController {

    private final DatasetService datasetService;
    private final CurrentUserProvider currentUserProvider;

    @PostMapping(consumes = "multipart/form-data")
    public ApiResponse<DatasetResponse> upload(
            @Valid @ModelAttribute UploadDatasetRequest req,
            @RequestParam("files") List<MultipartFile> files) {
        var result = datasetService.upload(req, files, currentUserProvider.getCurrentUser());
        return ApiResponse.success("อัปโหลดข้อมูลสำเร็จ", result);
    }

    @GetMapping("/my")
    public ApiResponse<PageResponse<DatasetResponse>> myDatasets(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String visibility,
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size) {
        var result = datasetService.listMyDatasets(currentUserProvider.getCurrentUser(),
                keyword, category, visibility, page, size);
        return ApiResponse.success("ดึงรายการชุดข้อมูลสำเร็จ", result);
    }

    @GetMapping("/search")
    public ApiResponse<PageResponse<DatasetResponse>> search(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String visibility,
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size) {
        var result = datasetService.search(keyword, category, visibility, page, size);
        return ApiResponse.success("ค้นหาสำเร็จ", result);
    }

    @GetMapping("/categories")
    public ApiResponse<List<String>> categories() {
        return ApiResponse.success("ดึงหมวดหมู่สำเร็จ", datasetService.listCategories());
    }

    @GetMapping("/{id}")
    public ApiResponse<DatasetResponse> view(@PathVariable String id) {
        var result = datasetService.view(id, viewerOrNull());
        return ApiResponse.success("ดึงข้อมูลสำเร็จ", result);
    }

    @PutMapping("/{id}")
    public ApiResponse<DatasetResponse> edit(@PathVariable String id, @Valid @RequestBody EditDatasetRequest req) {
        var result = datasetService.edit(id, req, currentUserProvider.getCurrentUser());
        return ApiResponse.success("แก้ไขข้อมูลสำเร็จ", result);
    }

    @DeleteMapping("/{id}")
    public ApiResponse<Void> delete(@PathVariable String id) {
        datasetService.delete(id, currentUserProvider.getCurrentUser());
        return ApiResponse.success("ลบข้อมูลสำเร็จ", null);
    }

    /** ประวัติ Version ของชุดข้อมูล — เจ้าของและแอดมินเท่านั้น (ผู้ใช้ทั่วไปได้ 400) */
    @GetMapping("/{id}/versions")
    public ApiResponse<List<VersionResponse>> versions(@PathVariable String id) {
        var result = datasetService.getVersionHistory(id, viewerOrNull());
        return ApiResponse.success("ดึงประวัติการแก้ไขสำเร็จ", result);
    }

    @GetMapping("/{id}/files/{fileId}/raw")
    public ResponseEntity<Resource> previewFile(@PathVariable String id, @PathVariable String fileId) {
        DatasetFile file = isAdmin()
            ? datasetService.getFileForAdmin(id, fileId, currentPrincipalName(), false)
            : datasetService.getFileForPreview(id, fileId, currentUserProvider.getCurrentUser());
        return serveFile(file, false);
    }

    @GetMapping("/{id}/files/{fileId}/download")
    public ResponseEntity<Resource> downloadFile(@PathVariable String id, @PathVariable String fileId) {
        DatasetFile file = isAdmin()
            ? datasetService.getFileForAdmin(id, fileId, currentPrincipalName(), true)
            : datasetService.prepareDownload(id, fileId, currentUserProvider.getCurrentUser());
        return serveFile(file, true);
    }

    /** ส่งไฟล์แบบ stream จากดิสก์ (ไม่โหลดทั้งไฟล์เข้า memory) */
    private ResponseEntity<Resource> serveFile(DatasetFile file, boolean asAttachment) {
        Path path = Paths.get(file.getFilePath());
        if (!Files.isReadable(path)) {
            throw new th.ac.mju.datahub.exception.ValidationException("ไม่สามารถเปิดไฟล์ได้: ไม่พบไฟล์บนเซิร์ฟเวอร์");
        }

        MediaType mediaType;
        try {
            mediaType = (file.getFileType() != null && !file.getFileType().isBlank())
                    ? MediaType.parseMediaType(file.getFileType())
                    : MediaType.APPLICATION_OCTET_STREAM;
        } catch (Exception e) {
            mediaType = MediaType.APPLICATION_OCTET_STREAM;
        }

        // ใช้ ContentDisposition builder เพื่อ encode ชื่อไฟล์ภาษาไทย/อักขระพิเศษให้ถูกต้อง
        String disposition = (asAttachment ? ContentDisposition.attachment() : ContentDisposition.inline())
                .filename(file.getFileName(), StandardCharsets.UTF_8).build().toString();

        return ResponseEntity.ok()
                .contentType(mediaType)
                .header(HttpHeaders.CONTENT_DISPOSITION, disposition)
                .body(new FileSystemResource(path));
    }

    @PostMapping(value = "/{id}/files", consumes = "multipart/form-data")
    public ApiResponse<DatasetResponse> addFiles(@PathVariable String id, @RequestParam("files") List<MultipartFile> files) {
        var result = datasetService.addFiles(id, files, currentUserProvider.getCurrentUser());
        return ApiResponse.success("เพิ่มไฟล์สำเร็จ", result);
    }

    /** เจ้าของแทนที่ไฟล์ที่ถูกรายงานด้วยไฟล์ที่แก้ไขแล้ว → ส่งให้แอดมินตรวจสอบอัตโนมัติ */
    @PostMapping(value = "/{id}/files/{fileId}/replace", consumes = "multipart/form-data")
    public ApiResponse<DatasetResponse> replaceFile(
            @PathVariable String id, @PathVariable String fileId, @RequestParam("file") MultipartFile file) {
        var result = datasetService.replaceFile(id, fileId, file, currentUserProvider.getCurrentUser());
        return ApiResponse.success("แทนที่ไฟล์สำเร็จ ส่งให้ผู้ดูแลระบบตรวจสอบแล้ว", result);
    }

    @DeleteMapping("/{id}/files/{fileId}")
    public ApiResponse<DatasetResponse> deleteFile(@PathVariable String id, @PathVariable String fileId) {
        var result = datasetService.deleteFile(id, fileId, currentUserProvider.getCurrentUser());
        return ApiResponse.success("ลบไฟล์สำเร็จ", result);
    }

    /** ดาวน์โหลดทุกไฟล์เป็น zip — การกดปุ่มนี้เท่านั้นที่นับเป็น 1 download ของชุดข้อมูล */
    @GetMapping("/{id}/download-all")
    public void downloadAll(@PathVariable String id, HttpServletResponse response) throws IOException {
        var result = isAdmin()
            ? datasetService.prepareDownloadAllForAdmin(id, currentPrincipalName())
            : datasetService.prepareDownloadAll(id, currentUserProvider.getCurrentUser());

        // ตรวจให้ครบก่อนเริ่มส่ง: เมื่อเริ่มเขียน zip แล้วจะเปลี่ยนเป็นข้อความ error ไม่ได้
        for (DatasetFile f : result.files()) {
            if (!Files.isReadable(Paths.get(f.getFilePath()))) {
                throw new th.ac.mju.datahub.exception.ValidationException(
                    "สร้างไฟล์ zip ไม่สำเร็จ: ไม่พบไฟล์ " + f.getFileName() + " บนเซิร์ฟเวอร์");
            }
        }

        String disposition = ContentDisposition.attachment()
            .filename(result.zipName() + ".zip", StandardCharsets.UTF_8).build().toString();
        response.setContentType("application/zip");
        response.setHeader(HttpHeaders.CONTENT_DISPOSITION, disposition);

        // เขียน zip ตรงไปที่ response ทีละไฟล์ (ไม่สร้างทั้งก้อนไว้ใน memory)
        OutputStream out = response.getOutputStream();
        try (ZipOutputStream zip = new ZipOutputStream(out, StandardCharsets.UTF_8)) {
            Set<String> usedNames = new HashSet<>();
            for (DatasetFile f : result.files()) {
                zip.putNextEntry(new ZipEntry(uniqueEntryName(f.getFileName(), usedNames)));
                Files.copy(Paths.get(f.getFilePath()), zip);
                zip.closeEntry();
            }
        }
    }

    /** กันชื่อ entry ใน zip ซ้ำ (ข้อมูลเก่าอาจมีชื่อไฟล์ซ้ำกัน) */
    private String uniqueEntryName(String name, Set<String> used) {
        String candidate = name;
        int n = 2;
        while (!used.add(candidate.toLowerCase())) {
            int dot = name.lastIndexOf('.');
            candidate = dot > 0 ? name.substring(0, dot) + " (" + n + ")" + name.substring(dot)
                                : name + " (" + n + ")";
            n++;
        }
        return candidate;
    }

//Helper 
    private boolean isAdmin() {
        return SecurityContextHolder.getContext().getAuthentication().getAuthorities()
            .stream().anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN"));
    }

    /** แอดมินไม่มีแถวในตาราง user -> คืน null (service ตีความว่าเห็นได้ทุกอย่าง) */
    private th.ac.mju.datahub.entity.User viewerOrNull() {
        return isAdmin() ? null : currentUserProvider.getCurrentUser();
    }

    private String currentPrincipalName() {
        return SecurityContextHolder.getContext().getAuthentication().getName();
    }

}