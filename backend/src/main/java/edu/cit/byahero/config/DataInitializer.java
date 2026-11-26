package edu.cit.byahero.config;

import edu.cit.byahero.entity.User;
import edu.cit.byahero.entity.UserRole;
import edu.cit.byahero.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

@Configuration
public class DataInitializer {

    private static final Logger log = LoggerFactory.getLogger(DataInitializer.class);

    @Bean
    CommandLineRunner seedAdminUser(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            @Value("${app.seed.admin-email:admin@cit.edu}") String adminEmail,
            @Value("${app.seed.admin-password:ByaHeroAdmin!2026}") String adminPassword,
            @Value("${app.seed.admin-name:Campus Safety Administrator}") String adminName,
            @Value("${app.seed.admin-phone:+639170000001}") String adminPhone) {
        return args -> {
            String normalizedEmail = adminEmail.trim().toLowerCase();
            if (!userRepository.existsByInstitutionalEmailIgnoreCase(normalizedEmail)) {
                User admin = new User();
                admin.setInstitutionalEmail(normalizedEmail);
                admin.setPasswordHash(passwordEncoder.encode(adminPassword));
                admin.setFullName(adminName);
                admin.setPhoneNumber(adminPhone);
                admin.setRole(UserRole.ADMIN);
                admin.setVerified(true);
                userRepository.save(admin);
                log.info("Seeded default Campus Safety Administrator account: {}", normalizedEmail);
            }
        };
    }
}
