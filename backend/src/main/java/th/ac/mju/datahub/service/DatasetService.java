package th.ac.mju.datahub.service;

import th.ac.mju.datahub.dto.request.EditDatasetRequest;
import th.ac.mju.datahub.dto.request.UploadDatasetRequest;
import th.ac.mju.datahub.dto.response.DatasetResponse;
import th.ac.mju.datahub.dto.response.PageResponse;
import th.ac.mju.datahub.dto.response.VersionResponse;
import th.ac.mju.datahub.entity.*;
import th.ac.mju.datahub.exception.ResourceNotFoundException;
import th.ac.mju.datahub.exception.ValidationException;
import th.ac.mju.datahub.repository.*;
import th.ac.mju.datahub.util.FileStorageUtil;
import th.ac.mju.datahub.util.Paging;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Collection;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class DatasetService {

    private final DatasetRepository datasetRepository;
    private final DatasetFileRepository datasetFileRepository;
    private final UserRepository userRepository;
    private final AccessRequestRepository accessRequestRepository;
    private final ReportRepository reportRepository;
    private final FileStorageUtil fileStorageUtil;
    private final DownloadLogRepository downloadLogRepository;
    private final SystemLogService systemLogService;
    private final DatasetVersionService versionService;

    private static final int MAX_FILES_PER_REQUEST = 20;
    /** จำนวนชุดข้อมูลล่าสุดที่แสดงเมื่อยังไม่ได้ค้นหาหรือเลือกตัวกรอง */
    private static final int LATEST_LIMIT = 5;
    private static final Sort NEWEST_FIRST =
            Sort.by(Sort.Direction.DESC, "uploadDate").and(Sort.by(Sort.Direction.DESC, "datasetId"));

    @Transactional
    public DatasetResponse upload(UploadDatasetRequest req, List<MultipartFile> files, User owner) {

        if (owner.getRole() != Role.DATA_OWNER) {
            throw new ValidationException("เฉพาะเจ้าของข้อมูลเท่านั้นที่สามารถอัปโหลดข้อมูลได้");
        }

        // ตรวจไฟล์ทั้งหมดก่อนสร้าง dataset (ชื่อห้ามซ้ำกันเอง)
        validateNewFiles(files, List.of());

        Dataset dataset = new Dataset();
        dataset.setTitle(req.getTitle());
        dataset.setDescription(req.getDescription());
        dataset.setCollectionMethod(req.getCollectionMethod());
        dataset.setCategory(req.getCategory());
        dataset.setVisibility(req.getVisibility());
        dataset.setStatus(DatasetStatus.ACTIVE);
        dataset.setOwnerId(owner.getUserId());
        Dataset saved = datasetRepository.save(dataset);

        // อัปโหลดครั้งแรก = Version 1 (Active)
        DatasetVersion version = versionService.record(saved, owner.getUserId(), VersionChangeType.INITIAL, null);
        storeFiles(saved, files, version.getVersionNumber());

        systemLogService.log(owner.getUserId(), "Upload Data",
                "อัปโหลดชุดข้อมูล " + saved.getTitle() + " (" + files.size() + " ไฟล์) เป็น Version 1");

        return toResponse(saved);
    }

    /** เจ้าของข้อมูลเพิ่มไฟล์ (ได้หลายไฟล์) เข้าไปในชุดข้อมูลเดิม — ชื่อห้ามซ้ำกับไฟล์ที่มีอยู่แล้ว */
    @Transactional
    public DatasetResponse addFiles(String datasetId, List<MultipartFile> files, User currentUser) {
        Dataset dataset = getOwnedDataset(datasetId, currentUser);

        List<String> existingNames = datasetFileRepository.findByDatasetIdAndArchivedFalse(datasetId).stream()
                .map(DatasetFile::getFileName).toList();
        validateNewFiles(files, existingNames);

        // เพิ่มไฟล์ = นับเป็น Version ถัดไปทันที (เช่น v1 → v2)
        DatasetVersion version = versionService.record(dataset, currentUser.getUserId(), VersionChangeType.ADD,
                "เพิ่มไฟล์ " + files.size() + " ไฟล์");
        storeFiles(dataset, files, version.getVersionNumber());

        dataset.setLastEdit(LocalDateTime.now());
        Dataset saved = datasetRepository.save(dataset);

        systemLogService.log(currentUser.getUserId(), "Add File",
                "เพิ่มไฟล์ " + files.size() + " ไฟล์ให้ชุดข้อมูล " + saved.getTitle()
                        + " (Version " + version.getVersionNumber() + ")");

        return toResponse(saved);
    }

    /**
     * เจ้าของ "แทนที่ไฟล์" ที่ถูกรายงานด้วยไฟล์ที่แก้ไขแล้ว (ทางเดียวที่ใช้ส่งงานแก้ให้แอดมินตรวจ)
     * - ไฟล์เดิมถูกเก็บเป็นประวัติ (archived) ให้แอดมินเปิดดูเทียบได้ ผู้ใช้/เจ้าของเข้าไม่ถึง
     * - ไฟล์ใหม่รับสถานะระงับต่อจากไฟล์เดิม จนกว่าแอดมินจะอนุมัติ
     * - เนื้อหาต้องต่างจากไฟล์เดิมจริง (เทียบ SHA-256) — อัปโหลดไฟล์เดิมซ้ำไม่ผ่าน
     * - รายงานที่ค้างอยู่ย้ายมาผูกกับไฟล์ใหม่ และเปลี่ยนเป็น OWNER_FIXED (รอแอดมินตรวจสอบ) อัตโนมัติ
     */
    @Transactional
    public DatasetResponse replaceFile(String datasetId, String fileId, MultipartFile newFile, User currentUser) {
        Dataset dataset = getOwnedDataset(datasetId, currentUser);
        DatasetFile old = findOwnedFile(datasetId, fileId);

        if (Boolean.TRUE.equals(old.getArchived())) {
            throw new ValidationException("ไฟล์นี้ถูกแทนที่ไปแล้ว");
        }

        List<Report> reports = reportRepository.findByFileId(fileId);
        List<Report> open = reports.stream()
                .filter(r -> r.getStatus() == ReportStatus.PENDING
                        || r.getStatus() == ReportStatus.CONFIRMED
                        || r.getStatus() == ReportStatus.REJECTED)
                .toList();
        if (open.isEmpty()) {
            boolean waiting = reports.stream().anyMatch(r -> r.getStatus() == ReportStatus.OWNER_FIXED);
            throw new ValidationException(waiting
                    ? "ไฟล์นี้ส่งให้แอดมินตรวจสอบแล้ว กรุณารอผลการตรวจสอบ"
                    : "แทนที่ไฟล์ได้เฉพาะไฟล์ที่ถูกรายงาน");
        }

        // ชื่อไฟล์ใหม่ห้ามซ้ำกับไฟล์อื่นที่ใช้งานอยู่ (ซ้ำกับไฟล์เดิมได้ เพราะไฟล์เดิมกำลังถูกแทนที่)
        List<String> otherNames = datasetFileRepository.findByDatasetIdAndArchivedFalse(datasetId).stream()
                .filter(f -> !f.getFileId().equals(fileId))
                .map(DatasetFile::getFileName)
                .toList();
        validateNewFiles(List.of(newFile), otherNames);

        if (old.getSha256() == null) {
            old.setSha256(fileStorageUtil.sha256(old.getFilePath()));   // ไฟล์เก่าก่อนมีระบบ hash
        }

        String storedPath = fileStorageUtil.store(newFile, datasetId);
        fileStorageUtil.deleteOnRollback(storedPath);
        String newSha;
        try {
            newSha = fileStorageUtil.sha256(storedPath);
            if (newSha.equals(old.getSha256())) {
                throw new ValidationException(
                        "เนื้อหาไฟล์เหมือนไฟล์เดิมทุกไบต์ จึงไม่นับว่าเป็นการแก้ไข กรุณาอัปโหลดไฟล์ที่แก้ไขแล้ว");
            }
        } catch (RuntimeException e) {
            fileStorageUtil.delete(storedPath);
            throw e;
        }

        DatasetVersion version = versionService.record(dataset, currentUser.getUserId(), VersionChangeType.REPLACE,
                "แทนที่ไฟล์ที่ถูกรายงาน: " + old.getFileName());

        DatasetFile created = new DatasetFile();
        created.setDatasetId(datasetId);
        created.setFileName(displayName(newFile));
        created.setFilePath(storedPath);
        created.setFileSize(fileStorageUtil.humanReadableSize(newFile.getSize()));
        created.setFileType(newFile.getContentType());
        created.setSha256(newSha);
        created.setAddedInVersion(version.getVersionNumber());
        created.setHidden(old.getHidden());          // ยังคงระงับต่อจนกว่าแอดมินจะอนุมัติ
        created.setHiddenAt(old.getHiddenAt());
        created = datasetFileRepository.save(created);

        old.setArchived(true);
        old.setArchivedAt(LocalDateTime.now());
        old.setRemovedInVersion(version.getVersionNumber());
        old.setReplacedByFileId(created.getFileId());
        datasetFileRepository.save(old);

        for (Report r : open) {
            r.setFileId(created.getFileId());
            r.setReplacedFileId(old.getFileId());
            r.setStatus(ReportStatus.OWNER_FIXED);
        }
        reportRepository.saveAll(open);

        dataset.setLastEdit(LocalDateTime.now());
        Dataset saved = datasetRepository.save(dataset);

        systemLogService.log(currentUser.getUserId(), "Replace File",
                "แทนที่ไฟล์ " + old.getFileName() + " ด้วย " + created.getFileName()
                        + " ในชุดข้อมูล " + saved.getTitle() + " (Version " + version.getVersionNumber()
                        + ", ส่งให้แอดมินตรวจสอบ " + open.size() + " รายงาน)");

        return toResponse(saved);
    }

    /**
     * เจ้าของลบไฟล์เดี่ยว — ลบไม่ได้ถ้ามีคนดาวน์โหลดไฟล์นี้ไปแล้ว หรือเป็นไฟล์สุดท้ายของชุดข้อมูล
     * ไฟล์ไม่ได้ถูกลบจริง: ถูกเก็บเป็นประวัติ (archived) และนับเป็น Version ใหม่ ให้เจ้าของ/แอดมินเปิดย้อนหลังได้
     * รายงานที่ผูกกับไฟล์นี้จะถูกปิดเคส (RESOLVED) แต่เก็บไว้เป็นประวัติ
     */
    @Transactional
    public DatasetResponse deleteFile(String datasetId, String fileId, User currentUser) {
        Dataset dataset = getOwnedDataset(datasetId, currentUser);
        DatasetFile file = findOwnedFile(datasetId, fileId);

        if (Boolean.TRUE.equals(file.getArchived())) {
            throw new ValidationException("ไฟล์นี้ถูกแทนที่แล้วและเก็บไว้เป็นประวัติ ลบไม่ได้");
        }
        if (downloadLogRepository.existsByFileId(fileId)) {
            throw new ValidationException("ลบไฟล์นี้ไม่ได้ เนื่องจากมีผู้ดาวน์โหลดไฟล์นี้ไปแล้ว");
        }
        if (datasetFileRepository.findByDatasetIdAndArchivedFalse(datasetId).size() <= 1) {
            throw new ValidationException("ชุดข้อมูลต้องมีอย่างน้อย 1 ไฟล์ หากต้องการลบทั้งหมดให้ลบชุดข้อมูลแทน");
        }

        DatasetVersion version = versionService.record(dataset, currentUser.getUserId(), VersionChangeType.DELETE,
                "ลบไฟล์ " + file.getFileName());

        file.setArchived(true);
        file.setArchivedAt(LocalDateTime.now());
        file.setRemovedInVersion(version.getVersionNumber());
        datasetFileRepository.save(file);

        List<Report> reports = reportRepository.findByFileId(fileId);
        for (Report r : reports) {
            if (r.getStatus() != ReportStatus.RESOLVED) {
                r.setStatus(ReportStatus.RESOLVED);
                if (r.getAdminFeedback() == null || r.getAdminFeedback().isBlank()) {
                    r.setAdminFeedback("เจ้าของข้อมูลนำไฟล์นี้ออกจากชุดข้อมูล (Version " + version.getVersionNumber() + ")");
                }
            }
        }
        reportRepository.saveAll(reports);

        dataset.setLastEdit(LocalDateTime.now());
        Dataset saved = datasetRepository.save(dataset);

        systemLogService.log(currentUser.getUserId(), "Delete File",
                "ลบไฟล์ " + file.getFileName() + " จากชุดข้อมูล " + saved.getTitle()
                        + " (Version " + version.getVersionNumber() + ", เก็บไฟล์เป็นประวัติ"
                        + (reports.isEmpty() ? "" : ", ปิดรายงานที่เกี่ยวข้อง " + reports.size() + " รายการ") + ")");

        return toResponse(saved);
    }

    /** รายการชุดข้อมูลของเจ้าของ (ทุกสถานะ) แบบแบ่งหน้า */
    public PageResponse<DatasetResponse> listMyDatasets(User owner, String keyword, String category, String visibility,
                                                        Integer page, Integer size) {
        return pageDatasets(owner.getUserId(), false, keyword, category, visibility, page, size);
    }

    /** ค้นหาชุดข้อมูลที่ยังเปิดใช้งานแบบแบ่งหน้า */
    public PageResponse<DatasetResponse> search(String keyword, String category, String visibility,
                                                Integer page, Integer size) {
        // ไฟล์ที่ถูกระงับยังแสดงในรายการ (ผู้ใช้ทั่วไปทำอะไรกับไฟล์นั้นไม่ได้ — ดู checkFileAccess)
        return pageDatasets(null, true, keyword, category, visibility, page, size);
    }

    /**
     * กรอง เรียง และแบ่งหน้าในฐานข้อมูล แล้วแปลงเป็น response เฉพาะรายการในหน้านั้น
     * ownerId = null คือทุกเจ้าของ; activeOnly = เฉพาะชุดข้อมูลที่ยังเปิดใช้งาน
     * ถ้าไม่มีตัวกรองเลย จะแสดงเฉพาะ LATEST_LIMIT รายการล่าสุด (หน้าเดียว) เหมือนเดิม
     */
    public PageResponse<DatasetResponse> pageDatasets(String ownerId, boolean activeOnly, String keyword,
                                                      String category, String visibility,
                                                      Integer page, Integer size) {
        Visibility vis;
        try {
            vis = Paging.parseEnum(Visibility.class, visibility);
        } catch (IllegalArgumentException e) {
            return PageResponse.empty(Paging.DEFAULT_SIZE);
        }

        boolean noFilterAtAll = Paging.blankToNull(keyword) == null
                && Paging.blankToNull(category) == null
                && vis == null;
        Pageable pageable = noFilterAtAll
                ? PageRequest.of(0, LATEST_LIMIT, NEWEST_FIRST)
                : Paging.of(page, size, NEWEST_FIRST);

        Page<Dataset> result = datasetRepository.searchPage(ownerId, activeOnly, Paging.likeKeyword(keyword),
                Paging.blankToNull(category), vis, pageable);

        if (noFilterAtAll) {
            List<DatasetResponse> items = result.getContent().stream().map(this::toResponse).toList();
            return new PageResponse<>(items, 0, LATEST_LIMIT, items.size(), 1);
        }
        return PageResponse.from(result, this::toResponse);
    }

    public List<String> listCategories() {
        return datasetRepository.findDistinctCategories().stream().sorted().toList();
    }

    /** viewer == null หมายถึงแอดมิน */
    public DatasetResponse view(String datasetId, User viewer) {
        Dataset dataset = getActiveDataset(datasetId);
        boolean isOwner = viewer != null && dataset.getOwnerId().equals(viewer.getUserId());

        // ชุดข้อมูลที่ถูกแอดมินซ่อน (status != ACTIVE) เห็นได้เฉพาะเจ้าของและแอดมิน
        if (viewer != null && !isOwner && dataset.getStatus() != DatasetStatus.ACTIVE) {
            throw new ResourceNotFoundException("ไม่พบชุดข้อมูลที่ระบุ");
        }

        // นับยอดเข้าดูเฉพาะผู้ใช้อื่น (ไม่นับเจ้าของ/แอดมิน)
        DatasetResponse response = toResponse(dataset);
        if (viewer != null && !isOwner) {
            // +1 ในฐานข้อมูลโดยตรง (ไม่ save ทั้ง entity ซึ่งทำให้ยอดหายและเขียนทับการแก้ไขของเจ้าของ)
            datasetRepository.incrementViewCount(datasetId);
            response.setViewCount(response.getViewCount() + 1);
        }
        return response;
    }

    public DatasetResponse edit(String datasetId, EditDatasetRequest req, User currentUser) {
        Dataset dataset = getOwnedDataset(datasetId, currentUser);

        dataset.setTitle(req.getTitle());
        dataset.setDescription(req.getDescription());
        dataset.setCollectionMethod(req.getCollectionMethod());
        dataset.setCategory(req.getCategory());
        dataset.setVisibility(req.getVisibility());
        dataset.setLastEdit(LocalDateTime.now());
        Dataset saved = datasetRepository.save(dataset);

        systemLogService.log(currentUser.getUserId(), "Edit Data", "แก้ไขชุดข้อมูล " + saved.getTitle());

        return toResponse(saved);
    }

    @Transactional
    public void delete(String datasetId, User currentUser) {
        Dataset dataset = getOwnedDataset(datasetId, currentUser);

        // ลบข้อมูลลูกทั้งหมดก่อน (ไม่พึ่งพา FK cascade ในฐานข้อมูล)
        reportRepository.deleteAll(reportRepository.findByDatasetId(datasetId));
        downloadLogRepository.deleteAll(downloadLogRepository.findByDatasetId(datasetId));

        // ไฟล์บนดิสก์ลบหลัง commit เท่านั้น: ถ้าลบฐานข้อมูลไม่สำเร็จ ไฟล์ต้องยังอยู่
        List<String> pathsToDelete = new ArrayList<>();
        List<AccessRequest> requests = accessRequestRepository.findByDatasetId(datasetId);
        requests.forEach(r -> pathsToDelete.add(r.getAttachmentFilePath()));
        accessRequestRepository.deleteAll(requests);

        // ลบไฟล์ทั้งหมดรวมไฟล์เก่าที่เก็บเป็นประวัติ (archived) และประวัติ Version
        List<DatasetFile> files = datasetFileRepository.findByDatasetId(datasetId);
        files.forEach(f -> pathsToDelete.add(f.getFilePath()));
        datasetFileRepository.deleteAll(files);
        versionService.deleteAllOf(datasetId);

        datasetRepository.delete(dataset);
        fileStorageUtil.deleteAfterCommit(pathsToDelete);

        systemLogService.log(currentUser.getUserId(), "Delete Data", "ลบชุดข้อมูล " + dataset.getTitle());
    }

    public DatasetFile getFileForPreview(String datasetId, String fileId, User currentUser) {
        Dataset dataset = getActiveDataset(datasetId);
        DatasetFile file = findOwnedFile(datasetId, fileId);
        checkFileAccess(dataset, file, currentUser);
        return file;
    }

    public DatasetFile prepareDownload(String datasetId, String fileId, User currentUser) {
        Dataset dataset = getActiveDataset(datasetId);
        DatasetFile file = findOwnedFile(datasetId, fileId);
        checkFileAccess(dataset, file, currentUser);

        // ยอดดาวน์โหลดนับแยกตามไฟล์: ทุกครั้งที่ผู้ใช้อื่น (ไม่ใช่เจ้าของ) โหลดไฟล์ = บันทึก DownloadLog 1 แถว
        if (!dataset.getOwnerId().equals(currentUser.getUserId())) {
            logDownload(file, currentUser, "FILE");
        }
        boolean oldVersion = Boolean.TRUE.equals(file.getArchived());   // ไฟล์เวอร์ชันเก่า (เจ้าของเท่านั้นที่เข้าถึงได้)
        systemLogService.log(currentUser.getUserId(),
                oldVersion ? "Download Old Version" : "Download File",
                (oldVersion ? "ดาวน์โหลดไฟล์เวอร์ชันเก่า " : "ดาวน์โหลดไฟล์ ")
                        + file.getFileName() + " จากชุดข้อมูล " + dataset.getTitle());

        return file;
    }

    /** ผลลัพธ์ของ "ดาวน์โหลดทั้งหมด": ชื่อ zip + ไฟล์ที่ผู้ใช้โหลดได้จริง */
    public record DownloadAllResult(String zipName, List<DatasetFile> files) {}

    /**
     * ดาวน์โหลดทั้งหมด (zip) — นับ +1 ให้ "แต่ละไฟล์" ที่อยู่ใน zip (ยกเว้นเจ้าของ)
     * ข้ามไฟล์ที่ผู้ใช้เข้าถึงไม่ได้ (เช่น ไฟล์ที่ถูกซ่อนหลังได้รับอนุมัติ)
     */
    @Transactional
    public DownloadAllResult prepareDownloadAll(String datasetId, User currentUser) {
        Dataset dataset = getActiveDataset(datasetId);
        List<DatasetFile> all = datasetFileRepository.findByDatasetIdAndArchivedFalse(datasetId).stream()
                .sorted(Comparator.comparing(DatasetFile::getUploadedAt))
                .toList();
        if (all.isEmpty()) {
            throw new ValidationException("ชุดข้อมูลนี้ไม่มีไฟล์ให้ดาวน์โหลด");
        }

        List<DatasetFile> accessible = new ArrayList<>();
        RuntimeException firstDenied = null;
        for (DatasetFile f : all) {
            try {
                checkFileAccess(dataset, f, currentUser);
                accessible.add(f);
            } catch (ValidationException | ResourceNotFoundException e) {
                if (firstDenied == null) firstDenied = e;
            }
        }
        if (accessible.isEmpty()) {
            throw firstDenied;
        }

        boolean isOwner = dataset.getOwnerId().equals(currentUser.getUserId());
        if (!isOwner) {
            accessible.forEach(f -> logDownload(f, currentUser, "ALL"));
        }
        systemLogService.log(currentUser.getUserId(), "Download All",
                "ดาวน์โหลดทั้งหมด " + accessible.size() + " ไฟล์ จากชุดข้อมูล " + dataset.getTitle());

        return new DownloadAllResult(dataset.getTitle(), accessible);
    }

    /** แอดมินดาวน์โหลดทั้งหมด — เห็นทุกไฟล์ ไม่นับเป็น download และไม่บันทึก DownloadLog */
    public DownloadAllResult prepareDownloadAllForAdmin(String datasetId, String adminUsername) {
        Dataset dataset = getActiveDataset(datasetId);
        List<DatasetFile> files = datasetFileRepository.findByDatasetIdAndArchivedFalse(datasetId).stream()
                .sorted(Comparator.comparing(DatasetFile::getUploadedAt))
                .toList();
        if (files.isEmpty()) {
            throw new ValidationException("ชุดข้อมูลนี้ไม่มีไฟล์ให้ดาวน์โหลด");
        }
        systemLogService.log(adminUsername, "Admin Download All",
                "แอดมินดาวน์โหลดทั้งหมด " + files.size() + " ไฟล์ จากชุดข้อมูล " + dataset.getTitle());
        return new DownloadAllResult(dataset.getTitle(), files);
    }

    private void logDownload(DatasetFile file, User user, String source) {
        DownloadLog log = new DownloadLog();
        log.setFileId(file.getFileId());
        log.setDatasetId(file.getDatasetId());
        log.setUserId(user.getUserId());
        log.setSource(source);
        downloadLogRepository.save(log);
    }

    /** สำหรับ Admin เท่านั้น — เข้าถึงไฟล์ได้ทุกไฟล์โดยไม่ต้องผ่าน checkDownloadAccess (รวมถึงตอนถูกรายงานอยู่) */
    public DatasetFile getFileForAdmin(String datasetId, String fileId, String adminUsername, boolean isDownload) {
        Dataset dataset = getActiveDataset(datasetId);
        DatasetFile file = findOwnedFile(datasetId, fileId);

        // ไม่เก็บ Log การเปิดดูตัวอย่าง (เรียกซ้ำได้ง่ายและเกิดถี่) — เก็บเฉพาะการดาวน์โหลด
        if (isDownload) {
            boolean oldVersion = Boolean.TRUE.equals(file.getArchived());
            systemLogService.log(adminUsername,
                    oldVersion ? "Admin Download Old Version" : "Admin Download File",
                    (oldVersion ? "แอดมินดาวน์โหลดไฟล์เวอร์ชันเก่า " : "แอดมินดาวน์โหลดไฟล์ ")
                            + file.getFileName() + " จากชุดข้อมูล " + dataset.getTitle());
        }

        return file;
    }

    /**
     * ประวัติ Version ของชุดข้อมูล — เฉพาะเจ้าของและแอดมิน (viewer == null คือแอดมิน)
     * ผู้ใช้ทั่วไปไม่เห็นประวัติและไฟล์เก่า
     */
    @Transactional
    public List<VersionResponse> getVersionHistory(String datasetId, User viewer) {
        Dataset dataset = getActiveDataset(datasetId);
        if (viewer != null && !dataset.getOwnerId().equals(viewer.getUserId())) {
            throw new ValidationException("เฉพาะเจ้าของข้อมูลและผู้ดูแลระบบเท่านั้นที่ดูประวัติการแก้ไขได้");
        }
        return versionService.history(dataset);
    }

    // --- helpers ---

    /** ชื่อไฟล์ที่ใช้เก็บ/เทียบซ้ำ: ตัด path ที่บางเบราว์เซอร์แนบมา และ trim */
    private String displayName(MultipartFile file) {
        String name = file.getOriginalFilename();
        if (name == null) return "file";
        name = name.substring(Math.max(name.lastIndexOf('/'), name.lastIndexOf('\\')) + 1).trim();
        return name.isEmpty() ? "file" : name;
    }

    /** ตรวจไฟล์ที่จะเพิ่ม: ต้องมีอย่างน้อย 1 ไฟล์, ไม่ว่าง, และชื่อห้ามซ้ำ (ไม่สนตัวพิมพ์) ทั้งกันเองและกับไฟล์เดิมใน dataset */
    private void validateNewFiles(List<MultipartFile> files, Collection<String> existingNames) {
        if (files == null || files.isEmpty()) {
            throw new ValidationException("กรุณาเลือกไฟล์ที่ต้องการอัปโหลดอย่างน้อย 1 ไฟล์");
        }
        if (files.size() > MAX_FILES_PER_REQUEST) {
            throw new ValidationException("อัปโหลดได้ครั้งละไม่เกิน " + MAX_FILES_PER_REQUEST + " ไฟล์");
        }

        Set<String> seen = new HashSet<>();
        existingNames.forEach(n -> seen.add(n.trim().toLowerCase()));

        for (MultipartFile f : files) {
            if (f == null || f.isEmpty()) {
                throw new ValidationException("พบไฟล์ที่ว่างเปล่า กรุณาตรวจสอบไฟล์ที่เลือก");
            }
            String name = displayName(f);
            if (name.length() > 200) {
                throw new ValidationException("ชื่อไฟล์ยาวเกินไป (ไม่เกิน 200 ตัวอักษร): " + name);
            }
            if (!seen.add(name.toLowerCase())) {
                throw new ValidationException("ชื่อไฟล์ซ้ำในชุดข้อมูลนี้: " + name);
            }
        }
    }

    /** เก็บไฟล์ลงดิสก์ + บันทึก DatasetFile ถ้าพลาดกลางทางจะลบไฟล์ที่เก็บไปแล้วทิ้ง (DB rollback ด้วย @Transactional) */
    private void storeFiles(Dataset dataset, List<MultipartFile> files, int versionNumber) {
        List<String> storedPaths = new ArrayList<>();
        try {
            for (MultipartFile file : files) {
                String storedPath = fileStorageUtil.store(file, dataset.getDatasetId());
                storedPaths.add(storedPath);
                fileStorageUtil.deleteOnRollback(storedPath);

                DatasetFile datasetFile = new DatasetFile();
                datasetFile.setDatasetId(dataset.getDatasetId());
                datasetFile.setFileName(displayName(file));
                datasetFile.setFilePath(storedPath);
                datasetFile.setFileSize(fileStorageUtil.humanReadableSize(file.getSize()));
                datasetFile.setFileType(file.getContentType());
                datasetFile.setSha256(fileStorageUtil.sha256(storedPath));
                datasetFile.setAddedInVersion(versionNumber);
                datasetFileRepository.save(datasetFile);
            }
        } catch (RuntimeException e) {
            storedPaths.forEach(fileStorageUtil::delete);
            throw e;
        }
    }

    private Dataset getActiveDataset(String datasetId) {
        return datasetRepository.findById(datasetId)
                .orElseThrow(() -> new ResourceNotFoundException("ไม่พบชุดข้อมูลที่ระบุ"));
    }

    private Dataset getOwnedDataset(String datasetId, User currentUser) {
        Dataset dataset = getActiveDataset(datasetId);
        if (!dataset.getOwnerId().equals(currentUser.getUserId())) {
            throw new ValidationException("คุณไม่มีสิทธิ์ดำเนินการกับชุดข้อมูลนี้");
        }
        return dataset;
    }

    private static final String REPORTED_FILE_MSG =
            "ไฟล์นี้ถูกรายงาน กำลังรอการตรวจสอบจากผู้ดูแลระบบ จึงยังดูและดาวน์โหลดไม่ได้ชั่วคราว";

    private boolean hasOpenReport(String fileId) {
        return reportRepository.findByFileId(fileId).stream()
                .anyMatch(r -> r.getStatus() != ReportStatus.RESOLVED);
    }

    private static final String HIDDEN_FILE_MSG =
            "ไฟล์นี้ถูกระงับการใช้งานชั่วคราว เนื่องจากผู้ดูแลระบบตรวจพบปัญหา";

    /**
     * ตรวจสิทธิ์เข้าถึงไฟล์ (พรีวิว / ดาวน์โหลด / รายงาน) ระดับ "ไฟล์"
     * - เจ้าของเข้าถึงได้เสมอ (ต้องใช้แก้ไขไฟล์ที่ถูกระงับ)
     * - ชุดข้อมูลที่ไม่ ACTIVE ผู้อื่นเข้าไม่ได้
     * - ไฟล์ที่ถูกระงับ (hidden) ผู้ใช้ทั่วไปทำอะไรกับไฟล์ไม่ได้เลย แม้เคยได้รับอนุมัติแล้ว
     * - ไฟล์ปกติ: Public เข้าได้ / Private ต้องได้รับอนุมัติ
     */
    public void checkFileAccess(Dataset dataset, DatasetFile file, User currentUser) {
        // ไฟล์เก่า (Version ก่อนหน้า) เปิดได้เฉพาะเจ้าของชุดข้อมูล (ที่นี่) และแอดมิน (ผ่าน getFileForAdmin)
        // ผู้ใช้ทั่วไปเห็นและโหลดได้เฉพาะไฟล์ใน Version ล่าสุดเท่านั้น
        if (Boolean.TRUE.equals(file.getArchived())) {
            if (dataset.getOwnerId().equals(currentUser.getUserId())) return;
            throw new ResourceNotFoundException("ไม่พบไฟล์ที่ระบุ");
        }
        if (dataset.getOwnerId().equals(currentUser.getUserId())) return;

        if (dataset.getStatus() != DatasetStatus.ACTIVE) {
            throw new ResourceNotFoundException("ไม่พบชุดข้อมูลที่ระบุ");
        }
        if (Boolean.TRUE.equals(file.getHidden())) {
            throw new ValidationException(HIDDEN_FILE_MSG);
        }
        // ไฟล์ที่ถูกรายงานและยังไม่ปิดเคส: ปิดการดูและดาวน์โหลดทันที ระหว่างรอแอดมินตรวจสอบ
        if (hasOpenReport(file.getFileId())) {
            throw new ValidationException(REPORTED_FILE_MSG);
        }
        if (dataset.getVisibility() == Visibility.PUBLIC) return;

        if (!accessRequestRepository.existsByRequesterIdAndDatasetIdAndStatus(
                currentUser.getUserId(), dataset.getDatasetId(), RequestStatus.APPROVED)) {
            throw new ValidationException("คุณไม่มีสิทธิ์ดาวน์โหลดชุดข้อมูลนี้ กรุณาส่งคำขอเข้าถึงก่อน");
        }
    }

    private void applyFileCounts(DatasetResponse resp) {
        resp.setReportedFileCount((int) resp.getFiles().stream()
                .filter(f -> Boolean.TRUE.equals(f.getReported())).count());
        resp.setHiddenFileCount((int) resp.getFiles().stream()
                .filter(f -> Boolean.TRUE.equals(f.getHidden())).count());
    }

    private DatasetFile findOwnedFile(String datasetId, String fileId) {
        DatasetFile file = datasetFileRepository.findById(fileId)
                .orElseThrow(() -> new ResourceNotFoundException("ไม่พบไฟล์ที่ระบุ"));
        if (!file.getDatasetId().equals(datasetId)) {
            throw new ResourceNotFoundException("ไม่พบไฟล์ที่ระบุ");
        }
        return file;
    }

    /**
     * ยอดดาวน์โหลดของชุดข้อมูล = ผลรวมยอดดาวน์โหลดรายไฟล์ เฉพาะไฟล์ที่ยังใช้งานปกติ
     * ไฟล์ที่ถูกรายงาน/ระงับ/ถูกแทนที่/ถูกลบ สถิติหายไปจากยอดรวม (files ที่ส่งมาต้องไม่รวมไฟล์ archived แล้ว)
     */
    private int countDownloads(List<DatasetFile> files, Set<String> reportedFileIds, Map<String, Long> downloadedByFile) {
        return files.stream()
                .filter(f -> !Boolean.TRUE.equals(f.getHidden()) && !reportedFileIds.contains(f.getFileId()))
                .mapToInt(f -> downloadedByFile.getOrDefault(f.getFileId(), 0L).intValue())
                .sum();
    }

    /** ยอดดาวน์โหลดรวมทั้งระบบ (ตามกติกาเดียวกับ countDownloads) — ใช้ในสถิติของแอดมิน */
    public long totalCountedDownloads() {
        long total = 0;
        for (Dataset d : datasetRepository.findAll()) {
            Set<String> reported = reportRepository.findByDatasetId(d.getDatasetId()).stream()
                    .filter(r -> r.getFileId() != null && r.getStatus() != ReportStatus.RESOLVED)
                    .map(Report::getFileId)
                    .collect(Collectors.toSet());
            Map<String, Long> byFile = downloadLogRepository.findByDatasetId(d.getDatasetId()).stream()
                    .collect(Collectors.groupingBy(DownloadLog::getFileId, Collectors.counting()));
            total += countDownloads(datasetFileRepository.findByDatasetIdAndArchivedFalse(d.getDatasetId()),
                    reported, byFile);
        }
        return total;
    }

    /** package-private เพื่อให้ AdminService เรียกใช้ mapping เดียวกันได้ ไม่ต้อง duplicate โค้ด */
    DatasetResponse toResponse(Dataset d) {
        String ownerName = userRepository.findById(d.getOwnerId())
                .map(u -> u.getFirstName() + " " + u.getLastName()).orElse("(ไม่พบเจ้าของข้อมูล)");

        // ไฟล์ที่ยังมีรายงานค้างอยู่ (รายงานเก่าที่ fileId == null ถูก freeze ไม่นับ)
        Set<String> replaceableFileIds = reportRepository.findByDatasetId(d.getDatasetId()).stream()
                .filter(r -> r.getFileId() != null
                        && (r.getStatus() == ReportStatus.PENDING
                            || r.getStatus() == ReportStatus.CONFIRMED
                            || r.getStatus() == ReportStatus.REJECTED))
                .map(Report::getFileId)
                .collect(Collectors.toSet());

        Set<String> reportedFileIds = reportRepository.findByDatasetId(d.getDatasetId()).stream()
                .filter(r -> r.getFileId() != null && r.getStatus() != ReportStatus.RESOLVED)
                .map(Report::getFileId)
                .collect(Collectors.toSet());

        Map<String, Long> downloadedByFile = downloadLogRepository.findByDatasetId(d.getDatasetId()).stream()
                .collect(Collectors.groupingBy(DownloadLog::getFileId, Collectors.counting()));

        // ไม่แสดงไฟล์เก่าที่ถูกแทนที่แล้ว (archived) — เก็บไว้เป็นประวัติให้แอดมินตรวจเท่านั้น
        List<DatasetFile> files = datasetFileRepository.findByDatasetIdAndArchivedFalse(d.getDatasetId()).stream()
                .sorted(Comparator.comparing(DatasetFile::getUploadedAt))
                .toList();

        List<DatasetResponse.FileInfo> fileInfos = new ArrayList<>();
        for (DatasetFile f : files) {
            fileInfos.add(new DatasetResponse.FileInfo(
                    f.getFileId(), f.getFileName(), f.getFileSize(), f.getFileType(), f.getUploadedAt(),
                    f.getAddedInVersion() == null ? 1 : f.getAddedInVersion(),
                    Boolean.TRUE.equals(f.getHidden()), f.getHiddenAt(), reportedFileIds.contains(f.getFileId()),
                    replaceableFileIds.contains(f.getFileId()),
                    downloadedByFile.getOrDefault(f.getFileId(), 0L).intValue()));
        }

        long accessRequestCount = accessRequestRepository.findByDatasetId(d.getDatasetId()).size();
        int countedDownloads = countDownloads(files, reportedFileIds, downloadedByFile);

        DatasetResponse response = new DatasetResponse(
                d.getDatasetId(), d.getTitle(), d.getDescription(), d.getCollectionMethod(),
                d.getCategory(), d.getVisibility(), d.getStatus(), d.getUploadDate(), d.getLastEdit(),
                d.getOwnerId(), ownerName, fileInfos,
                d.getViewCount(), countedDownloads, accessRequestCount,
                0, 0, d.getAdminNote(),
                versionService.currentVersion(d.getDatasetId())
        );
        applyFileCounts(response);
        return response;
    }
}