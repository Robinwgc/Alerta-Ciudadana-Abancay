package com.alerta.backend.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

@Service
public class WhatsAppMediaService {

    private final RestClient restClient;
    private final String accessToken;
    private final String publicBaseUrl;
    private final Path uploadDir = Paths.get("uploads");

    public WhatsAppMediaService(
            @Value("${app.whatsapp.access-token:${WHATSAPP_ACCESS_TOKEN:}}") String accessToken,
            @Value("${app.public-base-url:http://localhost:${server.port:8080}}") String publicBaseUrl
    ) {
        this.accessToken = accessToken == null ? "" : accessToken.trim();
        this.publicBaseUrl = (publicBaseUrl == null || publicBaseUrl.isBlank())
                ? "http://localhost:8080"
                : publicBaseUrl.trim().replaceAll("/+$", "");
        this.restClient = RestClient.create();

        try {
            Files.createDirectories(uploadDir);
        } catch (Exception e) {
            System.err.println("No se pudo crear carpeta uploads: " + e.getMessage());
        }
    }

    public String descargarYGuardarImagen(String mediaId, String fallbackUrl) {
        return descargarYGuardarMedia(mediaId, fallbackUrl, "IMAGE");
    }

    public String descargarYGuardarMedia(String mediaId, String fallbackUrl, String mediaTipo) {
        if (accessToken.isBlank()) {
            return null;
        }

        try {
            String downloadUrl = fallbackUrl;
            String mimeTypeMeta = null;

            if (mediaId != null && !mediaId.isBlank()) {
                Map<?, ?> metaInfo = restClient.get()
                        .uri("https://graph.facebook.com/v22.0/" + mediaId.trim())
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + accessToken)
                        .retrieve()
                        .body(Map.class);

                if (metaInfo != null) {
                    if (metaInfo.get("url") instanceof String graphUrl && !graphUrl.isBlank()) {
                        downloadUrl = graphUrl;
                    }
                    if (metaInfo.get("mime_type") instanceof String mime && !mime.isBlank()) {
                        mimeTypeMeta = mime.trim().toLowerCase(Locale.ROOT);
                    }
                }
            }

            if (downloadUrl == null || downloadUrl.isBlank()) {
                return null;
            }

            byte[] bytes = restClient.get()
                    .uri(downloadUrl)
                    .header(HttpHeaders.AUTHORIZATION, "Bearer " + accessToken)
                    .retrieve()
                    .body(byte[].class);

            if (bytes == null || bytes.length == 0) {
                return null;
            }

            MediaDescriptor desc = resolverDescriptor(mediaTipo, mimeTypeMeta);
            String filename = desc.prefijo() + UUID.randomUUID() + desc.extension();
            Files.write(uploadDir.resolve(filename), bytes);
            String localUrl = publicBaseUrl + "/uploads/" + filename;

            return localUrl;
        } catch (Exception ex) {
            System.err.println("Error descargando evidencia de WhatsApp: " + ex.getMessage());
            return null;
        }
    }

    private MediaDescriptor resolverDescriptor(String mediaTipo, String mime) {
        String tipoUpper = mediaTipo == null ? "" : mediaTipo.trim().toUpperCase(Locale.ROOT);
        String mimeSafe = mime == null ? "" : mime.trim().toLowerCase(Locale.ROOT);

        if ("VIDEO".equals(tipoUpper) || mimeSafe.startsWith("video/")) {
            String ext = mimeSafe.contains("webm") ? ".webm" : ".mp4";
            String ct = mimeSafe.isBlank() ? "video/mp4" : mimeSafe;
            return new MediaDescriptor("wa_video_", ext, ct);
        }

        if ("AUDIO".equals(tipoUpper) || mimeSafe.startsWith("audio/")) {
            String ext = mimeSafe.contains("mpeg") || mimeSafe.contains("mp3")
                    ? ".mp3"
                    : mimeSafe.contains("mp4") || mimeSafe.contains("m4a") || mimeSafe.contains("aac")
                            ? ".m4a"
                            : ".ogg";
            String ct = mimeSafe.isBlank() ? "audio/ogg" : mimeSafe;
            return new MediaDescriptor("wa_audio_", ext, ct);
        }

        String ext = mimeSafe.contains("png") ? ".png" : mimeSafe.contains("webp") ? ".webp" : ".jpg";
        String ct = mimeSafe.isBlank() ? "image/jpeg" : mimeSafe;
        return new MediaDescriptor("wa_img_", ext, ct);
    }

    private record MediaDescriptor(String prefijo, String extension, String contentType) {}
}
