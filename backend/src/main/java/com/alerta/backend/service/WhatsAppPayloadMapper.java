package com.alerta.backend.service;

import org.springframework.stereotype.Component;

import java.util.List;
import java.util.ArrayList;
import java.util.Map;

@Component
public class WhatsAppPayloadMapper {

    public List<MensajeExtraido> extraerTodos(Map<String, Object> payload) {
        if (payload == null || !(payload.get("entry") instanceof List<?> entries)) {
            return List.of(extraer(payload));
        }
        List<MensajeExtraido> mensajes = new ArrayList<>();
        for (Object entry : entries) {
            if (!(entry instanceof Map<?, ?> e) || !(e.get("changes") instanceof List<?> changes)) continue;
            for (Object change : changes) {
                if (!(change instanceof Map<?, ?> c) || !(c.get("value") instanceof Map<?, ?> value)
                        || !(value.get("messages") instanceof List<?> items)) continue;
                for (Object item : items) {
                    if (item instanceof Map<?, ?> mensaje) {
                        mensajes.add(extraer(Map.of("entry", List.of(Map.of("changes", List.of(
                                Map.of("value", Map.of("messages", List.of(mensaje)))))))));
                    }
                }
            }
        }
        return mensajes;
    }

    public record MensajeExtraido(
            String mensajeId,
            String texto,
            String telefono,
            String ubicacion,
            String imagenUrlDirecta,
            String mediaId,
            String mediaUrl,
            String mediaTipo
    ) {}

    public MensajeExtraido extraer(Map<String, Object> payload) {
        if (payload == null || payload.isEmpty()) {
            return new MensajeExtraido(null, null, null, null, null, null, null, null);
        }

        String texto = extraerTexto(payload);
        String telefono = extraerTelefono(payload);
        String ubicacion = extraerUbicacion(payload);
        String imagenUrlDirecta = (payload.get("imagenUrl") instanceof String img && !img.isBlank())
                ? img.trim()
                : null;

        String mediaId = null;
        String mediaUrl = null;
        String mediaTipo = null;

        Map<?, ?> msg0 = obtenerPrimerMensajeMeta(payload);
        if (imagenUrlDirecta == null && msg0 != null) {
            if (msg0.get("image") instanceof Map<?, ?> imgMap) {
                mediaTipo = "IMAGE";
                mediaId = extraerString(imgMap, "id");
                mediaUrl = extraerString(imgMap, "url");
            } else if (msg0.get("video") instanceof Map<?, ?> vidMap) {
                mediaTipo = "VIDEO";
                mediaId = extraerString(vidMap, "id");
                mediaUrl = extraerString(vidMap, "url");
            } else if (msg0.get("audio") instanceof Map<?, ?> audMap) {
                mediaTipo = "AUDIO";
                mediaId = extraerString(audMap, "id");
                mediaUrl = extraerString(audMap, "url");
            }
        }

        if ((texto == null || texto.isBlank()) && ubicacion != null) {
            texto = "Ubicacion compartida por WhatsApp (" + ubicacion + ")";
        }

        return new MensajeExtraido(
                msg0 == null ? null : extraerString(msg0, "id"),
                texto,
                telefono,
                ubicacion,
                imagenUrlDirecta,
                mediaId,
                mediaUrl,
                mediaTipo
        );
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
            String cap = extraerString(imgMap, "caption");
            return (cap != null) ? cap : "Evidencia fotografica enviada por WhatsApp";
        }

        if (msg0.get("video") instanceof Map<?, ?> vidMap) {
            String cap = extraerString(vidMap, "caption");
            return (cap != null) ? cap : "Evidencia en video enviada por WhatsApp";
        }

        if (msg0.get("audio") instanceof Map<?, ?> audMap) {
            String cap = extraerString(audMap, "caption");
            return (cap != null) ? cap : "Nota de audio enviada por WhatsApp";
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

    private String extraerString(Map<?, ?> mapa, String clave) {
        if (mapa.get(clave) instanceof String s && !s.isBlank()) {
            return s.trim();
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
