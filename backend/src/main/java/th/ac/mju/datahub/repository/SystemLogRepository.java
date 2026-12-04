package th.ac.mju.datahub.repository;

import th.ac.mju.datahub.entity.SystemLog;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;

public interface SystemLogRepository extends JpaRepository<SystemLog, String> {
    List<SystemLog> findByUserId(String userId);

    /** Log แบบแบ่งหน้า: from (รวม) ถึง to (ไม่รวม); keyword ผ่าน Paging.likeKeyword มาแล้ว; null = ไม่กรอง */
    @Query("SELECT l FROM SystemLog l WHERE (:from IS NULL OR l.createdAt >= :from) "
            + "AND (:to IS NULL OR l.createdAt < :to) "
            + "AND (:keyword IS NULL OR LOWER(l.action) LIKE :keyword ESCAPE '!' "
            + "OR LOWER(l.description) LIKE :keyword ESCAPE '!' "
            + "OR LOWER(l.userId) LIKE :keyword ESCAPE '!')")
    Page<SystemLog> searchPage(@Param("from") LocalDateTime from,
                               @Param("to") LocalDateTime to,
                               @Param("keyword") String keyword,
                               Pageable pageable);
}
