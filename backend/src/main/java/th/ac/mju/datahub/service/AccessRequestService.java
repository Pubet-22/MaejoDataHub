package th.ac.mju.datahub.service;

import th.ac.mju.datahub.dto.request.RejectAccessRequest;
import th.ac.mju.datahub.dto.response.AccessRequestResponse;
import th.ac.mju.datahub.entity.*;
import th.ac.mju.datahub.exception.ResourceNotFoundException;
import th.ac.mju.datahub.exception.ValidationException;
import th.ac.mju.datahub.repository.*;
import th.ac.mju.datahub.util.FileStorageUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.List;

@Service
@RequiredArgsConstructor
public class AccessRequestService {

    private final AccessRequestRepository accessRequestRepository;
    private final DatasetRepository datasetRepository;
    private final UserRepository userRepository;
    private final DataOwnerRepository dataOwnerRepository;
    private final DatasetFileRepository datasetFileRepository;
    private final FileStorageUtil fileStorageUtil;
    private final SystemLogService systemLogService;

    public AccessRequestResponse requestAccess(String datasetId, String reason, MultipartFile file, User currentUser) {

        if (currentUser.getRole() != Role.USER) {
            throw new ValidationException("เฉพาะผู้ใช้ข้อมูลทั่วไปเท่านั้นที่สามารถขอสิทธิ์เข้าถึงข้อมูลได้");
        }
        if (reason == null || reason.isBlank()) {
            throw new ValidationException("กรุณาระบุเหตุผลในการขอใช้งาน");
        }
        if (reason.trim().length() > 100) {
            throw new ValidationException("เหตุผลต้องไม่เกิน 100 ตัวอักษร");
        }

        Dataset dataset = datasetRepository.findById(datasetId)
                .orElseThrow(() -> new ResourceNotFoundException("ไม่พบชุดข้อมูลที่ระบุ"));

        assertCanRequest(dataset, currentUser);

        AccessRequest accessRequest = new AccessRequest();
        accessRequest.setDatasetId(dataset.getDatasetId());
        accessRequest.setRequesterId(currentUser.getUserId());
        accessRequest.setReason(reason.trim());
        accessRequest.setStatus(RequestStatus.PENDING);
        AccessRequest saved = accessRequestRepository.save(accessRequest);

        if (file != null && !file.isEmpty()) {
            String storedPath = fileStorageUtil.store(file, saved.getAccessRequestId());
            saved.setAttachmentFileName(file.getOriginalFilename());
            saved.setAttachmentFilePath(storedPath);
            saved = accessRequestRepository.save(saved);
        }

        // total_requests (นับผู้ขอแบบ distinct ต่อ dataset) อัปเดตโดย DB trigger — ดู db/access_request_trigger.sql

        systemLogService.log(currentUser.getUserId(), "Request Access",
                "ขอสิทธิ์เข้าถึงชุดข้อมูล " + dataset.getTitle());

        return toResponse(saved);
    }

    /** คำขอของฉัน — เก็บประวัติครบทุกสถานะ (อนุมัติ/ปฏิเสธ/รอพิจารณา) และไม่จำกัดจำนวน */
    public List<AccessRequestResponse> listMyRequests(User currentUser, String statusFilter) {
        List<AccessRequest> all = accessRequestRepository.findByRequesterId(currentUser.getUserId());
        return filterSortLimit(all, statusFilter);
    }

    /**
     * ส่งคำขอใหม่หลังถูกปฏิเสธ — "สร้างแถวใหม่" (previousRequestId ชี้ไปคำขอเดิม)
     * แถวเดิมที่ถูกปฏิเสธถูกล็อกถาวร ไม่แก้ไขอีก (เก็บประวัติการปฏิเสธครบทุกครั้ง)
     * ถ้าไม่แนบไฟล์ใหม่ จะอ้างอิงไฟล์แนบเดิมของคำขอที่ถูกปฏิเสธ (ใช้ไฟล์เดียวกัน ไม่ copy)
     */
    public AccessRequestResponse resendRequest(String accessRequestId, String reason, MultipartFile file, User currentUser) {
        AccessRequest previous = accessRequestRepository.findById(accessRequestId)
            .orElseThrow(() -> new ResourceNotFoundException("ไม่พบคำขอที่ระบุ"));

        if (!previous.getRequesterId().equals(currentUser.getUserId())) {
            throw new ValidationException("คุณไม่มีสิทธิ์ดำเนินการกับคำขอนี้");
        }
        if (previous.getStatus() != RequestStatus.REJECTED) {
            throw new ValidationException("ส่งคำขอใหม่ได้เฉพาะคำขอที่ถูกปฏิเสธเท่านั้น");
        }
        if (accessRequestRepository.existsByPreviousRequestId(previous.getAccessRequestId())) {
            throw new ValidationException("คำขอนี้ถูกส่งใหม่ไปแล้ว");
        }

        Dataset dataset = datasetRepository.findById(previous.getDatasetId())
            .orElseThrow(() -> new ResourceNotFoundException("ไม่พบชุดข้อมูลที่เกี่ยวข้อง"));
        assertCanRequest(dataset, currentUser);

        String newReason = previous.getReason();
        if (reason != null && !reason.isBlank()) {
            if (reason.trim().length() > 100) {
                throw new ValidationException("เหตุผลต้องไม่เกิน 100 ตัวอักษร");
            }
            newReason = reason.trim();
        }

        AccessRequest next = new AccessRequest();
        next.setDatasetId(previous.getDatasetId());
        next.setRequesterId(currentUser.getUserId());
        next.setReason(newReason);
        next.setStatus(RequestStatus.PENDING);
        next.setPreviousRequestId(previous.getAccessRequestId());
        next.setAttachmentFileName(previous.getAttachmentFileName());
        next.setAttachmentFilePath(previous.getAttachmentFilePath());
        AccessRequest saved = accessRequestRepository.save(next);

        if (file != null && !file.isEmpty()) {
            // ไม่ลบไฟล์แนบเดิม — แถวเดิมที่ถูกล็อกยังอ้างอิงอยู่
            String storedPath = fileStorageUtil.store(file, saved.getAccessRequestId());
            saved.setAttachmentFileName(file.getOriginalFilename());
            saved.setAttachmentFilePath(storedPath);
            saved = accessRequestRepository.save(saved);
        }

        systemLogService.log(currentUser.getUserId(), "Resend Access Request",
            "ส่งคำขอเข้าถึงข้อมูลใหม่อีกครั้งสำหรับชุดข้อมูล " + dataset.getTitle()
                + " (ต่อจากคำขอ " + previous.getAccessRequestId() + ")");

        return toResponse(saved);
    }

