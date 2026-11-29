package com.alerta.backend.config;

import com.alerta.backend.service.AuthService;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class DataInitializerConfig {

    @Bean
    CommandLineRunner inicializarUsuariosDemo(AuthService authService) {
        return args -> {
            authService.registrarUsuarioSiNoExiste(
                    "Admin Plataforma Abancay",
                    "admin@alertaabancay.pe",
                    "Admin2026!",
                    "SUPER_ADMIN",
                    "TODAS"
            );
            authService.registrarUsuarioSiNoExiste(
                    "Central Serenazgo Abancay",
                    "serenazgo@alertaabancay.pe",
                    "Serenazgo2026!",
                    "OPERADOR_ENTIDAD",
                    "SERENAZGO"
            );
            authService.registrarUsuarioSiNoExiste(
                    "Comisaria PNP Abancay",
                    "pnp@alertaabancay.pe",
                    "Pnp2026!",
                    "OPERADOR_ENTIDAD",
                    "PNP"
            );
            authService.registrarUsuarioSiNoExiste(
                    "Unidad Limpieza Publica",
                    "limpieza@alertaabancay.pe",
                    "Limpieza2026!",
                    "OPERADOR_ENTIDAD",
                    "LIMPIEZA_PUBLICA"
            );
            authService.registrarUsuarioSiNoExiste(
                    "Operaciones Municipalidad",
                    "municipalidad@alertaabancay.pe",
                    "Muni2026!",
                    "OPERADOR_ENTIDAD",
                    "MUNICIPALIDAD"
            );
        };
    }
}