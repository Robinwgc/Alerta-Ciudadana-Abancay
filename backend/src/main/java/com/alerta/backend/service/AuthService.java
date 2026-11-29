package com.alerta.backend.service;

import com.alerta.backend.dto.LoginRequest;
import com.alerta.backend.dto.LoginResponse;
import com.alerta.backend.entity.Usuario;
import com.alerta.backend.repository.UsuarioRepository;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class AuthService {

    private final UsuarioRepository usuarioRepository;
    private final Map<String, Usuario> sesionesActivas = new ConcurrentHashMap<>();

    public AuthService(UsuarioRepository usuarioRepository) {
        this.usuarioRepository = usuarioRepository;
    }

    public LoginResponse login(LoginRequest request) {
        if (request == null || request.email() == null || request.password() == null) {
            throw new IllegalArgumentException("Correo y contrasena obligatorios");
        }

        Usuario usuario = usuarioRepository.findByEmailIgnoreCase(request.email().trim())
                .orElseThrow(() -> new IllegalArgumentException("Credenciales invalidas"));

        if (!usuario.isActivo()) {
            throw new IllegalArgumentException("Usuario inactivo");
        }

        String hashIngresado = hashPassword(request.password());
        if (!usuario.getPasswordHash().equals(hashIngresado)) {
            throw new IllegalArgumentException("Credenciales invalidas");
        }

        String token = UUID.randomUUID().toString();
        sesionesActivas.put(token, usuario);

        return new LoginResponse(
                token,
                usuario.getId(),
                usuario.getNombre(),
                usuario.getEmail(),
                usuario.getRol(),
                usuario.getEntidadAsignada()
        );
    }

    public Optional<Usuario> validarToken(String authHeader) {
        if (authHeader == null || authHeader.isBlank()) {
            return Optional.empty();
        }
        String token = authHeader.startsWith("Bearer ")
                ? authHeader.substring(7).trim()
                : authHeader.trim();
        return Optional.ofNullable(sesionesActivas.get(token));
    }

    public void registrarUsuarioSiNoExiste(String nombre, String email, String passwordPlano, String rol, String entidad) {
        if (usuarioRepository.existsByEmailIgnoreCase(email)) {
            return;
        }
        Usuario u = new Usuario();
        u.setNombre(nombre);
        u.setEmail(email);
        u.setPasswordHash(hashPassword(passwordPlano));
        u.setRol(rol);
        u.setEntidadAsignada(entidad);
        u.setActivo(true);
        usuarioRepository.save(u);
    }

    public String hashPassword(String raw) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] encoded = digest.digest(raw.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(encoded);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 no disponible", e);
        }
    }
}