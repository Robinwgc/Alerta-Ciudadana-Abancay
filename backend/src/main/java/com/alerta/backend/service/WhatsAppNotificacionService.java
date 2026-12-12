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

    private static final String AVISO_IA_PRIVACIDAD =
            "🔒 *Aviso de Privacidad y Uso de IA:* Este reporte es procesado automáticamente " +
            "con Inteligencia Artificial para clasificar la incidencia y orientarte a la entidad " +
            "competente. Puede utilizar Groq, Google Gemini, OpenRouter y, si esta habilitado, DeepSeek. " +
            "Los datos enviados se utilizan para la gestion y monitoreo ciudadano.";

    private final AppProperties appProperties;
    private final RestTemplate restTemplate = new RestTemplate();

    public WhatsAppNotificacionService(AppProperties appProperties) {
        this.appProperties = appProperties;
    }

    public String construirMensajeOrientacion(Reporte reporte) {
        if (ReglasEmergencia.esSensible(reporte.getCategoria()) || "CEM_LINEA_100".equalsIgnoreCase(reporte.getEntidadDestino())) {
            return "Tu reporte fue registrado. Si puedes hacerlo de forma segura, llama a la Línea 100 para orientación confidencial; "
                    + "en peligro inmediato llama al 105 y, si hay heridos, al 106. El sistema no ha avisado a estas entidades.";
        }
        String entidad = reporte.getEntidadDestino() != null
                ? reporte.getEntidadDestino().trim().toUpperCase()
                : "MUNICIPALIDAD";

        ContactoEntidad contacto = obtenerContactoAbancay(entidad);
        String categoriaLegible = formatear(reporte.getCategoria());
        String severidadLegible = formatear(reporte.getSeveridad());
        String ubicacionLegible = (reporte.getUbicacion() != null && !reporte.getUbicacion().isBlank())
                ? reporte.getUbicacion().trim()
                : "Abancay";

        return String.format(
                "🚨 *Alerta Ciudadana Abancay — Registro #%d*\n\n" +
                "Tu reporte fue analizado y clasificado:\n" +
                "• *Tipo de incidencia:* %s\n" +
                "• *Severidad:* %s\n" +
                "• *Ubicación:* %s\n\n" +
                "🏛️ *Entidad sugerida:* %s\n" +
                "📞 *Teléfono / Canal de contacto:* %s\n" +
                "💡 *Orientación:* %s\n\n" +
                "⚠️ Este sistema no ha enviado un aviso a la entidad. Si hay peligro inmediato, llama directamente a emergencias.\n\n" +
                "%s\n\n" +
                "%s",
                reporte.getId(),
                categoriaLegible,
                severidadLegible,
                ubicacionLegible,
                contacto.nombreEntidad(),
                contacto.telefono(),
                contacto.recomendacion(),
                AVISO_IA_PRIVACIDAD,
                Boolean.TRUE.equals(reporte.getPublico())
                        ? "Puedes consultar el Radar Público de Alerta Ciudadana Abancay."
                        : "Este reporte no está publicado en el Radar Público."
        );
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

    private ContactoEntidad obtenerContactoAbancay(String entidad) {
        return switch (entidad) {
            case "BOMBEROS" -> new ContactoEntidad(
                    "Cuerpo General de Bomberos Voluntarios del Perú",
                    "Emergencias: 116",
                    "Ante un incendio o humo peligroso, aléjate de la zona y llama al 116."
            );
            case "POR_REVISAR" -> new ContactoEntidad(
                    "Pendiente de revisión",
                    "En caso de incendio: 116 | Emergencia policial: 105",
                    "No hay información suficiente para sugerir una entidad. Si existe peligro inmediato, llama directamente a emergencias."
            );
            case "SAMU" -> new ContactoEntidad(
                    "Sistema de Atención Móvil de Urgencia — SAMU Abancay",
                    "Emergencias: 106 | Abancay: (083) 780-041",
                    "Llama al 106 si hay heridos o una urgencia médica. En accidentes viales avisa también a la Policía al 105; si se requiere rescate, a Bomberos al 116."
            );
            case "DEFENSA_CIVIL" -> new ContactoEntidad(
                    "Defensa Civil y Centro de Operaciones de Emergencia de Abancay",
                    "Defensa Civil: 115 | COEP Abancay: 979 775 215 / 982 442 141",
                    "Aléjate del peligro y llama a los servicios de emergencia si hay riesgo inmediato."
            );
            case "PNP" -> new ContactoEntidad(
                    "Policía Nacional del Perú — Comisaría de Abancay",
                    "Emergencias: 105 | Si hay heridos: SAMU 106",
                    "Si hay armas, no te acerques; llama al 105 desde un lugar seguro. Si hay heridos, llama también al 106."
            );
            case "SERENAZGO" -> new ContactoEntidad(
                    "Serenazgo Municipal de Abancay",
                    "Serenazgo: 930 339 421 / (083) 781-644",
                    "Corresponde a patrullaje preventivo, alteración del orden, ruidos molestos o apoyo en vía pública."
            );
            case "LIMPIEZA_PUBLICA" -> new ContactoEntidad(
                    "Subgerencia de Limpieza Pública y Ornato — Municipalidad de Abancay",
                    "Municipalidad Provincial de Abancay: consulta sus canales de atención oficiales",
                    "Indica la calle o referencia exacta del punto de acumulación de residuos o desmonte para su programación."
            );
            case "SERVICIOS_PUBLICOS" -> new ContactoEntidad(
                    "Servicios Públicos — EMUSAP Abancay / Electro Sur Este",
                    "Empresa de agua: (083) 321-080 | Electro Sur Este: (083) 321-148",
                    "Ten a la mano la referencia del sector o número de suministro si se trata de fuga, corte o poste dañado."
            );
            default -> new ContactoEntidad(
                    "Municipalidad Provincial de Abancay",
                    "Municipalidad Provincial de Abancay: consulta sus canales de atención oficiales",
                    "Corresponde a gestión municipal, infraestructura vial, pistas, veredas, semáforos o tránsito."
            );
        };
    }

    private String formatear(String valor) {
        return valor == null ? "" : valor.replace("_", " ");
    }

    private record ContactoEntidad(String nombreEntidad, String telefono, String recomendacion) {}
}
