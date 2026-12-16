package com.alerta.backend.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.Locale;
import java.util.UUID;

/** Almacenamiento local de los archivos recibidos desde el formulario web. */
@Service
public class AlmacenamientoEvidenciaService {
    private static final long MAX_BYTES_MULTIMEDIA = 25L * 1024 * 1024;
    private final String publicBaseUrl;

    public AlmacenamientoEvidenciaService(@Value("${app.public-base-url:http://localhost:8080}") String publicBaseUrl) {
        this.publicBaseUrl = publicBaseUrl;
    }

    public String guardar(MultipartFile archivo) throws IOException {
        if (archivo == null || archivo.isEmpty()) {
            throw new IllegalArgumentException("Debes seleccionar una imagen, audio o video");
        }
        if (archivo.getSize() > MAX_BYTES_MULTIMEDIA) {
            throw new IllegalArgumentException("El archivo supera el limite permitido de 25 MB");
        }
        String contentType = archivo.getContentType();
        String tipo = contentType == null ? "" : contentType.toLowerCase(Locale.ROOT);
        if (!(tipo.startsWith("image/") || tipo.startsWith("audio/") || tipo.startsWith("video/"))) {
            throw new IllegalArgumentException("Solo se permiten archivos de imagen, audio o video");
        }

        Path carpeta = Paths.get("uploads").toAbsolutePath().normalize();
        Files.createDirectories(carpeta);
        String prefijo = tipo.startsWith("audio/") ? "web_audio_"
                : tipo.startsWith("video/") ? "web_video_" : "web_img_";
        String extension = StringUtils.getFilenameExtension(archivo.getOriginalFilename());
        String nombre = prefijo + UUID.randomUUID()
                + (extension != null && !extension.isBlank() ? "." + extension.toLowerCase(Locale.ROOT) : "");
        Files.copy(archivo.getInputStream(), carpeta.resolve(nombre), StandardCopyOption.REPLACE_EXISTING);
        String base = publicBaseUrl.endsWith("/") ? publicBaseUrl.substring(0, publicBaseUrl.length() - 1) : publicBaseUrl;
        return base + "/uploads/" + nombre;
    }
}
