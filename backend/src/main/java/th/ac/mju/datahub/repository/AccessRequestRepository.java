package th.ac.mju.datahub.repository;

import th.ac.mju.datahub.entity.AccessRequest;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface AccessRequestRepository extends JpaRepository<AccessRequest, String> {
    List<AccessRequest> findByRequesterId(String requesterId);
    List<AccessRequest> findByDatasetId(String datasetId);
    List<AccessRequest> findByDatasetIdIn(List<String> datasetIds);
    List<AccessRequest> findByRequesterIdAndDatasetIdAndStatus(
            String requesterId, String datasetId, th.ac.mju.datahub.entity.RequestStatus status);
    boolean existsByPreviousRequestId(String previousRequestId);
    boolean existsByRequesterIdAndDatasetIdAndStatus(
            String requesterId, String datasetId, th.ac.mju.datahub.entity.RequestStatus status);
}