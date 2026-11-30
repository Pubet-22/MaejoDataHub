package th.ac.mju.datahub.dto.response;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class SystemLogResponse {
    private String systemLogId;
    private String actorId;
    private String actorName;
    private String action;
    private String description;
    private LocalDateTime createdAt;
}