package th.ac.mju.datahub.repository;

import th.ac.mju.datahub.entity.Admin;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AdminRepository extends JpaRepository<Admin, String> {
    
}