    /** เจ้าของข้อมูล — แสดงคำขอทุกสถานะ รวมประวัติที่อนุมัติ/ปฏิเสธแล้ว */
    public List<AccessRequestResponse> listRequestsForOwner(User currentUser, String statusFilter) {
        if (currentUser.getRole() != Role.DATA_OWNER) {
            throw new ValidationException("เฉพาะเจ้าของข้อมูลเท่านั้นที่เข้าถึงส่วนนี้ได้");
        }
        List<String> myDatasetIds = datasetRepository.findByOwnerId(currentUser.getUserId())
                .stream().map(Dataset::getDatasetId).toList();

        if (myDatasetIds.isEmpty()) {
            return List.of();
        }
        List<AccessRequest> all = accessRequestRepository.findByDatasetIdIn(myDatasetIds);
        return filterSortLimit(all, statusFilter);
    }

    public AccessRequestResponse approve(String accessRequestId, User currentUser) {
        AccessRequest request = getOwnedPendingRequest(accessRequestId, currentUser);

        request.setStatus(RequestStatus.APPROVED);
        request.setResponseDate(LocalDateTime.now());
        AccessRequest saved = accessRequestRepository.save(request);

        dataOwnerRepository.findById(currentUser.getUserId()).ifPresent(owner -> {
            owner.setTotalApprove(owner.getTotalApprove() + 1);
            dataOwnerRepository.save(owner);
        });

        systemLogService.log(currentUser.getUserId(), "Approve Data Access",
                "อนุมัติคำขอ " + accessRequestId);

        return toResponse(saved);
    }

    public AccessRequestResponse reject(String accessRequestId, RejectAccessRequest body, User currentUser) {
        AccessRequest request = getOwnedPendingRequest(accessRequestId, currentUser);

        request.setStatus(RequestStatus.REJECTED);
        request.setRejectReason(body.getRejectReason());
        request.setResponseDate(LocalDateTime.now());
        AccessRequest saved = accessRequestRepository.save(request);

        dataOwnerRepository.findById(currentUser.getUserId()).ifPresent(owner -> {
            owner.setRejectedRequests(owner.getRejectedRequests() + 1);
            dataOwnerRepository.save(owner);
        });

        systemLogService.log(currentUser.getUserId(), "Reject Data Access",
                "ปฏิเสธคำขอ " + accessRequestId + " เหตุผล: " + body.getRejectReason());

        return toResponse(saved);
    }

    /** ตรวจสอบสิทธิ์แล้วคืน entity ให้ controller อ่านไฟล์แนบ — เจ้าของชุดข้อมูล และ "ผู้ยื่นคำขอ" (ดูไฟล์ของตนเอง) */
    public AccessRequest getForAttachment(String accessRequestId, User currentUser) {
        AccessRequest request = accessRequestRepository.findById(accessRequestId)
                .orElseThrow(() -> new ResourceNotFoundException("ไม่พบคำขอที่ระบุ"));

        boolean isDatasetOwner = datasetRepository.findById(request.getDatasetId())
                .map(d -> d.getOwnerId().equals(currentUser.getUserId())).orElse(false);

        boolean isRequester = request.getRequesterId().equals(currentUser.getUserId());

        if (!isDatasetOwner && !isRequester) {
            throw new ValidationException("เฉพาะเจ้าของข้อมูลและผู้ยื่นคำขอเท่านั้นที่ดูไฟล์แนบของคำขอได้");
        }
        return request;
    }

