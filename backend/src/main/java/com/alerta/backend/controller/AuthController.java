package com.alerta.backend.controller;

import com.alerta.backend.dto.LoginRequest;
import com.alerta.backend.dto.LoginResponse;
import com.alerta.backend.entity.Usuario;
import com.alerta.backend.service.AuthService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/auth")
@CrossOrigin(origins = "*")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody LoginRequest request) {
        try {
            LoginResponse response = authService.login(request);
            return ResponseEntity.ok(response);
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", ex.getMessage()));
        }
    }

    @GetMapping("/me")
    public ResponseEntity<?> perfilActual(@RequestHeader(name = "Authorization", required = false) String authHeader) {
        Optional<Usuario> usuarioOpt = authService.validarToken(authHeader);
        if (usuarioOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", "Token invalido o ausente"));
        }
        Usuario u = usuarioOpt.get();
        return ResponseEntity.ok(Map.of(
                "id", u.getId(),
                "nombre", u.getNombre(),
                "email", u.getEmail(),
                "rol", u.getRol(),
                "entidadAsignada", u.getEntidadAsignada()
        ));
    }
    @PostMapping("/cambiar-password")
    public ResponseEntity<?> cambiarPassword(@RequestHeader(name = "Authorization", required = false) String authHeader,
                                              @RequestBody Map<String, String> body) {
        Optional<Usuario> usuario = authService.validarToken(authHeader);
        if (usuario.isEmpty()) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", "Sesion invalida"));
        try {
            authService.cambiarPassword(usuario.get(), body.get("actual"), body.get("nueva"));
            return ResponseEntity.noContent().build();
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest().body(Map.of("error", ex.getMessage()));
        }
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> cerrarSesion(@RequestHeader(name = "Authorization", required = false) String authHeader) {
        authService.cerrarSesion(authHeader);
        return ResponseEntity.noContent().build();
    }
}
