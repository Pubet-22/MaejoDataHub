package th.ac.mju.datahub.repository;

import th.ac.mju.datahub.entity.Dataset;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

public interface DatasetRepository extends JpaRepository<Dataset, String> {
    List<Dataset> findByOwnerId(String ownerId);
    List<Dataset> findByTitleContainingIgnoreCase(String keyword);

    @Query("SELECT DISTINCT d.category FROM Dataset d WHERE d.category IS NOT NULL AND d.category <> ''")
    List<String> findDistinctCategories();

    /** +1 ยอดเข้าชมในฐานข้อมูลโดยตรง ไม่เขียนทับคอลัมน์อื่นและไม่ทำให้ยอดหายเมื่อเปิดพร้อมกัน */
    @Transactional
    @Modifying
    @Query("UPDATE Dataset d SET d.viewCount = d.viewCount + 1 WHERE d.datasetId = :id")
    int incrementViewCount(@Param("id") String id);
}
