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
                "Puedes consultar el Radar Público de Alerta Ciudadana Abancay.",
                reporte.getId(),
                categoriaLegible,
                severidadLegible,
                ubicacionLegible,
                contacto.nombreEntidad(),
                contacto.telefono(),
                contacto.recomendacion(),
                AVISO_IA_PRIVACIDAD
        );
    }

    public boolean enviarRespuestaWhatsApp(String telefonoDestino, Reporte reporte) {
        String mensaje = construirMensajeOrientacion(reporte);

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
            log.info("Mensaje de orientación enviado por WhatsApp a {} para reporte #{}", numeroLimpio, reporte.getId());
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
            case "PNP" -> new ContactoEntidad(
                    "Policía Nacional del Perú — Comisaría de Abancay",
                    "Emergencias 105 | Comisaría Abancay: (083) 321-073",
                    "Si presencias un delito en curso o peligro inmediato, llama al 105 o acércate a la comisaría más cercana."
            );
            case "SERENAZGO" -> new ContactoEntidad(
                    "Serenazgo Municipal de Abancay",
                    "Central de Seguridad Ciudadana: (083) 321-195",
                    "Corresponde a patrullaje preventivo, alteración del orden, ruidos molestos o apoyo en vía pública."
            );
            case "LIMPIEZA_PUBLICA" -> new ContactoEntidad(
                    "Subgerencia de Limpieza Pública y Ornato — Municipalidad de Abancay",
                    "Municipalidad Provincial de Abancay: (083) 321-195",
                    "Indica la calle o referencia exacta del punto de acumulación de residuos o desmonte para su programación."
            );
            case "SERVICIOS_PUBLICOS" -> new ContactoEntidad(
                    "Servicios Públicos — EMUSAP Abancay / Electro Sur Este",
                    "EMUSAP (Agua/Desagüe): (083) 321-136 | Electro Sur Este (Luz): 0801-71100",
                    "Ten a la mano la referencia del sector o número de suministro si se trata de fuga, corte o poste dañado."
            );
            default -> new ContactoEntidad(
                    "Municipalidad Provincial de Abancay",
                    "Central / Atención al Ciudadano: (083) 321-195",
                    "Corresponde a gestión municipal, infraestructura vial, pistas, veredas, semáforos o tránsito."
            );
        };
    }

    private String formatear(String valor) {
        return valor == null ? "" : valor.replace("_", " ");
    }

    private record ContactoEntidad(String nombreEntidad, String telefono, String recomendacion) {}
}
