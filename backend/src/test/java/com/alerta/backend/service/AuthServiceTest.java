package com.alerta.backend.service;

import com.alerta.backend.dto.LoginRequest;
import com.alerta.backend.entity.Usuario;
import com.alerta.backend.repository.UsuarioRepository;
import org.junit.jupiter.api.Test;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.HexFormat;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class AuthServiceTest {
    @Test
    void migraCuentaAnteriorYCambiarPasswordRevocaLaSesion() throws Exception {
        var repo = mock(UsuarioRepository.class);
        var usuario = new Usuario();
        usuario.setId(1L);
        usuario.setEmail("operador@example.invalid");
        usuario.setNombre("Operador");
        usuario.setRol("SUPER_ADMIN");
        usuario.setEntidadAsignada("TODAS");
        String anterior = "clave-anterior-de-prueba";
        usuario.setPasswordHash(HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(anterior.getBytes(StandardCharsets.UTF_8))));
        when(repo.findByEmailIgnoreCase(usuario.getEmail())).thenReturn(Optional.of(usuario));
        when(repo.findById(1L)).thenReturn(Optional.of(usuario));
        var servicio = new AuthService(repo);
        var sesion = servicio.login(new LoginRequest(usuario.getEmail(), anterior));
        assertTrue(usuario.getPasswordHash().startsWith("pbkdf2$"));
        assertThrows(IllegalArgumentException.class, () -> servicio.cambiarPassword(usuario, "incorrecta", "contraseña-nueva-larga"));
        assertTrue(servicio.validarToken(sesion.token()).isPresent());
        servicio.cambiarPassword(usuario, anterior, "contraseña-nueva-larga");
        assertTrue(servicio.validarToken(sesion.token()).isEmpty());
        assertThrows(IllegalArgumentException.class, () -> servicio.login(new LoginRequest(usuario.getEmail(), anterior)));
        assertNotNull(servicio.login(new LoginRequest(usuario.getEmail(), "contraseña-nueva-larga")));
    }
}
