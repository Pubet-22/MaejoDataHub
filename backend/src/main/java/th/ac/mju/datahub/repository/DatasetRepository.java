package th.ac.mju.datahub.repository;

import th.ac.mju.datahub.entity.Dataset;
import th.ac.mju.datahub.entity.Visibility;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

public interface DatasetRepository extends JpaRepository<Dataset, String> {
    List<Dataset> findByOwnerId(String ownerId);
    List<Dataset> findByTitleContainingIgnoreCase(String keyword);

    /**
     * ค้นหาชุดข้อมูลแบบแบ่งหน้าในฐานข้อมูล — พารามิเตอร์ที่เป็น null คือไม่กรองข้อนั้น
     * keyword ต้องผ่าน Paging.likeKeyword มาแล้ว (ตัวเล็ก + escape + มี % ครอบ)
     */
    @Query("SELECT d FROM Dataset d WHERE (:ownerId IS NULL OR d.ownerId = :ownerId) "
            + "AND (:activeOnly = false OR d.status = th.ac.mju.datahub.entity.DatasetStatus.ACTIVE) "
            + "AND (:keyword IS NULL OR LOWER(d.title) LIKE :keyword ESCAPE '!') "
            + "AND (:category IS NULL OR LOWER(d.category) = LOWER(:category)) "
            + "AND (:visibility IS NULL OR d.visibility = :visibility)")
    Page<Dataset> searchPage(@Param("ownerId") String ownerId,
                             @Param("activeOnly") boolean activeOnly,
                             @Param("keyword") String keyword,
                             @Param("category") String category,
                             @Param("visibility") Visibility visibility,
                             Pageable pageable);

    @Query("SELECT DISTINCT d.category FROM Dataset d WHERE d.category IS NOT NULL AND d.category <> ''")
    List<String> findDistinctCategories();

    /** +1 ยอดเข้าชมในฐานข้อมูลโดยตรง ไม่เขียนทับคอลัมน์อื่นและไม่ทำให้ยอดหายเมื่อเปิดพร้อมกัน */
    @Transactional
    @Modifying
    @Query("UPDATE Dataset d SET d.viewCount = d.viewCount + 1 WHERE d.datasetId = :id")
    int incrementViewCount(@Param("id") String id);
}
