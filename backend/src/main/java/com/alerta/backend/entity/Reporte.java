package com.alerta.backend.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "reportes")
public class Reporte {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 60)
    private String categoria; // SEGURIDAD, LIMPIEZA, VIALIDAD, SERVICIOS, OTRO

    @Column(nullable = false, length = 30)
    private String severidad; // ALTA, MEDIA, BAJA

    @Column(nullable = false, length = 60)
    private String entidadDestino; // SERENAZGO, PNP, LIMPIEZA_PUBLICA, MUNICIPALIDAD, SERVICIOS_PUBLICOS

    @Column(length = 160)
    private String ubicacion; // Ej: Av. Díaz Bárcenas, Tamburco, Condebamba

    @Column(nullable = false, length = 1500)
    private String descripcion;

    @Column(length = 1000)
    private String imagenUrl; // Soporta una o varias URLs (imagen/audio/video) separadas por '|'

    @Column(nullable = false, length = 40)
    private String canal; // WHATSAPP, WEB

    @Column(length = 40)
    private String origenContacto;

    @Column(nullable = false)
    private Integer scoreVeracidad; // 0 a 100

    @Column(nullable = false, length = 30)
    private String estado; // PENDIENTE, EN_REVISION, RESUELTO, DESCARTADO

    @Column(length = 500)
    private String notaAtencion;

    @Column(nullable = false)
    private Boolean publico; // true = visible en radar público, false = privado/moderado por Super Admin

    // Nullable para permitir la actualizacion de esquemas con reportes existentes.
    @Column(name = "whatsapp_notificacion_intentada")
    private Boolean whatsappNotificacionIntentada;

    @Column(name = "whatsapp_cerrado")
    private Boolean whatsappCerrado;

    @Column(nullable = false, updatable = false)
    private Instant creadoEn;

    @PrePersist
    protected void onCreate() {
        this.creadoEn = Instant.now();
        if (this.estado == null || this.estado.isBlank()) {
            this.estado = "PENDIENTE";
        }
        if (this.scoreVeracidad == null) {
            this.scoreVeracidad = 50;
        }
        if (this.entidadDestino == null || this.entidadDestino.isBlank()) {
            this.entidadDestino = "MUNICIPALIDAD";
        }
        if (this.publico == null) {
            this.publico = true;
        }
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getCategoria() { return categoria; }
    public void setCategoria(String categoria) { this.categoria = categoria; }

    public String getSeveridad() { return severidad; }
    public void setSeveridad(String severidad) { this.severidad = severidad; }

    public String getEntidadDestino() { return entidadDestino; }
    public void setEntidadDestino(String entidadDestino) { this.entidadDestino = entidadDestino; }

    public String getUbicacion() { return ubicacion; }
    public void setUbicacion(String ubicacion) { this.ubicacion = ubicacion; }

    public String getDescripcion() { return descripcion; }
    public void setDescripcion(String descripcion) { this.descripcion = descripcion; }

    public String getImagenUrl() { return imagenUrl; }
    public void setImagenUrl(String imagenUrl) { this.imagenUrl = imagenUrl; }

    public String getCanal() { return canal; }
    public void setCanal(String canal) { this.canal = canal; }

    public String getOrigenContacto() { return origenContacto; }
    public void setOrigenContacto(String origenContacto) { this.origenContacto = origenContacto; }

    public Integer getScoreVeracidad() { return scoreVeracidad; }
    public void setScoreVeracidad(Integer scoreVeracidad) { this.scoreVeracidad = scoreVeracidad; }

    public String getEstado() { return estado; }
    public void setEstado(String estado) { this.estado = estado; }

    public String getNotaAtencion() { return notaAtencion; }
    public void setNotaAtencion(String notaAtencion) { this.notaAtencion = notaAtencion; }

    public Boolean getPublico() { return publico; }
    public void setPublico(Boolean publico) { this.publico = publico; }

    public Boolean getWhatsappNotificacionIntentada() { return whatsappNotificacionIntentada; }
    public void setWhatsappNotificacionIntentada(Boolean valor) { this.whatsappNotificacionIntentada = valor; }
    public Boolean getWhatsappCerrado() { return whatsappCerrado; }
    public void setWhatsappCerrado(Boolean valor) { this.whatsappCerrado = valor; }

    public Instant getCreadoEn() { return creadoEn; }
    public void setCreadoEn(Instant creadoEn) { this.creadoEn = creadoEn; }
}
