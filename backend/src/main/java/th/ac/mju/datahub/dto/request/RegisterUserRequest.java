package th.ac.mju.datahub.dto.request;

import jakarta.validation.constraints.*;
import lombok.Data;

@Data
public class RegisterUserRequest {

    @NotBlank(message = "กรุณากรอกชื่อ")
    @Pattern(regexp = "^[a-zA-Zก-๙]+$", message = "ชื่อต้องเป็นตัวอักษรไทยหรืออังกฤษเท่านั้น ห้ามมีช่องว่าง")
    @Size(max = 100, message = "ชื่อต้องไม่เกิน 100 ตัวอักษร")
    private String firstName;

    @NotBlank(message = "กรุณากรอกนามสกุล")
    @Pattern(regexp = "^[a-zA-Zก-๙]+$", message = "นามสกุลต้องเป็นตัวอักษรไทยหรืออังกฤษเท่านั้น ห้ามมีช่องว่าง")
    @Size(max = 100, message = "นามสกุลต้องไม่เกิน 100 ตัวอักษร")
    private String lastName;

    @NotBlank(message = "กรุณาเลือกตำแหน่ง")
    private String position;

    @NotBlank(message = "กรุณาเลือกคณะ")
    private String faculty;

    @NotBlank(message = "กรุณาเลือกสาขา")
    private String departments;

    @NotBlank(message = "กรุณากรอกอีเมล")
    @Email(message = "รูปแบบอีเมลไม่ถูกต้อง")
    @Pattern(regexp = "^[A-Za-z0-9._%+-]+@mju\\.ac\\.th$", message = "อีเมลต้องลงท้ายด้วย @mju.ac.th เท่านั้น")
    private String email;

    @NotBlank(message = "กรุณากรอกรหัสผ่าน")
    @Pattern(regexp = "^[A-Za-z0-9!#_.]{6,50}$", message = "รหัสผ่านต้องเป็นตัวอักษรอังกฤษ ตัวเลข หรืออักขระพิเศษ [!#_.] ความยาว 6-50 ตัวอักษร ห้ามเว้นวรรค")
    private String password;
}