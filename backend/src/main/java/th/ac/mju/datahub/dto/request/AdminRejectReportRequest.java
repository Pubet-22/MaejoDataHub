package th.ac.mju.datahub.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class AdminRejectReportRequest {
    @NotBlank(message = "กรุณาระบุเหตุผลที่ไม่ผ่านการตรวจสอบ")
    @Size(max = 500, message = "เหตุผลต้องไม่เกิน 500 ตัวอักษร")
    private String feedback;
}