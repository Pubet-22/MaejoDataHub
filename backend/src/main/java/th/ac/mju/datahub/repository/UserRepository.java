package th.ac.mju.datahub.repository;

import th.ac.mju.datahub.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface UserRepository extends JpaRepository<User, String> {
    Optional<User> findByEmail(String email);
    Optional<User> findByUsername(String username);
    boolean existsByEmail(String email);
    boolean existsByUsername(String username);

    /**
     * ล็อกแถวผู้ใช้ (SELECT ... FOR UPDATE) จนจบ transaction
     * ใช้เรียงคำสั่งของผู้ใช้คนเดียวกันให้ทำทีละคำสั่ง เช่น กดส่งคำขอซ้ำสองครั้งพร้อมกัน
     * เขียนเป็น SQL ตรงๆ เพราะ @Lock ของ Hibernate สร้าง "FOR UPDATE OF ..." ซึ่ง MySQL 5.7 ไม่รองรับ
     */
    @Query(value = "SELECT user_id FROM user WHERE user_id = :userId FOR UPDATE", nativeQuery = true)
    Optional<String> lockById(@Param("userId") String userId);
}
