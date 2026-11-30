package th.ac.mju.datahub.repository;

import th.ac.mju.datahub.entity.DatasetVersion;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface DatasetVersionRepository extends JpaRepository<DatasetVersion, String> {
    List<DatasetVersion> findByDatasetIdOrderByVersionNumberDesc(String datasetId);
    List<DatasetVersion> findByDatasetId(String datasetId);
    Optional<DatasetVersion> findFirstByDatasetIdOrderByVersionNumberDesc(String datasetId);
    boolean existsByDatasetId(String datasetId);
}
