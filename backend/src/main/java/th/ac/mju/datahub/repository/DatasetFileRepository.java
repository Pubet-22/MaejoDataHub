package th.ac.mju.datahub.repository;

import th.ac.mju.datahub.entity.DatasetFile;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface DatasetFileRepository extends JpaRepository<DatasetFile, String> {
    List<DatasetFile> findByDatasetId(String datasetId);
    /** ไฟล์ที่ยังใช้งานอยู่ (ไม่รวมไฟล์เก่าที่ถูกแทนที่แล้ว) */
    List<DatasetFile> findByDatasetIdAndArchivedFalse(String datasetId);
}