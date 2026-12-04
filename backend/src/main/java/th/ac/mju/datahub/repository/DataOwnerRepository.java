package th.ac.mju.datahub.repository;

import th.ac.mju.datahub.entity.DataOwner;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface DataOwnerRepository extends JpaRepository<DataOwner, String> {

    /** +1 ในฐานข้อมูลโดยตรง (ไม่อ่านค่ามาบวกใน Java) กันยอดหายเมื่ออนุมัติพร้อมกัน */
    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("UPDATE DataOwner o SET o.totalApprove = o.totalApprove + 1 WHERE o.userId = :userId")
    int incrementTotalApprove(@Param("userId") String userId);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("UPDATE DataOwner o SET o.rejectedRequests = o.rejectedRequests + 1 WHERE o.userId = :userId")
    int incrementRejectedRequests(@Param("userId") String userId);
}
