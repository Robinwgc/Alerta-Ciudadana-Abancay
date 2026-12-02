package com.alerta.backend.controller;

import com.alerta.backend.dto.ReporteDetalleResponse;
import com.alerta.backend.dto.ReporteRequest;
import com.alerta.backend.service.ReporteService;
import com.alerta.backend.service.WhatsAppMediaService;
import com.alerta.backend.service.WhatsAppNotificacionService;
import com.alerta.backend.service.WhatsAppPayloadMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/webhook/whatsapp")
@CrossOrigin(origins = "*")
public class WebhookController {

    private final ReporteService reporteService;
    private final WhatsAppMediaService whatsAppMediaService;
    private final WhatsAppPayloadMapper payloadMapper;
    private final WhatsAppNotificacionService whatsAppNotificacionService;
    private final String verifyToken;

    public WebhookController(
            ReporteService reporteService,
            WhatsAppMediaService whatsAppMediaService,
            WhatsAppPayloadMapper payloadMapper,
            WhatsAppNotificacionService whatsAppNotificacionService,
            @Value("${app.whatsapp.verify-token:${WHATSAPP_VERIFY_TOKEN:alerta_abancay_2026}}") String verifyToken
    ) {
        this.reporteService = reporteService;
        this.whatsAppMediaService = whatsAppMediaService;
        this.payloadMapper = payloadMapper;
        this.whatsAppNotificacionService = whatsAppNotificacionService;
        this.verifyToken = verifyToken == null ? "" : verifyToken.trim();
    }

    @GetMapping
    public ResponseEntity<String> verificarWebhook(
            @RequestParam(name = "hub.mode", required = false) String mode,
            @RequestParam(name = "hub.verify_token", required = false) String token,
            @RequestParam(name = "hub.challenge", required = false) String challenge
    ) {
        if ("subscribe".equals(mode) && verifyToken.equals(token)) {
            return ResponseEntity.ok(challenge == null ? "" : challenge);
        }
        return ResponseEntity.status(HttpStatus.FORBIDDEN).body("Token de verificacion invalido");
    }

    @PostMapping
    public ResponseEntity<?> recibirMensaje(@RequestBody Map<String, Object> payload) {
        try {
            WhatsAppPayloadMapper.MensajeExtraido extraido = payloadMapper.extraer(payload);

            if (extraido.texto() == null || extraido.texto().isBlank()) {
                return ResponseEntity.ok(Map.of(
                        "status", "IGNORADO",
                        "motivo", "Evento sin mensaje de texto, multimedia o ubicacion procesable"
                ));
            }

            String imagenUrl = extraido.imagenUrlDirecta();
            if (imagenUrl == null && (extraido.mediaId() != null || extraido.mediaUrl() != null)) {
                imagenUrl = whatsAppMediaService.descargarYGuardarMedia(
                        extraido.mediaId(),
                        extraido.mediaUrl(),
                        extraido.mediaTipo()
                );
            }

            ReporteRequest request = new ReporteRequest(
                    extraido.texto(),
                    extraido.ubicacion(),
                    imagenUrl,
                    "WHATSAPP",
                    extraido.telefono()
            );

            ReporteDetalleResponse creado = reporteService.crearReporte(request);
            String mensajeOrientacion = reporteService.buscarEntidadReporte(creado.id())
                    .map(whatsAppNotificacionService::construirMensajeOrientacion)
                    .orElse("");

            Map<String, Object> respuesta = new LinkedHashMap<>();
            respuesta.put("status", "RECIBIDO");
            respuesta.put("reporteId", creado.id());
            respuesta.put("categoria", creado.categoria());
            respuesta.put("severidad", creado.severidad());
            respuesta.put("entidadDestino", creado.entidadDestino());
            respuesta.put("ubicacion", creado.ubicacion() == null ? "" : creado.ubicacion());
            respuesta.put("imagenUrl", creado.imagenUrl() == null ? "" : creado.imagenUrl());
            respuesta.put("scoreVeracidad", creado.scoreVeracidad());
            respuesta.put("estado", creado.estado());
            respuesta.put("notaAtencion", creado.notaAtencion() == null ? "" : creado.notaAtencion());
            respuesta.put("mensajeOrientacion", mensajeOrientacion);

            return ResponseEntity.status(HttpStatus.CREATED).body(respuesta);
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest().body(Map.of("error", ex.getMessage()));
        }
    }
}