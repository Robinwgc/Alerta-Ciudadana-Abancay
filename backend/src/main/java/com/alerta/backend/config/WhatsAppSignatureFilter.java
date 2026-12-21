package com.alerta.backend.config;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ReadListener;
import jakarta.servlet.ServletException;
import jakarta.servlet.ServletInputStream;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletRequestWrapper;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.util.HexFormat;

/** Valida la firma de Meta antes de procesar eventos recibidos por WhatsApp. */
@Component
public class WhatsAppSignatureFilter extends OncePerRequestFilter {
    private static final Logger log = LoggerFactory.getLogger(WhatsAppSignatureFilter.class);
    private final boolean required;
    private final String appSecret;

    public WhatsAppSignatureFilter(@Value("${app.whatsapp.signature-required:false}") boolean required,
                                   @Value("${app.whatsapp.app-secret:}") String appSecret) {
        if (required && appSecret.isBlank()) {
            throw new IllegalStateException("WHATSAPP_APP_SECRET es obligatorio cuando se exige la firma");
        }
        this.required = required;
        this.appSecret = appSecret;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        return !required || !"POST".equals(request.getMethod())
                || !"/api/webhook/whatsapp".equals(request.getRequestURI());
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        byte[] body = request.getInputStream().readNBytes(1024 * 1024 + 1);
        if (body.length > 1024 * 1024) {
            response.sendError(HttpServletResponse.SC_REQUEST_ENTITY_TOO_LARGE);
            return;
        }
        String signature = request.getHeader("X-Hub-Signature-256");
        if (!validSignature(body, signature)) {
            log.warn("Webhook de WhatsApp rechazado: firma ausente o invalida");
            response.sendError(HttpServletResponse.SC_FORBIDDEN);
            return;
        }
        chain.doFilter(new HttpServletRequestWrapper(request) {
            @Override public ServletInputStream getInputStream() {
                ByteArrayInputStream input = new ByteArrayInputStream(body);
                return new ServletInputStream() {
                    @Override public boolean isFinished() { return input.available() == 0; }
                    @Override public boolean isReady() { return true; }
                    @Override public void setReadListener(ReadListener listener) { throw new UnsupportedOperationException(); }
                    @Override public int read() { return input.read(); }
                };
            }
        }, response);
    }

    private boolean validSignature(byte[] body, String signature) throws ServletException {
        if (signature == null || !signature.matches("sha256=[0-9a-fA-F]{64}")) return false;
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(appSecret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            return MessageDigest.isEqual(mac.doFinal(body), HexFormat.of().parseHex(signature.substring(7)));
        } catch (GeneralSecurityException ex) {
            throw new ServletException("No se pudo verificar la firma del webhook", ex);
        }
    }
}
