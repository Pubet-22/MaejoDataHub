package th.ac.mju.datahub.repository;

import th.ac.mju.datahub.entity.DataOwner;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DataOwnerRepository extends JpaRepository<DataOwner, String> {
}