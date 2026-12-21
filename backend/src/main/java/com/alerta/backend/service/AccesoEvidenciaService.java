package com.alerta.backend.service;

import com.alerta.backend.entity.Reporte;
import com.alerta.backend.repository.ReporteRepository;
import org.springframework.stereotype.Service;
import org.springframework.beans.factory.annotation.Value;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.Base64;
import java.util.Arrays;

@Service
public class AccesoEvidenciaService {
    private final ReporteRepository repo;
    private final String baseUrl;
    private final byte[] clave = new byte[32];
    public AccesoEvidenciaService(ReporteRepository repo, @Value("${app.public-base-url:http://localhost:8080}") String baseUrl) {
        this.repo = repo; this.baseUrl = baseUrl.replaceAll("/+$", ""); new SecureRandom().nextBytes(clave);
    }

    public String firmarParaOperador(Reporte reporte) {
        if (reporte.getImagenUrl() == null) return null;
        long vence = Instant.now().getEpochSecond() + 600;
        return Arrays.stream(reporte.getImagenUrl().split("\\|")) .map(url -> {
            String nombre = nombreLocal(url);
            if (nombre == null) return url;
            String limpio = baseUrl + "/uploads/" + nombre;
            return limpio + "?reporte=" + reporte.getId() + "&vence=" + vence + "&firma=" + firma(nombre, reporte.getId(), vence);
        }).reduce((a, b) -> a + "|" + b).orElse(null);
    }

    public String normalizarParaPublico(String urls) {
        if (urls == null) return null;
        return Arrays.stream(urls.split("\\|"))
                .map(url -> {
                    String nombre = nombreLocal(url);
                    return nombre == null ? url : baseUrl + "/uploads/" + nombre;
                })
                .reduce((a, b) -> a + "|" + b).orElse(null);
    }

    public boolean puedeVer(String nombre, Long reporteId, Long vence, String firma) {
        if (!nombreValido(nombre)) return false;
        if (reporteId != null && vence != null && firma != null && vence >= Instant.now().getEpochSecond()
                && vence <= Instant.now().getEpochSecond() + 600) {
            String esperada = firma(nombre, reporteId, vence);
            if (MessageDigest.isEqual(esperada.getBytes(StandardCharsets.US_ASCII), firma.getBytes(StandardCharsets.US_ASCII))
                    && repo.findById(reporteId).filter(r -> contiene(r, nombre)).isPresent()) return true;
        }
        return repo.buscarPorEvidencia(nombre).stream().anyMatch(r -> contiene(r, nombre)
                && Boolean.TRUE.equals(r.getPublico()) && !"DESCARTADO".equalsIgnoreCase(r.getEstado())
                && r.getScoreVeracidad() != null && r.getScoreVeracidad() >= 35);
    }

    public boolean yaAsignada(String url) {
        String nombre = nombreLocal(url);
        return nombre != null && repo.buscarPorEvidencia(nombre).stream().anyMatch(r -> contiene(r, nombre));
    }

    private boolean contiene(Reporte r, String nombre) {
        return r.getImagenUrl() != null && Arrays.stream(r.getImagenUrl().split("\\|"))
                .anyMatch(url -> nombre.equals(nombreLocal(url)));
    }

    public static String nombreLocal(String url) {
        try {
            String path = URI.create(url.trim()).getPath();
            if (path == null || !path.startsWith("/uploads/")) return null;
            String nombre = path.substring("/uploads/".length());
            return nombreValido(nombre) ? nombre : null;
        } catch (Exception e) { return null; }
    }

    public static boolean nombreValido(String nombre) {
        return nombre != null && nombre.matches("(?:web|wa)_(?:img|audio|video)_[a-f0-9-]{36}(?:\\.[a-z0-9]{1,8})?");
    }

    private String firma(String nombre, Long id, long vence) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(clave, "HmacSHA256"));
            return Base64.getUrlEncoder().withoutPadding().encodeToString(
                    mac.doFinal((nombre + ":" + id + ":" + vence).getBytes(StandardCharsets.UTF_8)));
        } catch (Exception e) { throw new IllegalStateException(e); }
    }
}
