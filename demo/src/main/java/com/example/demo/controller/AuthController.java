package com.example.demo.controller;

import com.example.demo.dto.request.AdminLoginRequest;
import com.example.demo.dto.request.LoginRequest;
import com.example.demo.dto.request.RegisterUserRequest;
import com.example.demo.dto.response.ApiResponse;
import com.example.demo.dto.response.AuthResponse;
import com.example.demo.service.AuthService;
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