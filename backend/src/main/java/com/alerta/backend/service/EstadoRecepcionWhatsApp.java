package com.alerta.backend.service;

import org.springframework.stereotype.Component;
import java.util.concurrent.atomic.AtomicInteger;

@Component
public class EstadoRecepcionWhatsApp {
    private final AtomicInteger mensajesEnCurso = new AtomicInteger();
    public void iniciar() { mensajesEnCurso.incrementAndGet(); }
    public void finalizar() { mensajesEnCurso.decrementAndGet(); }
    public boolean hayMensajesEnCurso() { return mensajesEnCurso.get() > 0; }
}
