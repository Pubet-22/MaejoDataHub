package th.ac.mju.datahub.repository;

import th.ac.mju.datahub.entity.SystemLog;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface SystemLogRepository extends JpaRepository<SystemLog, String> {
    List<SystemLog> findByUserId(String userId);
}