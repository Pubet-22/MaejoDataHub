package th.ac.mju.datahub.repository;

import th.ac.mju.datahub.entity.AccessRequest;
import th.ac.mju.datahub.entity.RequestStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;

public interface AccessRequestRepository extends JpaRepository<AccessRequest, String> {
    List<AccessRequest> findByRequesterId(String requesterId);
    List<AccessRequest> findByDatasetId(String datasetId);
    List<AccessRequest> findByDatasetIdIn(List<String> datasetIds);

    /** คำขอแบบแบ่งหน้า: requesterId = ของผู้ขอ, ownerId = ชุดข้อมูลของเจ้าของคนนี้, status; null = ไม่กรอง */
    @Query("SELECT a FROM AccessRequest a WHERE (:requesterId IS NULL OR a.requesterId = :requesterId) "
            + "AND (:ownerId IS NULL OR a.datasetId IN (SELECT d.datasetId FROM Dataset d WHERE d.ownerId = :ownerId)) "
            + "AND (:status IS NULL OR a.status = :status)")
    Page<AccessRequest> searchPage(@Param("requesterId") String requesterId,
                                   @Param("ownerId") String ownerId,
                                   @Param("status") RequestStatus status,
                                   Pageable pageable);
    List<AccessRequest> findByRequesterIdAndDatasetIdAndStatus(
            String requesterId, String datasetId, RequestStatus status);
    boolean existsByPreviousRequestId(String previousRequestId);
    boolean existsByRequesterIdAndDatasetIdAndStatus(
            String requesterId, String datasetId, RequestStatus status);

    /**
     * เปลี่ยนสถานะคำขอที่ยัง PENDING อยู่ในคำสั่งเดียว (atomic)
     * คืน 0 ถ้าคำขอถูกดำเนินการไปแล้ว (เช่น เจ้าของกดอนุมัติซ้ำสองครั้งพร้อมกัน)
     */
    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("UPDATE AccessRequest a SET a.status = :to, a.responseDate = :now, a.rejectReason = :rejectReason "
            + "WHERE a.accessRequestId = :id AND a.status = th.ac.mju.datahub.entity.RequestStatus.PENDING")
    int decidePending(@Param("id") String id, @Param("to") RequestStatus to,
                      @Param("now") LocalDateTime now, @Param("rejectReason") String rejectReason);
}
