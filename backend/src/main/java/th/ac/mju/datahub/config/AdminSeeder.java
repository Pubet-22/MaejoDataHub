package th.ac.mju.datahub.config;

import th.ac.mju.datahub.entity.Admin;
import th.ac.mju.datahub.repository.AdminRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class AdminSeeder implements CommandLineRunner {

    private final AdminRepository adminRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    public void run(String... args) {
        if (adminRepository.count() == 0) {
            Admin admin = new Admin();
            admin.setUsername("admin");
            admin.setPassword(passwordEncoder.encode("Admin123!"));
            adminRepository.save(admin);
            System.out.println("[AdminSeeder] สร้างบัญชีแอดมินเริ่มต้นแล้ว -> username: admin / password: Admin123!");
        }
    }
}