package th.ac.mju.datahub.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class RequestAccessRequest {

    @NotBlank(message = "กรุณาระบุรหัสชุดข้อมูล")
    private String datasetId;

    @NotBlank(message = "กรุณาระบุเหตุผลในการขอใช้งาน")
    @Size(max = 100, message = "เหตุผลต้องไม่เกิน 100 ตัวอักษร")
    private String reason;
}