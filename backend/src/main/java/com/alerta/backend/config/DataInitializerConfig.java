package com.alerta.backend.config;

import com.alerta.backend.service.AuthService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class DataInitializerConfig {
    @Bean
    CommandLineRunner inicializarAdmin(AuthService authService,
            @Value("${ADMIN_INITIAL_EMAIL:}") String email,
            @Value("${ADMIN_INITIAL_PASSWORD:}") String password) {
        return args -> {
            if (!email.isBlank() && !password.isBlank()) {
                if (password.length() < 12 || password.length() > 128) {
                    throw new IllegalStateException("ADMIN_INITIAL_PASSWORD debe tener entre 12 y 128 caracteres");
                }
                authService.registrarUsuarioSiNoExiste("Administrador", email.trim(), password, "SUPER_ADMIN", "TODAS");
            }
        };
    }
}
