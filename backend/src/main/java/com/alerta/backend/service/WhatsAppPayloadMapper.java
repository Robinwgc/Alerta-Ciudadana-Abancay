package com.alerta.backend.service;

import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Map;

@Component
public class WhatsAppPayloadMapper {

    public record MensajeExtraido(
            String texto,
            String telefono,
            String ubicacion,
            String imagenUrlDirecta,
            String mediaId,
            String mediaUrl
    ) {}

    public MensajeExtraido extraer(Map<String, Object> payload) {
        if (payload == null || payload.isEmpty()) {
            return new MensajeExtraido(null, null, null, null, null, null);
        }

        String texto = extraerTexto(payload);
        String telefono = extraerTelefono(payload);
        String ubicacion = extraerUbicacion(payload);
        String imagenUrlDirecta = (payload.get("imagenUrl") instanceof String img && !img.isBlank())
                ? img.trim()
                : null;

        String mediaId = null;
        String mediaUrl = null;
        Map<?, ?> msg0 = obtenerPrimerMensajeMeta(payload);
        if (imagenUrlDirecta == null && msg0 != null && msg0.get("image") instanceof Map<?, ?> imgMap) {
            if (imgMap.get("id") instanceof String id && !id.isBlank()) {
                mediaId = id.trim();
            }
            if (imgMap.get("url") instanceof String url && !url.isBlank()) {
                mediaUrl = url.trim();
            }
        }

        if ((texto == null || texto.isBlank()) && ubicacion != null) {
            texto = "Ubicacion compartida por WhatsApp (" + ubicacion + ")";
        }

        return new MensajeExtraido(texto, telefono, ubicacion, imagenUrlDirecta, mediaId, mediaUrl);
    }

    private String extraerTexto(Map<String, Object> payload) {
        if (payload.get("mensaje") instanceof String m && !m.isBlank()) return m.trim();
        if (payload.get("descripcion") instanceof String d && !d.isBlank()) return d.trim();
        if (payload.get("text") instanceof String t && !t.isBlank()) return t.trim();

        Map<?, ?> msg0 = obtenerPrimerMensajeMeta(payload);
        if (msg0 == null) return null;

        if (msg0.get("text") instanceof Map<?, ?> textMap
                && textMap.get("body") instanceof String bodyText && !bodyText.isBlank()) {
            return bodyText.trim();
        }

        if (msg0.get("image") instanceof Map<?, ?> imgMap) {
            if (imgMap.get("caption") instanceof String cap && !cap.isBlank()) {
                return cap.trim();
            }
            return "Evidencia fotografica enviada por WhatsApp";
        }

        return null;
    }

    private String extraerTelefono(Map<String, Object> payload) {
        if (payload.get("telefono") instanceof String tel && !tel.isBlank()) return tel.trim();
        if (payload.get("from") instanceof String from && !from.isBlank()) return from.trim();

        Map<?, ?> msg0 = obtenerPrimerMensajeMeta(payload);
        if (msg0 != null && msg0.get("from") instanceof String fromWA && !fromWA.isBlank()) {
            return fromWA.trim();
        }
        return null;
    }

    private String extraerUbicacion(Map<String, Object> payload) {
        if (payload.get("ubicacion") instanceof String u && !u.isBlank()) {
            return u.trim();
        }

        Map<?, ?> msg0 = obtenerPrimerMensajeMeta(payload);
        if (msg0 != null && msg0.get("location") instanceof Map<?, ?> locMap) {
            Object lat = locMap.get("latitude");
            Object lng = locMap.get("longitude");
            if (lat != null && lng != null) {
                String coords = lat + "," + lng;
                if (locMap.get("name") instanceof String nombre && !nombre.isBlank()) {
                    return coords + " (" + nombre.trim() + ")";
                }
                return coords;
            }
        }
        return null;
    }

    private Map<?, ?> obtenerPrimerMensajeMeta(Map<String, Object> payload) {
        if (payload.get("entry") instanceof List<?> entries && !entries.isEmpty()
                && entries.get(0) instanceof Map<?, ?> entry0
                && entry0.get("changes") instanceof List<?> changes && !changes.isEmpty()
                && changes.get(0) instanceof Map<?, ?> change0
                && change0.get("value") instanceof Map<?, ?> valueMap
                && valueMap.get("messages") instanceof List<?> messages && !messages.isEmpty()
                && messages.get(0) instanceof Map<?, ?> msg0) {
            return msg0;
        }
        return null;
    }
}