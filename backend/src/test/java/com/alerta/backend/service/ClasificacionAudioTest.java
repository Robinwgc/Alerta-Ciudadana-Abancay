package com.alerta.backend.service;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.nio.file.Files;
import java.nio.file.Path;

import static org.junit.jupiter.api.Assertions.*;

class ClasificacionAudioTest {
    @TempDir Path carpeta;

    @Test
    void preparaAudiosLocalesSinConfundirImagenesNiUrlsExternas() throws Exception {
        String nombre = "wa_audio_12345678-1234-1234-1234-123456789abc.ogg";
        Files.write(carpeta.resolve(nombre), new byte[]{1, 2, 3});
        var servicio = new ClasificacionService(new VeracidadService(), new DeepSeekService("", "deepseek-flash", 2000), "", "gemini-3.8-flash", 2000);
        var audios = servicio.cargarAudiosLocales("http://localhost/uploads/wa_img_1.jpg|http://localhost/uploads/" + nombre, carpeta);
        assertEquals(1, audios.size());
        assertEquals("audio/ogg", audios.get(0).mimeType());
        assertEquals("AQID", audios.get(0).base64Data());
    }
}
