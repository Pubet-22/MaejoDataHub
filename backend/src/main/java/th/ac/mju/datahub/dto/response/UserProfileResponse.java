package th.ac.mju.datahub.dto.response;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class UserProfileResponse {
    private String userId;
    private String username;
    private String email;
    private String firstName;
    private String lastName;
    private String position;
    private String faculty;
    private String departments;
    private String phone;
    private String contactInfo;
    private String role;
    private LocalDateTime createdAt;
}