package com.example.demo.controller;

import com.example.demo.dto.request.UpdateProfileRequest;
import com.example.demo.dto.response.ApiResponse;
import com.example.demo.dto.response.UserProfileResponse;
import com.example.demo.security.CurrentUserProvider;
import com.example.demo.service.UserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
public class UserController {

    private final UserService userService;
    private final CurrentUserProvider currentUserProvider;

    @GetMapping("/me")
    public ApiResponse<UserProfileResponse> me() {
        var result = userService.getProfile(currentUserProvider.getCurrentUser());
        return ApiResponse.success("ดึงข้อมูลโปรไฟล์สำเร็จ", result);
    }

    @PutMapping("/me")
    public ApiResponse<UserProfileResponse> updateMe(@Valid @RequestBody UpdateProfileRequest req) {
        var result = userService.updateProfile(req, currentUserProvider.getCurrentUser());
        return ApiResponse.success("บันทึกข้อมูลส่วนตัวสำเร็จ", result);
    }
}