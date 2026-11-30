package com.example.demo.service;

import com.example.demo.dto.request.AdminLoginRequest;
import com.example.demo.dto.request.LoginRequest;
import com.example.demo.dto.request.RegisterUserRequest;
import com.example.demo.dto.response.AuthResponse;
import com.example.demo.entity.Admin;
import com.example.demo.entity.DataOwner;
import com.example.demo.entity.Role;
import com.example.demo.entity.User;
import com.example.demo.exception.ValidationException;
import com.example.demo.repository.AdminRepository;
import com.example.demo.repository.DataOwnerRepository;
import com.example.demo.repository.UserRepository;
import com.example.demo.security.JwtUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;
    private final DataOwnerRepository dataOwnerRepository;
    private final AdminRepository adminRepository;

    public AuthResponse registerUser(RegisterUserRequest request) {

        if (userRepository.existsByEmail(request.getEmail())) {
            throw new ValidationException("มีผู้ใช้อีเมลนี้ในระบบแล้ว");
        }

        User user = new User();
        user.setUsername(request.getEmail().split("@")[0] + System.currentTimeMillis() % 1000);
        user.setFirstName(request.getFirstName());
        user.setLastName(request.getLastName());
        user.setPosition(request.getPosition());
        user.setFaculty(request.getFaculty());
        user.setDepartments(request.getDepartments());
        user.setEmail(request.getEmail());
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setRole(Role.USER);

        User saved = userRepository.save(user);

        String token = jwtUtil.generateToken(saved.getEmail(), saved.getRole().name(), saved.getUserId());

        return new AuthResponse(token, saved.getUserId(), saved.getUsername(), saved.getEmail(), saved.getRole().name());
    }

    public AuthResponse login(LoginRequest request) {

        User user = userRepository.findByEmail(request.getEmail())
                .orElseThrow(() -> new ValidationException("ไม่พบข้อมูลผู้ใช้"));

        if (!passwordEncoder.matches(request.getPassword(), user.getPassword())) {
            throw new ValidationException("ไม่พบข้อมูลผู้ใช้");
        }

        if (user.getRole() != Role.USER) {  
        throw new ValidationException("กรุณาเข้าสู่ระบบในฐานะเจ้าของข้อมูล");
        }

        String token = jwtUtil.generateToken(user.getEmail(), user.getRole().name(), user.getUserId());

        return new AuthResponse(token, user.getUserId(), user.getUsername(), user.getEmail(), user.getRole().name());
    }

    public AuthResponse registerDataOwner(RegisterUserRequest request) {

    if (userRepository.existsByEmail(request.getEmail())) {
        throw new ValidationException("มีผู้ใช้อีเมลนี้ในระบบแล้ว");
    }

    User user = new User();
    user.setUsername(request.getEmail().split("@")[0] + System.currentTimeMillis() % 1000);
    user.setFirstName(request.getFirstName());
    user.setLastName(request.getLastName());
    user.setPosition(request.getPosition());
    user.setFaculty(request.getFaculty());
    user.setDepartments(request.getDepartments());
    user.setEmail(request.getEmail());
    user.setPassword(passwordEncoder.encode(request.getPassword()));
    user.setRole(Role.DATA_OWNER);

    User savedUser = userRepository.save(user);

    DataOwner dataOwner = new DataOwner();
    dataOwner.setUserId(savedUser.getUserId());
    dataOwner.setTotalDownloads(0);
    dataOwner.setTotalRequests(0);
    dataOwner.setTotalApprove(0);
    dataOwner.setRejectedRequests(0);
    dataOwnerRepository.save(dataOwner);

    String token = jwtUtil.generateToken(savedUser.getEmail(), savedUser.getRole().name(), savedUser.getUserId());

    return new AuthResponse(token, savedUser.getUserId(), savedUser.getUsername(), savedUser.getEmail(), savedUser.getRole().name());
}

public AuthResponse loginDataOwner(LoginRequest request) {

    User user = userRepository.findByEmail(request.getEmail())
            .orElseThrow(() -> new ValidationException("ไม่พบข้อมูลผู้ใช้"));

    if (!passwordEncoder.matches(request.getPassword(), user.getPassword())) {
        throw new ValidationException("ไม่พบข้อมูลผู้ใช้");
    }

    if (user.getRole() != Role.DATA_OWNER) {
        throw new ValidationException("บัญชีนี้ไม่ได้ลงทะเบียนเป็นเจ้าของข้อมูล กรุณาเข้าสู่ระบบในฐานะผู้ใช้ทั่วไป");
    }

    String token = jwtUtil.generateToken(user.getEmail(), user.getRole().name(), user.getUserId());

    return new AuthResponse(token, user.getUserId(), user.getUsername(), user.getEmail(), user.getRole().name());
}

public AuthResponse loginAdmin(AdminLoginRequest request) {
    Admin admin = adminRepository.findById(request.getUsername())
            .orElseThrow(() -> new ValidationException("ไม่พบบัญชีผู้ดูแลระบบ"));

    if (!passwordEncoder.matches(request.getPassword(), admin.getPassword())) {
        throw new ValidationException("ไม่พบบัญชีผู้ดูแลระบบ");
    }

    String token = jwtUtil.generateToken(admin.getUsername(), "ADMIN", admin.getUsername());

    return new AuthResponse(token, admin.getUsername(), admin.getUsername(), "", "ADMIN");
}

}

