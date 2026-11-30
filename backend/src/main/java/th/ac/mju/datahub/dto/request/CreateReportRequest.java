package th.ac.mju.datahub.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class CreateReportRequest {

    @NotBlank(message = "กรุณาระบุไฟล์ที่ต้องการรายงาน")
    private String fileId;

    @NotBlank(message = "กรุณาระบุเหตุผลในการรายงาน")
    @Size(max = 500, message = "เหตุผลต้องไม่เกิน 500 ตัวอักษร")
    private String reason;
}