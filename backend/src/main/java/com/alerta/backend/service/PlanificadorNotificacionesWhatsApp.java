package com.alerta.backend.service;

import jakarta.annotation.PreDestroy;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.ScheduledFuture;
import java.util.concurrent.TimeUnit;

/** Agrupa las actualizaciones recientes antes de solicitar una única orientación. */
@Service
public class PlanificadorNotificacionesWhatsApp {
    private record Pendiente(Object marca, ScheduledFuture<?> tarea) {}
    private final NotificacionConsolidadaService notificaciones;
    private final EstadoRecepcionWhatsApp recepcion;
    private final long esperaMs;
    private final ScheduledExecutorService scheduler = Executors.newSingleThreadScheduledExecutor();
    private final ConcurrentHashMap<Long, Pendiente> pendientes = new ConcurrentHashMap<>();

    @Autowired
    public PlanificadorNotificacionesWhatsApp(NotificacionConsolidadaService notificaciones, EstadoRecepcionWhatsApp recepcion) {
        this(notificaciones, recepcion, 20000);
    }

    PlanificadorNotificacionesWhatsApp(NotificacionConsolidadaService notificaciones, EstadoRecepcionWhatsApp recepcion, long esperaMs) {
        this.notificaciones = notificaciones;
        this.recepcion = recepcion;
        this.esperaMs = esperaMs;
    }

    public void programar(Long reporteId, String contacto) {
        if (reporteId == null || contacto == null || contacto.isBlank()) return;
        pendientes.compute(reporteId, (id, actual) -> {
            if (actual != null && actual.tarea() != null && !actual.tarea().isDone()) actual.tarea().cancel(false);
            Object marca = new Object();
            ScheduledFuture<?> tarea = scheduler.schedule(() -> {
                try {
                    if (recepcion.hayMensajesEnCurso()) {
                        programar(id, contacto);
                        return;
                    }
                    notificaciones.enviarUnaVez(id, contacto);
                } finally {
                    pendientes.computeIfPresent(id, (clave, pendiente) -> pendiente.marca() == marca ? null : pendiente);
                }
            }, esperaMs, TimeUnit.MILLISECONDS);
            return new Pendiente(marca, tarea);
        });
    }

    @PreDestroy
    void detener() { scheduler.shutdownNow(); }
}
