package com.alerta.backend.config;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.util.HexFormat;

import static org.junit.jupiter.api.Assertions.*;

class WhatsAppSignatureFilterTest {
    @Test
    void aceptaFirmaCorrectaYRechazaCuerpoModificado() throws Exception {
        String secret = "secreto-de-prueba";
        byte[] body = "{\"entry\":[]}".getBytes(StandardCharsets.UTF_8);
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
        String signature = "sha256=" + HexFormat.of().formatHex(mac.doFinal(body));
        var filter = new WhatsAppSignatureFilter(true, secret);

        var request = new MockHttpServletRequest("POST", "/api/webhook/whatsapp");
        request.setContent(body);
        request.addHeader("X-Hub-Signature-256", signature);
        var response = new MockHttpServletResponse();
        var chain = new MockFilterChain();
        filter.doFilter(request, response, chain);
        assertNotNull(chain.getRequest());
        assertArrayEquals(body, chain.getRequest().getInputStream().readAllBytes());

        var forged = new MockHttpServletRequest("POST", "/api/webhook/whatsapp");
        forged.setContent("{}".getBytes(StandardCharsets.UTF_8));
        forged.addHeader("X-Hub-Signature-256", signature);
        var rejected = new MockHttpServletResponse();
        filter.doFilter(forged, rejected, new MockFilterChain());
        assertEquals(403, rejected.getStatus());
    }

    @Test
    void rechazaConfiguracionSinSecreto() {
        assertThrows(IllegalStateException.class, () -> new WhatsAppSignatureFilter(true, ""));
    }
}
