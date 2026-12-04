package th.ac.mju.datahub.repository;

import th.ac.mju.datahub.entity.AccessRequest;
import th.ac.mju.datahub.entity.RequestStatus;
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
