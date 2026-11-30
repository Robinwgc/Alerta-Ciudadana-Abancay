package com.alerta.backend.controller;

import com.alerta.backend.dto.ReporteDetalleResponse;
import com.alerta.backend.dto.ReportePublicoResponse;
import com.alerta.backend.dto.ReporteRequest;
import com.alerta.backend.entity.Usuario;
import com.alerta.backend.service.AuthService;
import com.alerta.backend.service.ReporteService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.util.StringUtils;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

@RestController
@RequestMapping("/api/reportes")
@CrossOrigin(origins = "*")
public class ReporteController {

    private final ReporteService reporteService;
    private final AuthService authService;

    @Value("${app.public-base-url:http://localhost:8080}")
    private String publicBaseUrl;

    public ReporteController(ReporteService reporteService, AuthService authService) {
        this.reporteService = reporteService;
        this.authService = authService;
    }

    @PostMapping(value = "/evidencia", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<?> subirEvidencia(@RequestParam("archivo") MultipartFile archivo) {
        if (archivo == null || archivo.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Debes seleccionar una imagen"));
        }

        String contentType = archivo.getContentType();
        if (contentType == null || !contentType.startsWith("image/")) {
            return ResponseEntity.badRequest().body(Map.of("error", "Solo se permiten archivos de imagen"));
        }

        try {
            Path carpetaUploads = Paths.get("uploads").toAbsolutePath().normalize();
            Files.createDirectories(carpetaUploads);

            String extension = StringUtils.getFilenameExtension(archivo.getOriginalFilename());
            String nombreLimpio = (extension != null && !extension.isBlank())
                    ? "web_" + UUID.randomUUID() + "." + extension.toLowerCase()
                    : "web_" + UUID.randomUUID() + ".jpg";

            Path destino = carpetaUploads.resolve(nombreLimpio);
            Files.copy(archivo.getInputStream(), destino, StandardCopyOption.REPLACE_EXISTING);

            String baseUrlLimpia = publicBaseUrl.endsWith("/")
                    ? publicBaseUrl.substring(0, publicBaseUrl.length() - 1)
                    : publicBaseUrl;

            String urlPublica = baseUrlLimpia + "/uploads/" + nombreLimpio;
            return ResponseEntity.status(HttpStatus.CREATED).body(Map.of("url", urlPublica));
        } catch (IOException ex) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "No se pudo guardar la imagen de evidencia"));
        }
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