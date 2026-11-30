package th.ac.mju.datahub.controller;

import th.ac.mju.datahub.dto.request.AdminLoginRequest;
import th.ac.mju.datahub.dto.request.LoginRequest;
import th.ac.mju.datahub.dto.request.RegisterUserRequest;
import th.ac.mju.datahub.dto.response.ApiResponse;
import th.ac.mju.datahub.dto.response.AuthResponse;
import th.ac.mju.datahub.service.AuthService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;

    @PostMapping("/register")
    public ApiResponse<AuthResponse> register(@Valid @RequestBody RegisterUserRequest request) {
        AuthResponse response = authService.registerUser(request);
        return ApiResponse.success("สมัครสมาชิกสำเร็จ", response);
    }

    @PostMapping("/login")
    public ApiResponse<AuthResponse> login(@Valid @RequestBody LoginRequest request) {
        AuthResponse response = authService.login(request);
        return ApiResponse.success("เข้าสู่ระบบสำเร็จ", response);
    }

    @PostMapping("/register-owner")
    public ApiResponse<AuthResponse> registerOwner(@Valid @RequestBody RegisterUserRequest request) {
        AuthResponse response = authService.registerDataOwner(request);
        return ApiResponse.success("สมัครสมาชิกเจ้าของข้อมูลสำเร็จ", response);
    }

    @PostMapping("/login-owner")
    public ApiResponse<AuthResponse> loginOwner(@Valid @RequestBody LoginRequest request) {
        AuthResponse response = authService.loginDataOwner(request);
        return ApiResponse.success("เข้าสู่ระบบสำเร็จ", response);
    }

    @PostMapping("/login-admin")
    public ApiResponse<AuthResponse> loginAdmin(@Valid @RequestBody AdminLoginRequest request) {
        AuthResponse response = authService.loginAdmin(request);
        return ApiResponse.success("เข้าสู่ระบบสำเร็จ", response);
    }
}