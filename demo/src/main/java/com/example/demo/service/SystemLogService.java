package com.example.demo.service;

import com.example.demo.entity.SystemLog;
import com.example.demo.repository.SystemLogRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class SystemLogService {

    private final SystemLogRepository systemLogRepository;

    public void log(String userId, String action, String description) {
        SystemLog log = new SystemLog();
        log.setUserId(userId);
        log.setAction(action);
        log.setDescription(description);
        systemLogRepository.save(log);
    }
}