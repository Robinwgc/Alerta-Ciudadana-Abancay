package com.alerta.backend.controller;

import com.alerta.backend.service.AccesoEvidenciaService;
import org.springframework.core.io.FileSystemResource;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import java.nio.file.Files;
import java.nio.file.Path;

@RestController
public class EvidenciaController {
    private final AccesoEvidenciaService acceso;
    public EvidenciaController(AccesoEvidenciaService acceso) { this.acceso = acceso; }

    @GetMapping("/uploads/{nombre:.+}")
    public ResponseEntity<?> obtener(@PathVariable String nombre, @RequestParam(required = false) Long reporte,
                                    @RequestParam(required = false) Long vence, @RequestParam(required = false) String firma) throws Exception {
        if (!acceso.puedeVer(nombre, reporte, vence, firma)) return ResponseEntity.notFound().build();
        Path archivo = Path.of("uploads").toAbsolutePath().normalize().resolve(nombre).normalize();
        if (!Files.isRegularFile(archivo)) return ResponseEntity.notFound().build();
        String mime = switch (nombre.substring(nombre.lastIndexOf('.') + 1).toLowerCase(java.util.Locale.ROOT)) {
            case "jpg", "jpeg" -> "image/jpeg"; case "png" -> "image/png"; case "webp" -> "image/webp";
            case "gif" -> "image/gif"; case "ogg", "opus" -> "audio/ogg"; case "mp3" -> "audio/mpeg";
            case "wav" -> "audio/wav"; case "m4a" -> "audio/mp4"; case "mp4" -> "video/mp4";
            case "webm" -> nombre.contains("_audio_") ? "audio/webm" : "video/webm";
            default -> Files.probeContentType(archivo);
        };
        if (mime == null || !(mime.startsWith("image/") || mime.startsWith("audio/") || mime.startsWith("video/")) || mime.equals("image/svg+xml"))
            mime = "application/octet-stream";
        return ResponseEntity.ok().header("X-Content-Type-Options", "nosniff")
                .cacheControl(CacheControl.noStore()).contentType(MediaType.parseMediaType(mime))
                .body(new FileSystemResource(archivo));
    }
}
