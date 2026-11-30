package th.ac.mju.datahub.dto.request;

import th.ac.mju.datahub.entity.DatasetStatus;
import th.ac.mju.datahub.entity.Visibility;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class AdminEditDatasetRequest {
    private Visibility visibility;
    private DatasetStatus status;

    @NotBlank(message = "กรุณาระบุเหตุผลในการดำเนินการ เพื่อแจ้งให้เจ้าของข้อมูลทราบ")
    @Size(max = 500, message = "เหตุผลต้องไม่เกิน 500 ตัวอักษร")
    private String reason;
}