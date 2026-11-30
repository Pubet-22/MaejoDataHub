package th.ac.mju.datahub.dto.request;

import th.ac.mju.datahub.entity.Visibility;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class UploadDatasetRequest {

    @NotBlank(message = "กรุณากรอกหัวข้อ")
    @Size(min = 10, max = 50, message = "หัวข้อต้องมีความยาว 10-50 ตัวอักษร")
    private String title;

    @NotBlank(message = "กรุณากรอกคำอธิบาย")
    @Size(max = 500, message = "คำอธิบายต้องไม่เกิน 500 ตัวอักษร")
    private String description;

    private String collectionMethod;

    private String category;

    @NotNull(message = "กรุณาเลือกสิทธิ์การเข้าถึงข้อมูล")
    private Visibility visibility;
}