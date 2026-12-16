package com.alerta.backend.service;

import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class ReglasAgrupacionWhatsAppTest {
    @Test
    void conservaDescripcionAlLlegarAudioYAgregaTextoDiferente() {
        assertEquals("Incendio", AgrupacionWhatsApp.combinarDescripciones("Incendio", "Nota de audio enviada por WhatsApp"));
        assertEquals("Incendio | Hay humo", AgrupacionWhatsApp.combinarDescripciones("Incendio", "Hay humo"));
        assertEquals("Incendio en casa", AgrupacionWhatsApp.combinarDescripciones("Incendio", "Incendio en casa"));
        assertEquals("Incendio", AgrupacionWhatsApp.combinarDescripciones("Evidencia fotografica enviada por WhatsApp", "Incendio"));
    }

    @Test
    void evitaDuplicarArchivosYNormalizaContactos() {
        assertEquals("foto.jpg|audio.ogg", AgrupacionWhatsApp.combinarUrls("foto.jpg", "foto.jpg|audio.ogg"));
        assertEquals("51987654321", AgrupacionWhatsApp.normalizarContacto("987 654 321"));
        assertTrue(AgrupacionWhatsApp.esDescripcionGenerica("Nota de audio enviada por WhatsApp"));
        assertFalse(AgrupacionWhatsApp.esDescripcionGenerica("Incendio"));
    }
}
