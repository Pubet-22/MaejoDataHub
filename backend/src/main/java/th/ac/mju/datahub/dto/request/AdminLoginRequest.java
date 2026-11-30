package th.ac.mju.datahub.dto.request;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class AdminLoginRequest {
    @NotBlank(message = "กรุณากรอกชื่อผู้ใช้")
    private String username;

    @NotBlank(message = "กรุณากรอกรหัสผ่าน")
    private String password;
}