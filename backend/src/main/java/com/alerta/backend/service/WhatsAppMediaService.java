package com.alerta.backend.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.Map;
import java.util.UUID;

@Service
public class WhatsAppMediaService {

    private final RestClient restClient;
    private final String accessToken;
    private final String supabaseUrl;
    private final String supabaseKey;
    private final String bucket;
    private final String publicBaseUrl;
    private final Path uploadDir = Paths.get("uploads");

    public WhatsAppMediaService(
            @Value("${app.whatsapp.access-token:${WHATSAPP_ACCESS_TOKEN:}}") String accessToken,
            @Value("${app.public-base-url:http://localhost:${server.port:8080}}") String publicBaseUrl,
            @Value("${SUPABASE_URL:}") String supabaseUrl,
            @Value("${SUPABASE_SERVICE_ROLE_KEY:${SUPABASE_ANON_KEY:}}") String supabaseKey,
            @Value("${SUPABASE_STORAGE_BUCKET:evidencias-alertas}") String bucket
    ) {
        this.accessToken = accessToken == null ? "" : accessToken.trim();
        this.publicBaseUrl = (publicBaseUrl == null || publicBaseUrl.isBlank())
                ? "http://localhost:8080"
                : publicBaseUrl.trim().replaceAll("/+$", "");
        this.supabaseUrl = supabaseUrl == null ? "" : supabaseUrl.trim().replaceAll("/+$", "");
        this.supabaseKey = supabaseKey == null ? "" : supabaseKey.trim();
        this.bucket = bucket == null || bucket.isBlank() ? "evidencias-alertas" : bucket.trim();
        this.restClient = RestClient.create();

        try {
            Files.createDirectories(uploadDir);
        } catch (Exception e) {
            System.err.println("No se pudo crear carpeta uploads: " + e.getMessage());
        }
    }

    public String descargarYGuardarImagen(String mediaId, String fallbackUrl) {
        if (accessToken.isBlank()) {
            return null;
        }

        try {
            String downloadUrl = fallbackUrl;

            if (mediaId != null && !mediaId.isBlank()) {
                Map<?, ?> metaInfo = restClient.get()
                        .uri("https://graph.facebook.com/v22.0/" + mediaId.trim())
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + accessToken)
                        .retrieve()
                        .body(Map.class);

                if (metaInfo != null && metaInfo.get("url") instanceof String graphUrl && !graphUrl.isBlank()) {
                    downloadUrl = graphUrl;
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

            String filename = "wa_" + UUID.randomUUID() + ".jpg";
            Files.write(uploadDir.resolve(filename), bytes);
            String localUrl = publicBaseUrl + "/uploads/" + filename;

            if (!supabaseUrl.isBlank() && !supabaseKey.isBlank()) {
                try {
                    String objectPath = "whatsapp/" + filename;
                    String uploadEndpoint = supabaseUrl + "/storage/v1/object/" + bucket + "/" + objectPath;

                    restClient.post()
                            .uri(uploadEndpoint)
                            .header(HttpHeaders.AUTHORIZATION, "Bearer " + supabaseKey)
                            .header("apikey", supabaseKey)
                            .header("x-upsert", "true")
                            .contentType(MediaType.IMAGE_JPEG)
                            .body(bytes)
                            .retrieve()
                            .toBodilessEntity();

                    return supabaseUrl + "/storage/v1/object/public/" + bucket + "/" + objectPath;
                } catch (Exception supaEx) {
                    System.err.println("Aviso Supabase Storage (" + supaEx.getMessage() + "), usando URL local: " + localUrl);
                }
            }

            return localUrl;
        } catch (Exception ex) {
            System.err.println("Error descargando imagen de WhatsApp: " + ex.getMessage());
            return null;
        }
    }
}