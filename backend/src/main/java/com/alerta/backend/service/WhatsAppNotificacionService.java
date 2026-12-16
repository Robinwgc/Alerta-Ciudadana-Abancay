package com.alerta.backend.service;

import com.alerta.backend.config.AppProperties;
import com.alerta.backend.entity.Reporte;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.util.Map;

@Service
public class WhatsAppNotificacionService {

    private static final Logger log = LoggerFactory.getLogger(WhatsAppNotificacionService.class);

    private final AppProperties appProperties;
    private final RestTemplate restTemplate = new RestTemplate();

    public WhatsAppNotificacionService(AppProperties appProperties) {
        this.appProperties = appProperties;
    }

    public String construirMensajeOrientacion(Reporte reporte) {
        return MensajeOrientacion.construir(reporte);
    }

    public boolean enviarRespuestaWhatsApp(String telefonoDestino, Reporte reporte) {
        return enviarTextoWhatsApp(telefonoDestino, construirMensajeOrientacion(reporte), reporte.getId());
    }

    public boolean enviarTextoWhatsApp(String telefonoDestino, String mensaje) {
        return enviarTextoWhatsApp(telefonoDestino, mensaje, null);
    }

    private boolean enviarTextoWhatsApp(String telefonoDestino, String mensaje, Long reporteId) {

        if (telefonoDestino == null || telefonoDestino.isBlank()) {
            return false;
        }

        String numeroLimpio = telefonoDestino.replaceAll("[^0-9]", "");
        if (numeroLimpio.isBlank()) {
            return false;
        }

        String token = appProperties.getWhatsapp().getAccessToken();
        String phoneNumberId = appProperties.getWhatsapp().getPhoneNumberId();

        if (token == null || token.isBlank() || phoneNumberId == null || phoneNumberId.isBlank()) {
            log.info("Simulación mensaje WhatsApp -> {}: {}", numeroLimpio, mensaje.replace("\n", " | "));
            return false;
        }

        String url = "https://graph.facebook.com/v22.0/" + phoneNumberId.trim() + "/messages";

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        headers.setBearerAuth(token.trim());

        Map<String, Object> payload = Map.of(
                "messaging_product", "whatsapp",
                "to", numeroLimpio,
                "type", "text",
                "text", Map.of("body", mensaje)
        );

        try {
            restTemplate.postForEntity(url, new HttpEntity<>(payload, headers), String.class);
            log.info("Mensaje enviado por WhatsApp a {} para reporte #{}", numeroLimpio, reporteId);
            return true;
        } catch (Exception ex) {
            log.warn("No se pudo enviar mensaje por WhatsApp a {}: {}", numeroLimpio, ex.getMessage());
            return false;
        }
    }

}
