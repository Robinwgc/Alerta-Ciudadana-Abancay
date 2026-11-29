package com.alerta.backend.controller;

import com.alerta.backend.dto.ReporteDetalleResponse;
import com.alerta.backend.dto.ReportePublicoResponse;
import com.alerta.backend.dto.ReporteRequest;
import com.alerta.backend.entity.Usuario;
import com.alerta.backend.service.AuthService;
import com.alerta.backend.service.ReporteService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/reportes")
@CrossOrigin(origins = "*")
public class ReporteController {

    private final ReporteService reporteService;
    private final AuthService authService;

    public ReporteController(ReporteService reporteService, AuthService authService) {
        this.reporteService = reporteService;
        this.authService = authService;
    }

    @PostMapping
    public ResponseEntity<?> crearReporte(@RequestBody ReporteRequest request) {
        try {
            ReporteDetalleResponse creado = reporteService.crearReporte(request);
            return ResponseEntity.status(HttpStatus.CREATED).body(creado);
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest().body(Map.of("error", ex.getMessage()));
        }
    }

    @GetMapping("/publicos")
    public List<ReportePublicoResponse> listarPublicos() {
        return reporteService.listarPublicos();
    }

    @GetMapping
    public ResponseEntity<?> listarOperativos(
            @RequestHeader(name = "Authorization", required = false) String authHeader,
            @RequestParam(name = "entidad", required = false) String entidad
    ) {
        Optional<Usuario> usuarioOpt = authService.validarToken(authHeader);
        if (usuarioOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", "Inicia sesion para acceder al panel"));
        }

        Usuario usuario = usuarioOpt.get();
        String filtroEntidad = "SUPER_ADMIN".equalsIgnoreCase(usuario.getRol())
                ? entidad
                : usuario.getEntidadAsignada();

        return ResponseEntity.ok(reporteService.listarParaOperacion(filtroEntidad));
    }

    @PatchMapping("/{id}/estado")
    public ResponseEntity<?> actualizarEstado(
            @RequestHeader(name = "Authorization", required = false) String authHeader,
            @PathVariable Long id,
            @RequestBody Map<String, String> body
    ) {
        Optional<Usuario> usuarioOpt = authService.validarToken(authHeader);
        if (usuarioOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", "Inicia sesion para actualizar reportes"));
        }

        try {
            String estado = body.get("estado");
            String nota = body.get("notaAtencion");
            ReporteDetalleResponse actualizado = reporteService.actualizarEstado(id, estado, nota);
            return ResponseEntity.ok(actualizado);
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", ex.getMessage()));
        }
    }
}