package th.ac.mju.datahub.security;

import th.ac.mju.datahub.entity.Admin;
import th.ac.mju.datahub.entity.User;
import th.ac.mju.datahub.repository.AdminRepository;
import th.ac.mju.datahub.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.*;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class CustomUserDetailsService implements UserDetailsService {

    private final UserRepository userRepository;
    private final AdminRepository adminRepository;

    @Override
    public UserDetails loadUserByUsername(String subject) throws UsernameNotFoundException {

        Optional<Admin> admin = adminRepository.findById(subject);
        if (admin.isPresent()) {
            return new org.springframework.security.core.userdetails.User(
                    admin.get().getUsername(),
                    admin.get().getPassword(),
                    List.of(new SimpleGrantedAuthority("ROLE_ADMIN"))
            );
        }

        User user = userRepository.findByEmail(subject)
                .orElseThrow(() -> new UsernameNotFoundException("ไม่พบข้อมูลผู้ใช้"));

        return new org.springframework.security.core.userdetails.User(
                user.getEmail(),
                user.getPassword(),
                List.of(new SimpleGrantedAuthority("ROLE_" + user.getRole().name()))
        );
    }
}