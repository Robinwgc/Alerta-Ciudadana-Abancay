package com.alerta.backend.controller;

import com.alerta.backend.dto.ReporteDetalleResponse;
import com.alerta.backend.dto.ReporteRequest;
import com.alerta.backend.service.ReporteService;
import com.alerta.backend.service.WhatsAppMediaService;
import com.alerta.backend.service.WhatsAppNotificacionService;
import com.alerta.backend.service.WhatsAppPayloadMapper;
import com.alerta.backend.service.WhatsAppIdempotenciaService;
import com.alerta.backend.service.EstadoRecepcionWhatsApp;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.LinkedHashMap;
import java.util.Map;
import java.util.ArrayList;
import java.util.List;

@RestController
@RequestMapping("/api/webhook/whatsapp")
@CrossOrigin(origins = "*")
public class WebhookController {

    private final ReporteService reporteService;
    private final WhatsAppMediaService whatsAppMediaService;
    private final WhatsAppPayloadMapper payloadMapper;
    private final WhatsAppNotificacionService whatsAppNotificacionService;
    private final WhatsAppIdempotenciaService idempotenciaService;
    private final String verifyToken;
    private final EstadoRecepcionWhatsApp estadoRecepcion;
    private final Object bloqueoRecepcion = new Object();

    @Autowired
    public WebhookController(
            ReporteService reporteService,
            WhatsAppMediaService whatsAppMediaService,
            WhatsAppPayloadMapper payloadMapper,
            WhatsAppNotificacionService whatsAppNotificacionService,
            WhatsAppIdempotenciaService idempotenciaService,
            EstadoRecepcionWhatsApp estadoRecepcion,
            @Value("${app.whatsapp.verify-token:${WHATSAPP_VERIFY_TOKEN:alerta_abancay_2026}}") String verifyToken
    ) {
        this.reporteService = reporteService;
        this.whatsAppMediaService = whatsAppMediaService;
        this.payloadMapper = payloadMapper;
        this.whatsAppNotificacionService = whatsAppNotificacionService;
        this.idempotenciaService = idempotenciaService;
        this.estadoRecepcion = estadoRecepcion;
        this.verifyToken = verifyToken == null ? "" : verifyToken.trim();
    }

    public WebhookController(ReporteService reporteService, WhatsAppMediaService media,
            WhatsAppPayloadMapper mapper, WhatsAppNotificacionService notificacion,
            WhatsAppIdempotenciaService idempotencia, String verifyToken) {
        this(reporteService, media, mapper, notificacion, idempotencia, new EstadoRecepcionWhatsApp(), verifyToken);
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
        // La espera ocurre antes de iniciar la transaccion y tomar una conexion JDBC.
        estadoRecepcion.iniciar();
        try {
            synchronized (bloqueoRecepcion) {
                return procesarWebhook(payload);
            }
        } finally {
            estadoRecepcion.finalizar();
        }
    }

    private ResponseEntity<?> procesarWebhook(Map<String, Object> payload) {
        try {
            List<WhatsAppPayloadMapper.MensajeExtraido> mensajes = payloadMapper.extraerTodos(payload);
            List<ResponseEntity<?>> resultados = new ArrayList<>();
            for (WhatsAppPayloadMapper.MensajeExtraido extraido : mensajes) {
                if (extraido.texto() == null || extraido.texto().isBlank()) continue;
                try {
                    resultados.add(idempotenciaService.procesar(extraido.mensajeId(), extraido.telefono(), () -> procesarMensaje(extraido)));
                } catch (EvidenciaNoDisponible ex) {
                    // El intento completo hizo rollback. Guardar la descripcion en
                    // una transaccion separada y mantener pendiente la evidencia.
                    if (extraido.mensajeId() != null && !extraido.mensajeId().isBlank()) {
                        var parcial = new WhatsAppPayloadMapper.MensajeExtraido(
                                extraido.mensajeId(), extraido.texto(), extraido.telefono(), extraido.ubicacion(),
                                null, null, null, null);
                        idempotenciaService.procesar(extraido.mensajeId() + ":texto", extraido.telefono(),
                                () -> procesarMensaje(parcial));
                    }
                    throw ex;
                }
            }
            if (resultados.isEmpty()) {
                return ResponseEntity.ok(Map.of(
                        "status", "IGNORADO",
                        "motivo", "Evento sin mensaje de texto, multimedia o ubicacion procesable"
                ));
            }

            if (resultados.size() == 1) return resultados.get(0);
            return ResponseEntity.ok(Map.of("status", "RECIBIDO", "mensajesProcesados", resultados.size()));
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest().body(Map.of("error", ex.getMessage()));
        }
    }

    private ResponseEntity<?> procesarMensaje(WhatsAppPayloadMapper.MensajeExtraido extraido) {
            String texto = extraido.texto().trim().toLowerCase(java.util.Locale.ROOT);
            if (extraido.mediaId() == null && extraido.mediaUrl() == null && extraido.ubicacion() == null
                    && (texto.equals("nuevo reporte") || texto.equals("finalizar reporte"))) {
                boolean cerrado = reporteService.cerrarReporteWhatsApp(extraido.telefono());
                String respuesta = texto.equals("nuevo reporte")
                        ? "Listo. Envía la descripción, audio, imágenes y ubicación del nuevo reporte."
                        : (cerrado ? "Listo, cerramos la recepción de este reporte." : "No hay un reporte reciente para finalizar.");
                if (org.springframework.transaction.support.TransactionSynchronizationManager.isActualTransactionActive()) {
                    org.springframework.transaction.support.TransactionSynchronizationManager.registerSynchronization(
                            new org.springframework.transaction.support.TransactionSynchronization() {
                                @Override public void afterCommit() { whatsAppNotificacionService.enviarTextoWhatsApp(extraido.telefono(), respuesta); }
                            });
                } else whatsAppNotificacionService.enviarTextoWhatsApp(extraido.telefono(), respuesta);
                return ResponseEntity.ok(Map.of("status", "COMANDO"));
            }
            String imagenUrl = extraido.imagenUrlDirecta();
            if (imagenUrl == null && (extraido.mediaId() != null || extraido.mediaUrl() != null)) {
                imagenUrl = whatsAppMediaService.descargarYGuardarMedia(
                        extraido.mediaId(),
                        extraido.mediaUrl(),
                        extraido.mediaTipo()
                );
                // No confirmar el webhook ni marcar el mensaje como procesado si
                // falta el archivo: Meta podra volver a intentar la entrega.
                if (imagenUrl == null || imagenUrl.isBlank()) {
                    throw new EvidenciaNoDisponible();
                }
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
    }

    private static class EvidenciaNoDisponible extends IllegalStateException {
        EvidenciaNoDisponible() {
            super("No se pudo descargar la evidencia de WhatsApp; se requiere reintento");
        }
    }
}
