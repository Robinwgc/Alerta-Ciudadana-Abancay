package com.alerta.backend.service;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockMultipartFile;

import static org.junit.jupiter.api.Assertions.assertThrows;

class AlmacenamientoEvidenciaServiceTest {
    private final AlmacenamientoEvidenciaService servicio = new AlmacenamientoEvidenciaService("http://localhost:8080");

    @Test
    void rechazaArchivosVaciosOTiposNoAdmitidos() {
        assertThrows(IllegalArgumentException.class, () -> servicio.guardar(null));
        assertThrows(IllegalArgumentException.class, () -> servicio.guardar(
                new MockMultipartFile("archivo", "vacio.jpg", "image/jpeg", new byte[0])));
        assertThrows(IllegalArgumentException.class, () -> servicio.guardar(
                new MockMultipartFile("archivo", "documento.txt", "text/plain", new byte[]{1})));
    }
}
