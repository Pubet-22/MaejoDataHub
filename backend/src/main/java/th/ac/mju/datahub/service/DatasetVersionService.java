package th.ac.mju.datahub.service;

import th.ac.mju.datahub.dto.response.VersionResponse;
import th.ac.mju.datahub.entity.*;
import th.ac.mju.datahub.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * จัดการ Version ของชุดข้อมูล (File Versioning)
 * - อัปโหลดครั้งแรก = Version 1
 * - ทุกครั้งที่เจ้าของเพิ่มไฟล์ / แทนที่ไฟล์ / ลบไฟล์ = Version ถัดไปทันที
 * - ไฟล์ที่ถูกนำออกไม่ถูกลบจริง แต่ถูกเก็บเป็นประวัติ (archived) ให้เจ้าของและแอดมินเปิดย้อนหลังได้
 */
@Service
@RequiredArgsConstructor
public class DatasetVersionService {

    private final DatasetVersionRepository versionRepository;
    private final DatasetFileRepository datasetFileRepository;
    private final UserRepository userRepository;

    /** Version ที่ใช้งานอยู่ (เลขสูงสุด) — ชุดข้อมูลเก่าที่ยังไม่มีประวัติถือเป็น Version 1 */
    public int currentVersion(String datasetId) {
        return versionRepository.findFirstByDatasetIdOrderByVersionNumberDesc(datasetId)
                .map(DatasetVersion::getVersionNumber).orElse(1);
    }

    /** สร้าง Version ถัดไปของชุดข้อมูล แล้วคืนแถว Version นั้น (ผู้เรียกนำเลขไปใส่ในไฟล์ที่เปลี่ยน) */
    @Transactional
    public DatasetVersion record(Dataset dataset, String userId, VersionChangeType type, String note) {
        if (type != VersionChangeType.INITIAL) {
            ensureBackfilled(dataset);
        }
        int next = versionRepository.findFirstByDatasetIdOrderByVersionNumberDesc(dataset.getDatasetId())
                .map(v -> v.getVersionNumber() + 1).orElse(1);

        DatasetVersion v = new DatasetVersion();
        v.setDatasetId(dataset.getDatasetId());
        v.setVersionNumber(next);
        v.setChangeType(type);
        v.setCreatedBy(userId);
        v.setNote(note);
        return versionRepository.save(v);
    }

    /**
     * ชุดข้อมูลที่สร้างก่อนมีระบบ Version: สร้าง Version 1 ให้ (วันที่ = วันที่อัปโหลด)
     * และถ้าเคยมีไฟล์ที่ถูกแทนที่ (archived) ไว้ จะสร้าง Version ต่อท้ายตามลำดับเวลาที่แทนที่
     * ไฟล์ที่เพิ่มด้วยปุ่ม "เพิ่มไฟล์" ก่อนมีระบบนี้นับรวมเป็น Version 1 (ไม่มีข้อมูลเวลาแยก)
     */
    @Transactional
    public void ensureBackfilled(Dataset dataset) {
        String datasetId = dataset.getDatasetId();
        if (versionRepository.existsByDatasetId(datasetId)) return;

        DatasetVersion first = new DatasetVersion();
        first.setDatasetId(datasetId);
        first.setVersionNumber(1);
        first.setChangeType(VersionChangeType.INITIAL);
        first.setCreatedBy(dataset.getOwnerId());
        first.setCreatedAt(dataset.getUploadDate());
        versionRepository.save(first);

        List<DatasetFile> legacy = datasetFileRepository.findByDatasetId(datasetId).stream()
                .filter(f -> Boolean.TRUE.equals(f.getArchived()) && f.getRemovedInVersion() == null)
                .sorted(Comparator.comparing(DatasetFile::getArchivedAt,
                        Comparator.nullsLast(Comparator.naturalOrder())))
                .toList();

        int n = 1;
        for (DatasetFile old : legacy) {
            n++;
            final int number = n;

            DatasetVersion v = new DatasetVersion();
            v.setDatasetId(datasetId);
            v.setVersionNumber(number);
            v.setChangeType(VersionChangeType.REPLACE);
            v.setCreatedBy(dataset.getOwnerId());
            v.setCreatedAt(old.getArchivedAt());
            v.setNote("แทนที่ไฟล์ " + old.getFileName() + " (ก่อนเริ่มใช้ระบบ Version)");
            versionRepository.save(v);

            old.setRemovedInVersion(number);
            datasetFileRepository.save(old);

            if (old.getReplacedByFileId() != null) {
                datasetFileRepository.findById(old.getReplacedByFileId()).ifPresent(replacement -> {
                    replacement.setAddedInVersion(number);
                    datasetFileRepository.save(replacement);
                });
            }
        }
    }

    /** ประวัติ Version ทั้งหมดของชุดข้อมูล (ใหม่สุดก่อน) พร้อมไฟล์ที่เพิ่ม/นำออกในแต่ละ Version */
    @Transactional
    public List<VersionResponse> history(Dataset dataset) {
        ensureBackfilled(dataset);

        List<DatasetVersion> versions = versionRepository.findByDatasetIdOrderByVersionNumberDesc(dataset.getDatasetId());
        int latest = versions.isEmpty() ? 1 : versions.get(0).getVersionNumber();

        List<DatasetFile> files = datasetFileRepository.findByDatasetId(dataset.getDatasetId()).stream()
                .sorted(Comparator.comparing(DatasetFile::getUploadedAt))
                .toList();

        Map<String, String> names = new HashMap<>();
        List<VersionResponse> result = new ArrayList<>();

        for (DatasetVersion v : versions) {
            int number = v.getVersionNumber();
            List<VersionResponse.VersionFile> changed = new ArrayList<>();
            int added = 0;
            int removed = 0;

            for (DatasetFile f : files) {
                int addedIn = f.getAddedInVersion() == null ? 1 : f.getAddedInVersion();
                if (addedIn == number) {
                    changed.add(toVersionFile(f, "ADDED"));
                    added++;
                }
            }
            for (DatasetFile f : files) {
                if (f.getRemovedInVersion() != null && f.getRemovedInVersion() == number) {
                    changed.add(toVersionFile(f, "REMOVED"));
                    removed++;
                }
            }

            String createdByName = names.computeIfAbsent(String.valueOf(v.getCreatedBy()), id ->
                    userRepository.findById(id)
                            .map(u -> u.getFirstName() + " " + u.getLastName())
                            .orElse("(ไม่พบผู้ใช้)"));

            result.add(new VersionResponse(
                    v.getVersionId(), number, v.getChangeType().name(), createdByName,
                    v.getCreatedAt(), v.getNote(), number == latest, added, removed, changed));
        }
        return result;
    }

    @Transactional
    public void deleteAllOf(String datasetId) {
        versionRepository.deleteAll(versionRepository.findByDatasetId(datasetId));
    }

    private VersionResponse.VersionFile toVersionFile(DatasetFile f, String action) {
        return new VersionResponse.VersionFile(
                f.getFileId(), f.getFileName(), f.getFileSize(), f.getFileType(), action);
    }
}
