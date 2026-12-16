package com.alerta.backend.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.Instant;

@Entity
@Table(name = "whatsapp_mensajes_procesados")
public class WhatsAppMensajeProcesado {

    @Id
    @Column(name = "mensaje_id", length = 255)
    private String mensajeId;

    @Column(name = "procesado_en", nullable = false)
    private Instant procesadoEn;

    protected WhatsAppMensajeProcesado() {}
}