    // --- helpers ---

    /** เงื่อนไขที่ต้องผ่านทั้งตอนขอครั้งแรกและตอนส่งใหม่ */
    private void assertCanRequest(Dataset dataset, User currentUser) {
        if (dataset.getVisibility() != Visibility.PRIVATE) {
            throw new ValidationException("ชุดข้อมูลนี้เป็นข้อมูลสาธารณะ ไม่จำเป็นต้องขอสิทธิ์เข้าถึง");
        }
        if (dataset.getOwnerId().equals(currentUser.getUserId())) {
            throw new ValidationException("ไม่สามารถขอสิทธิ์เข้าถึงชุดข้อมูลของตนเองได้");
        }
        if (dataset.getStatus() != DatasetStatus.ACTIVE) {
            throw new ResourceNotFoundException("ไม่พบชุดข้อมูลที่ระบุ");
        }

        // ขอสิทธิ์ใหม่ไม่ได้ถ้าไฟล์ทั้งหมดถูกระงับ (แอดมินยืนยันแล้วว่ามีปัญหา)
        boolean hasVisibleFile = datasetFileRepository.findByDatasetIdAndArchivedFalse(dataset.getDatasetId()).stream()
                .anyMatch(f -> !Boolean.TRUE.equals(f.getHidden()));
        if (!hasVisibleFile) {
            throw new ValidationException(
                    "ไฟล์ในชุดข้อมูลนี้ถูกระงับการใช้งานชั่วคราวเนื่องจากผู้ดูแลระบบตรวจพบปัญหา จึงยังส่งคำขอสิทธิ์ไม่ได้");
        }

        if (accessRequestRepository.existsByRequesterIdAndDatasetIdAndStatus(
                currentUser.getUserId(), dataset.getDatasetId(), RequestStatus.PENDING)) {
            throw new ValidationException("คุณมีคำขอที่รอการพิจารณาอยู่แล้วสำหรับชุดข้อมูลนี้");
        }
        // มีสิทธิ์อยู่แล้ว ไม่ต้องขอซ้ำ (กันนับผู้ขอซ้ำ)
        if (accessRequestRepository.existsByRequesterIdAndDatasetIdAndStatus(
                currentUser.getUserId(), dataset.getDatasetId(), RequestStatus.APPROVED)) {
            throw new ValidationException("คุณได้รับสิทธิ์เข้าถึงชุดข้อมูลนี้แล้ว");
        }
    }

    private AccessRequest getOwnedPendingRequest(String accessRequestId, User currentUser) {
        if (currentUser.getRole() != Role.DATA_OWNER) {
            throw new ValidationException("เฉพาะเจ้าของข้อมูลเท่านั้นที่ดำเนินการนี้ได้");
        }

        AccessRequest request = accessRequestRepository.findById(accessRequestId)
                .orElseThrow(() -> new ResourceNotFoundException("ไม่พบคำขอที่ระบุ"));

        Dataset dataset = datasetRepository.findById(request.getDatasetId())
                .orElseThrow(() -> new ResourceNotFoundException("ไม่พบชุดข้อมูลที่เกี่ยวข้อง"));

        if (!dataset.getOwnerId().equals(currentUser.getUserId())) {
            throw new ValidationException("คุณไม่มีสิทธิ์ดำเนินการคำขอนี้");
        }
        if (request.getStatus() != RequestStatus.PENDING) {
            throw new ValidationException("คำขอนี้ถูกดำเนินการไปแล้ว");
        }
        return request;
    }

    private List<AccessRequestResponse> filterSortLimit(List<AccessRequest> all, String statusFilter) {
        List<AccessRequest> filtered = (statusFilter == null || statusFilter.isBlank())
                ? all
                : all.stream().filter(r -> r.getStatus().name().equalsIgnoreCase(statusFilter)).toList();

        List<AccessRequest> sorted = filtered.stream()
                .sorted(Comparator.comparing(AccessRequest::getRequestDate).reversed())
                .toList();

        // แสดงทั้งหมด ไม่จำกัด 5 รายการ
        return sorted.stream().map(this::toResponse).toList();
    }

    private AccessRequestResponse toResponse(AccessRequest ar) {
        String datasetTitle = datasetRepository.findById(ar.getDatasetId())
                .map(Dataset::getTitle).orElse("(ไม่พบชุดข้อมูล)");
        String requesterName = userRepository.findById(ar.getRequesterId())
                .map(u -> u.getFirstName() + " " + u.getLastName()).orElse("(ไม่พบผู้ใช้)");

        return new AccessRequestResponse(
                ar.getAccessRequestId(), ar.getDatasetId(), datasetTitle,
                ar.getRequesterId(), requesterName, ar.getStatus(), ar.getReason(),
                ar.getRequestDate(), ar.getResponseDate(), ar.getRejectReason(),
                ar.getAttachmentFileName(),
                ar.getPreviousRequestId(),
                ar.getStatus() == RequestStatus.REJECTED
                        && accessRequestRepository.existsByPreviousRequestId(ar.getAccessRequestId())
        );
    }
}