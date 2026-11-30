package th.ac.mju.datahub.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Entity
@Table(name = "system_log")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class SystemLog {

    @Id
    @Column(name = "system_log_id", length = 50)
    private String systemLogId;

    @Column(name = "action", length = 100, nullable = false)
    private String action;

    @Column(name = "description", columnDefinition = "TEXT")
    private String description;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    // FK -> User.userId (ผู้ที่ทำกิจกรรมนั้น)
    @Column(name = "user_id", length = 50, nullable = false)
    private String userId;

    @PrePersist
    protected void onCreate() {
        this.createdAt = LocalDateTime.now();
        if (this.systemLogId == null) {
            // UUID แทน currentTimeMillis: คำขอที่เข้ามาพร้อมกันใน millisecond เดียวกันจะไม่ชน primary key
            this.systemLogId = "L" + java.util.UUID.randomUUID().toString().replace("-", "");
        }
    }
}