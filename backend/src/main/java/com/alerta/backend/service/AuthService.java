package com.alerta.backend.service;

import com.alerta.backend.dto.LoginRequest;
import com.alerta.backend.dto.LoginResponse;
import com.alerta.backend.entity.Usuario;
import com.alerta.backend.repository.UsuarioRepository;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.HexFormat;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.security.SecureRandom;
import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.PBEKeySpec;
import java.util.Base64;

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

        if (!verificarPassword(request.password(), usuario.getPasswordHash())) {
            throw new IllegalArgumentException("Credenciales invalidas");
        }

        if (!usuario.getPasswordHash().startsWith("pbkdf2$")) {
            usuario.setPasswordHash(hashPassword(request.password()));
            usuarioRepository.save(usuario);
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
            byte[] salt = new byte[16];
            new SecureRandom().nextBytes(salt);
            int iteraciones = 310000;
            byte[] hash = derivar(raw, salt, iteraciones);
            return "pbkdf2$" + iteraciones + "$" + Base64.getEncoder().encodeToString(salt)
                    + "$" + Base64.getEncoder().encodeToString(hash);
        } catch (Exception e) {
            throw new IllegalStateException("No se pudo proteger la contrasena", e);
        }
    }

    private boolean verificarPassword(String raw, String almacenado) {
        try {
            if (almacenado.startsWith("pbkdf2$")) {
                String[] partes = almacenado.split("\\$");
                int iteraciones = Integer.parseInt(partes[1]);
                byte[] salt = Base64.getDecoder().decode(partes[2]);
                return MessageDigest.isEqual(derivar(raw, salt, iteraciones), Base64.getDecoder().decode(partes[3]));
            }
            byte[] legacy = MessageDigest.getInstance("SHA-256").digest(raw.getBytes(StandardCharsets.UTF_8));
            return MessageDigest.isEqual(legacy, HexFormat.of().parseHex(almacenado));
        } catch (Exception ex) {
            return false;
        }
    }

    private byte[] derivar(String raw, byte[] salt, int iteraciones) throws Exception {
        PBEKeySpec spec = new PBEKeySpec(raw.toCharArray(), salt, iteraciones, 256);
        try {
            return SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256").generateSecret(spec).getEncoded();
        } finally {
            spec.clearPassword();
        }
    }

    public void cambiarPassword(Usuario usuario, String actual, String nueva) {
        Usuario vigente = usuarioRepository.findById(usuario.getId())
                .filter(Usuario::isActivo).orElseThrow(() -> new IllegalArgumentException("Usuario no disponible"));
        if (actual == null || !verificarPassword(actual, vigente.getPasswordHash())) {
            throw new IllegalArgumentException("La contrasena actual no es correcta");
        }
        if (nueva == null || nueva.length() < 12 || nueva.length() > 128 || nueva.isBlank()) {
            throw new IllegalArgumentException("La nueva contrasena debe tener entre 12 y 128 caracteres");
        }
        if (verificarPassword(nueva, vigente.getPasswordHash())) {
            throw new IllegalArgumentException("La nueva contrasena debe ser distinta a la actual");
        }
        vigente.setPasswordHash(hashPassword(nueva));
        usuarioRepository.save(vigente);
        sesionesActivas.entrySet().removeIf(entry -> vigente.getId().equals(entry.getValue().getId()));
    }

    public void cerrarSesion(String authHeader) {
        if (authHeader == null) return;
        String token = authHeader.startsWith("Bearer ") ? authHeader.substring(7).trim() : authHeader.trim();
        sesionesActivas.remove(token);
    }
}
