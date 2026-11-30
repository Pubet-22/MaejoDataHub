package th.ac.mju.datahub.repository;

import th.ac.mju.datahub.entity.Dataset;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;

public interface DatasetRepository extends JpaRepository<Dataset, String> {
    List<Dataset> findByOwnerId(String ownerId);
    List<Dataset> findByTitleContainingIgnoreCase(String keyword);

    @Query("SELECT DISTINCT d.category FROM Dataset d WHERE d.category IS NOT NULL AND d.category <> ''")
    List<String> findDistinctCategories();
}