package th.ac.mju.datahub.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class UpdateProfileRequest {

    @NotBlank(message = "กรุณากรอกชื่อ")
    @Pattern(regexp = "^[a-zA-Zก-๙]+$", message = "ชื่อต้องเป็นตัวอักษรไทยหรืออังกฤษเท่านั้น ห้ามมีช่องว่าง")
    @Size(max = 100)
    private String firstName;

    @NotBlank(message = "กรุณากรอกนามสกุล")
    @Pattern(regexp = "^[a-zA-Zก-๙]+$", message = "นามสกุลต้องเป็นตัวอักษรไทยหรืออังกฤษเท่านั้น ห้ามมีช่องว่าง")
    @Size(max = 100)
    private String lastName;

    @NotBlank(message = "กรุณาเลือกตำแหน่ง")
    private String position;

    @NotBlank(message = "กรุณาเลือกคณะ")
    private String faculty;

    @NotBlank(message = "กรุณาเลือกสาขา")
    private String departments;

    @Size(max = 20, message = "เบอร์โทรศัพท์ยาวเกินไป")
    private String phone;

    @Size(max = 500, message = "ข้อมูลติดต่อยาวเกินไป")
    private String contactInfo;
}