package com.example.demo.service;

import com.example.demo.dto.request.UpdateProfileRequest;
import com.example.demo.dto.response.UserProfileResponse;
import com.example.demo.entity.User;
import com.example.demo.exception.ResourceNotFoundException;
import com.example.demo.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;
    private final SystemLogService systemLogService;

    public UserProfileResponse getProfile(User currentUser) {
        return toResponse(currentUser);
    }

    public UserProfileResponse updateProfile(UpdateProfileRequest req, User currentUser) {
        User user = userRepository.findById(currentUser.getUserId())
                .orElseThrow(() -> new ResourceNotFoundException("ไม่พบข้อมูลผู้ใช้"));

        user.setFirstName(req.getFirstName());
        user.setLastName(req.getLastName());
        user.setPosition(req.getPosition());
        user.setFaculty(req.getFaculty());
        user.setDepartments(req.getDepartments());
        user.setPhone(req.getPhone());
        user.setContactInfo(req.getContactInfo());

        User saved = userRepository.save(user);

        systemLogService.log(saved.getUserId(), "Edit Profile", "แก้ไขข้อมูลส่วนตัว");

        return toResponse(saved);
    }

    private UserProfileResponse toResponse(User u) {
        return new UserProfileResponse(
                u.getUserId(), u.getUsername(), u.getEmail(), u.getFirstName(), u.getLastName(),
                u.getPosition(), u.getFaculty(), u.getDepartments(), u.getPhone(), u.getContactInfo(),
                u.getRole().name(), u.getCreatedAt()
        );
    }
}