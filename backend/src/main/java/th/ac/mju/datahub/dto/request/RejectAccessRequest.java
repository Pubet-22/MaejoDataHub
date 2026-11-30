package th.ac.mju.datahub.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class RejectAccessRequest {

    @NotBlank(message = "กรุณาระบุเหตุผลในการปฏิเสธ")
    @Size(max = 255, message = "เหตุผลต้องไม่เกิน 255 ตัวอักษร")
    private String rejectReason;
}