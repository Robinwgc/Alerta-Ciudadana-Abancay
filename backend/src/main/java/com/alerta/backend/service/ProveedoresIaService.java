package com.alerta.backend.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.*;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.web.client.RestTemplate;

import java.util.ArrayList;
import java.util.Base64;
import java.util.List;
import java.util.Map;

@Service
public class ProveedoresIaService {
    private final String groqKey, groqModel, audioModel, openRouterKey, openRouterModel;
    private final RestTemplate http;

    public ProveedoresIaService(@Value("${app.groq.api-key:}") String groqKey,
            @Value("${app.groq.model:qwen/qwen3.8-27b}") String groqModel,
            @Value("${app.groq.audio-model:whisper-large-v3-turbo}") String audioModel,
            @Value("${app.openrouter.api-key:}") String openRouterKey,
            @Value("${app.openrouter.model:openrouter/free}") String openRouterModel,
            @Value("${app.ia.timeout-ms:20000}") int timeout) {
        this.groqKey = groqKey == null ? "" : groqKey.trim();
        this.groqModel = groqModel;
        this.audioModel = audioModel;
        this.openRouterKey = openRouterKey == null ? "" : openRouterKey.trim();
        this.openRouterModel = openRouterModel == null ? "" : openRouterModel.trim();
        var factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(Math.max(2000, timeout));
        factory.setReadTimeout(Math.max(2000, timeout));
        this.http = new RestTemplate(factory);
    }

    boolean groqDisponible() { return !groqKey.isBlank(); }

    String transcribir(List<ClasificacionService.ImagenAdjunta> audios) {
        if (!groqDisponible()) return "";
        List<String> textos = new ArrayList<>();
        for (var audio : audios) {
            try {
                byte[] datos = Base64.getDecoder().decode(audio.base64Data());
                String extension = switch (audio.mimeType()) {
                    case "audio/mpeg" -> "mp3"; case "audio/wav" -> "wav";
                    case "audio/flac" -> "flac"; case "audio/webm" -> "webm";
                    case "audio/m4a", "audio/mp4", "audio/aac" -> "m4a";
                    default -> "ogg";
                };
                var parts = new LinkedMultiValueMap<String, Object>();
                parts.add("file", new ByteArrayResource(datos) {
                    @Override public String getFilename() { return "audio." + extension; }
                });
                parts.add("model", audioModel);
                parts.add("language", "es");
                var headers = headers(groqKey, MediaType.MULTIPART_FORM_DATA);
                Map<?, ?> response = http.postForObject("https://api.groq.com/openai/v1/audio/transcriptions",
                        new HttpEntity<>(parts, headers), Map.class);
                if (response != null && response.get("text") instanceof String text && !text.isBlank()) textos.add(text.trim());
            } catch (Exception ex) {
                System.out.println("Groq no pudo transcribir un audio (" + ex.getClass().getSimpleName() + ").");
            }
        }
        return String.join("\n", textos);
    }

    String clasificarGroq(String prompt, List<ClasificacionService.ImagenAdjunta> imagenes) {
        if (!groqDisponible()) return null;
        List<Object> contenido = new ArrayList<>();
        contenido.add(Map.of("type", "text", "text", prompt));
        for (var imagen : imagenes.stream().limit(3).toList()) {
            contenido.add(Map.of("type", "image_url", "image_url", Map.of("url",
                    "data:" + imagen.mimeType() + ";base64," + imagen.base64Data())));
        }
        return chat("GROQ", "https://api.groq.com/openai/v1/chat/completions", groqKey, groqModel, contenido);
    }

    String clasificarOpenRouter(String prompt) {
        if (openRouterKey.isBlank()) return null;
        if (!(openRouterModel.equals("openrouter/free") || openRouterModel.endsWith(":free"))) {
            System.out.println("OpenRouter omitido: el modelo debe ser openrouter/free o terminar en :free.");
            return null;
        }
        return chat("OPENROUTER", "https://openrouter.ai/api/v1/chat/completions",
                openRouterKey, openRouterModel, prompt);
    }

    private String chat(String proveedor, String url, String key, String modelo, Object contenido) {
        try {
            var body = Map.of("model", modelo, "temperature", 0.2, "max_tokens", 256,
                    "messages", List.of(Map.of("role", "user", "content", contenido)));
            Map<?, ?> response = http.postForObject(url, new HttpEntity<>(body, headers(key, MediaType.APPLICATION_JSON)), Map.class);
            if (response != null && response.get("choices") instanceof List<?> choices && !choices.isEmpty()
                    && choices.get(0) instanceof Map<?, ?> choice && choice.get("message") instanceof Map<?, ?> message
                    && message.get("content") instanceof String text && !text.isBlank()) return text.trim();
        } catch (Exception ex) {
            System.out.println(proveedor + " no disponible (" + ex.getClass().getSimpleName() + ").");
        }
        return null;
    }

    private HttpHeaders headers(String key, MediaType type) {
        var headers = new HttpHeaders();
        headers.setBearerAuth(key);
        headers.setContentType(type);
        return headers;
    }
}
