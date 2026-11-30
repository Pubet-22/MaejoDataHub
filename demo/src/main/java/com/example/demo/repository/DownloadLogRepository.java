package com.example.demo.repository;

import com.example.demo.entity.DownloadLog;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface DownloadLogRepository extends JpaRepository<DownloadLog, String> {
    List<DownloadLog> findByDatasetId(String datasetId);
    boolean existsByFileId(String fileId);
}
