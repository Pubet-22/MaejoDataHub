package th.ac.mju.datahub.dto.response;

import th.ac.mju.datahub.entity.RequestStatus;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class AccessRequestResponse {
    private String accessRequestId;
    private String datasetId;
    private String datasetTitle;
    private String requesterId;
    private String requesterName;
    private RequestStatus status;
    private String reason;
    private LocalDateTime requestDate;
    private LocalDateTime responseDate;
    private String rejectReason;
    private String attachmentFileName;
    private String previousRequestId;   // คำขอเดิมที่ถูกปฏิเสธ (ถ้าเป็นคำขอที่ส่งใหม่)
    private Boolean resent;             // คำขอที่ถูกปฏิเสธนี้ถูกส่งใหม่ไปแล้วหรือยัง
}