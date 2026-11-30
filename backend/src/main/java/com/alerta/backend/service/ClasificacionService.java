package com.alerta.backend.service;

import com.alerta.backend.dto.ClasificacionResultado;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.HttpStatusCodeException;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestTemplate;

import java.net.URI;
import java.net.URLConnection;
import java.util.ArrayList;
import java.util.Base64;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@Service
public class ClasificacionService {

    private static final int MAX_IMAGE_BYTES = 4 * 1024 * 1024;
    private static final String USER_AGENT = "AlertaCiudadanaAbancay/1.0 (SpringBoot)";

    private final VeracidadService veracidadService;
    private final RestTemplate restTemplate;
    private final String apiKey;
    private final String model;

    public ClasificacionService(
            VeracidadService veracidadService,
            @Value("${app.gemini.api-key:${GEMINI_API_KEY:}}") String apiKey,
            @Value("${app.gemini.model:${GEMINI_MODEL:gemini-3.8-flash}}") String model,
            @Value("${app.gemini.timeout-ms:${GEMINI_TIMEOUT_MS:7000}}") int timeoutMs
    ) {
        this.veracidadService = veracidadService;
        this.apiKey = apiKey == null ? "" : apiKey.trim();
        this.model = (model == null || model.isBlank()) ? "gemini-3.8-flash" : model.trim();

        int timeoutEfectivo = Math.max(timeoutMs, 2000);
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(timeoutEfectivo);
        factory.setReadTimeout(timeoutEfectivo);
        this.restTemplate = new RestTemplate(factory);
    }

    public ClasificacionResultado clasificar(String descripcion, String ubicacion, String imagenUrl) {
        int scoreBase = veracidadService.calcularScoreBase(descripcion, ubicacion, imagenUrl);
        ClasificacionResultado resultado;

        if (apiKey.isBlank()) {
            System.out.println("GEMINI_API_KEY esta vacia en ClasificacionService.");
            resultado = clasificarConFallback(descripcion, ubicacion, scoreBase);
            logResultado(resultado);
            return resultado;
        }

        try {
            String descSegura = (descripcion == null) ? "" : descripcion.trim();
            String ubiSegura = (ubicacion == null || ubicacion.isBlank()) ? "NO_ESPECIFICADA" : ubicacion.trim();

            ImagenAdjunta imagenAdjunta = cargarImagenSiEsValida(imagenUrl);
            String tieneImagen = (imagenAdjunta != null)
                    ? "SI (analiza cuidadosamente si la foto coincide con el reporte)"
                    : ((imagenUrl != null && !imagenUrl.isBlank()) ? "URL_NO_DESCARGABLE" : "NO");

            String prompt = "Eres un clasificador y auditor de incidencias ciudadanas en Abancay, Peru.\n"
                    + "Analiza la descripcion, la ubicacion o coordenadas GPS y, si se adjunta imagen, su contenido visual.\n"
                    + "Responde UNICAMENTE en una linea con este formato exacto separado por | :\n"
                    + "CATEGORIA|SEVERIDAD|ENTIDAD_DESTINO|UBICACION_DETECTADA|AJUSTE_SCORE\n\n"
                    + "Valores permitidos:\n"
                    + "- CATEGORIA: SEGURIDAD, LIMPIEZA, VIALIDAD, SERVICIOS, OTRO\n"
                    + "- SEVERIDAD: ALTA, MEDIA, BAJA\n"
                    + "- ENTIDAD_DESTINO: SERENAZGO, PNP, LIMPIEZA_PUBLICA, MUNICIPALIDAD, SERVICIOS_PUBLICOS\n"
                    + "  * Usa SERENAZGO para alteracion del orden publico, peleas/rinas callejeras, disturbios, bulla/ebrios,\n"
                    + "    rondas/apoyo preventivo, acoso o zonas oscuras/inseguridad preventiva.\n"
                    + "  * Usa PNP para delitos graves o flagrantes (robo, asalto, armas, violencia grave, accidentes graves).\n"
                    + "  * Usa LIMPIEZA_PUBLICA para basura, residuos, desmonte, botaderos o malos olores.\n"
                    + "  * Usa SERVICIOS_PUBLICOS para agua, desague, fuga, luz, postes o apagones.\n"
                    + "  * Usa MUNICIPALIDAD para baches, pistas, veredas, semaforos, comercio informal o gestion municipal.\n"
                    + "- UBICACION_DETECTADA: zona, calle, referencia o coordenadas normalizadas de Abancay, o \"NO_ESPECIFICADA\"\n"
                    + "- AJUSTE_SCORE: entero entre -15 y +15.\n"
                    + "  * Usa valores positivos (+5 a +15) si la foto muestra claramente la incidencia descrita o si la ubicacion en Abancay es precisa.\n"
                    + "  * Usa valores negativos (-10 a -15) si se adjunta una imagen que NO corresponde a una incidencia urbana real "
                    + "(por ejemplo mascotas, selfies, memes, interiores domesticos o algo sin relacion con el reporte) o si hay contradiccion.\n\n"
                    + "Descripcion: " + descSegura + "\n"
                    + "Ubicacion o coordenadas provistas: " + ubiSegura + "\n"
                    + "Imagen adjunta: " + tieneImagen;

            List<Object> parts = new ArrayList<>();
            parts.add(Map.of("text", prompt));

            if (imagenAdjunta != null) {
                parts.add(Map.of(
                        "inlineData", Map.of(
                                "mimeType", imagenAdjunta.mimeType(),
                                "data", imagenAdjunta.base64Data()
                        )
                ));
            }

            Map<String, Object> body = new HashMap<>();
            body.put("contents", List.of(Map.of("parts", parts)));
            body.put("generationConfig", Map.of("temperature", 0.2));

            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            HttpEntity<?> requestEntity = new HttpEntity<>(body, headers);

            String url = "https://generativelanguage.googleapis.com/v1beta/models/"
                    + model + ":generateContent?key=" + apiKey;

            ResponseEntity<String> response = ejecutarConReintentos(url, requestEntity, 2);

            String textoRespuesta = extraerTextoGemini(response.getBody());
            if (textoRespuesta != null && !textoRespuesta.isBlank()) {
                ClasificacionResultado parsed = parsearRespuestaGemini(textoRespuesta, ubicacion, scoreBase);
                if (parsed != null) {
                    logResultado(parsed);
                    return parsed;
                } else {
                    System.out.println("Respuesta de Gemini no parseable: " + textoRespuesta);
                }
            } else {
                System.out.println("Respuesta vacia de Gemini: " + response.getBody());
            }
        } catch (Exception e) {
            System.out.println("Fallback rapido tras error/timeout en Gemini: " + e.getMessage());
        }

        resultado = clasificarConFallback(descripcion, ubicacion, scoreBase);
        logResultado(resultado);
        return resultado;
    }

    private ResponseEntity<String> ejecutarConReintentos(
            String url,
            HttpEntity<?> requestEntity,
            int maxIntentos
    ) throws Exception {
        Exception ultimoError = null;
        long esperaMs = 500;

        for (int intento = 1; intento <= maxIntentos; intento++) {
            try {
                return restTemplate.postForEntity(url, requestEntity, String.class);
            } catch (HttpStatusCodeException e) {
                int status = e.getStatusCode().value();
                if (status == 429) {
                    throw e;
                }
                if (status == 503) {
                    ultimoError = e;
                    System.out.println("Gemini ocupado (HTTP 503, intento "
                            + intento + "/" + maxIntentos + "), reintentando en " + esperaMs + "ms...");
                    if (intento < maxIntentos) {
                        Thread.sleep(esperaMs);
                        esperaMs *= 2;
                    }
                } else {
                    throw e;
                }
            } catch (ResourceAccessException e) {
                ultimoError = e;
                System.out.println("Timeout/conexion con Gemini (intento "
                        + intento + "/" + maxIntentos + "), reintentando en " + esperaMs + "ms...");
                if (intento < maxIntentos) {
                    Thread.sleep(esperaMs);
                    esperaMs *= 2;
                }
            }
        }
        throw ultimoError;
    }

    private void logResultado(ClasificacionResultado r) {
        System.out.println("Clasificado con: " + r.fuenteClasificacion()
                + " | cat=" + r.categoria()
                + " | sev=" + r.severidad()
                + " | ent=" + r.entidadDestino()
                + " | ubi=" + r.ubicacion()
                + " | score=" + r.scoreVeracidad());
    }

    private ImagenAdjunta cargarImagenSiEsValida(String imagenUrl) {
        if (imagenUrl == null || imagenUrl.isBlank()) {
            return null;
        }
        String primeraUrl = imagenUrl.split("\\|")[0].trim();
        if (primeraUrl.isBlank()) {
            return null;
        }

        if (primeraUrl.startsWith("data:image/") && primeraUrl.contains(";base64,")) {
            try {
                int commaIdx = primeraUrl.indexOf(";base64,");
                String mimeType = primeraUrl.substring(5, commaIdx);
                String base64Part = primeraUrl.substring(commaIdx + 8).trim();
                byte[] decoded = Base64.getDecoder().decode(base64Part);
                if (decoded.length == 0 || decoded.length > MAX_IMAGE_BYTES) {
                    return null;
                }
                return new ImagenAdjunta(mimeType, Base64.getEncoder().encodeToString(decoded));
            } catch (Exception ignored) {
                return null;
            }
        }

        if (!primeraUrl.startsWith("http://") && !primeraUrl.startsWith("https://")) {
            return null;
        }

        try {
            URI uri = URI.create(primeraUrl);
            HttpHeaders reqHeaders = new HttpHeaders();
            reqHeaders.set("User-Agent", USER_AGENT);
            reqHeaders.set("Accept", "image/*,*/*;q=0.8");

            ResponseEntity<byte[]> imgResp = restTemplate.exchange(
                    uri, HttpMethod.GET, new HttpEntity<Void>(reqHeaders), byte[].class
            );
            byte[] bytes = imgResp.getBody();
            if (bytes == null || bytes.length == 0 || bytes.length > MAX_IMAGE_BYTES) {
                return null;
            }

            String mimeType = null;
            if (imgResp.getHeaders().getContentType() != null) {
                String ct = imgResp.getHeaders().getContentType().toString();
                int semi = ct.indexOf(';');
                mimeType = (semi > 0) ? ct.substring(0, semi).trim() : ct.trim();
            }
            if (mimeType == null || !mimeType.startsWith("image/")) {
                String guessed = URLConnection.guessContentTypeFromName(uri.getPath());
                mimeType = (guessed != null && guessed.startsWith("image/")) ? guessed : "image/jpeg";
            }

            String base64 = Base64.getEncoder().encodeToString(bytes);
            return new ImagenAdjunta(mimeType, base64);
        } catch (Exception e) {
            System.out.println("No se pudo descargar imagen (" + primeraUrl + "): " + e.getMessage());
            return null;
        }
    }

    private ClasificacionResultado clasificarConFallback(String descripcion, String ubicacion, int scoreBase) {
        String texto = ((descripcion == null ? "" : descripcion) + " " + (ubicacion == null ? "" : ubicacion))
                .toLowerCase(Locale.ROOT);

        String categoria = "OTRO";
        String severidad = "MEDIA";
        String entidad = "MUNICIPALIDAD";

        if (contieneAlguno(texto, "robo", "asalto", "arma", "secuestro", "balacera", "emergencia")) {
            categoria = "SEGURIDAD";
            severidad = "ALTA";
            entidad = "PNP";
        } else if (contieneAlguno(texto, "serenazgo", "pelea", "riña", "disturbio", "ebrio", "borracho", "bulla", "escandalo", "escándalo", "acoso", "ronda", "patrulla", "sospechoso", "pandilla", "violencia")) {
            categoria = "SEGURIDAD";
            severidad = contieneAlguno(texto, "pelea", "riña", "disturbio", "violencia", "acoso") ? "ALTA" : "MEDIA";
            entidad = "SERENAZGO";
        } else if (contieneAlguno(texto, "basura", "residuos", "desmonte", "reciclaje", "botadero", "olor")) {
            categoria = "LIMPIEZA";
            severidad = "MEDIA";
            entidad = "LIMPIEZA_PUBLICA";
        } else if (contieneAlguno(texto, "bache", "hueco", "pista", "semaforo", "semáforo", "transito", "tránsito", "vereda", "accidente")) {
            categoria = "VIALIDAD";
            severidad = contieneAlguno(texto, "accidente", "choque", "atropello") ? "ALTA" : "MEDIA";
            entidad = "MUNICIPALIDAD";
        } else if (contieneAlguno(texto, "agua", "desague", "desagüe", "luz", "poste", "apagon", "apagón", "fuga")) {
            categoria = "SERVICIOS";
            severidad = contieneAlguno(texto, "desague", "desagüe", "poste", "fuga") ? "ALTA" : "MEDIA";
            entidad = "SERVICIOS_PUBLICOS";
        }

        String ubicacionFinal = (ubicacion != null && !ubicacion.isBlank())
                ? ubicacion.trim()
                : detectarZonaAbancay(texto);

        return new ClasificacionResultado(
                categoria,
                severidad,
                entidad,
                ubicacionFinal,
                scoreBase,
                "FALLBACK"
        );
    }

    private String detectarZonaAbancay(String textoLower) {
        if (textoLower.contains("tamburco")) return "Tamburco, Abancay";
        if (textoLower.contains("condebamba")) return "Condebamba, Abancay";
        if (textoLower.contains("patibamba")) return "Patibamba, Abancay";
        if (textoLower.contains("las americas") || textoLower.contains("las américas")) return "Las Américas, Abancay";
        if (textoLower.contains("diaz barcenas") || textoLower.contains("díaz bárcenas")) return "Av. Díaz Bárcenas, Abancay";
        return "Abancay";
    }

    private boolean contieneAlguno(String texto, String... palabras) {
        for (String palabra : palabras) {
            if (texto.contains(palabra)) {
                return true;
            }
        }
        return false;
    }

    private String extraerTextoGemini(String rawJson) {
        if (rawJson == null || rawJson.isBlank()) return null;

        int candidatesIdx = rawJson.indexOf("\"candidates\"");
        int searchStart = (candidatesIdx != -1) ? candidatesIdx : 0;
        int idxText = rawJson.indexOf("\"text\"", searchStart);
        if (idxText == -1) return null;

        int idxColon = rawJson.indexOf(':', idxText + 6);
        if (idxColon == -1) return null;

        int firstQuote = rawJson.indexOf('"', idxColon + 1);
        if (firstQuote == -1) return null;

        StringBuilder sb = new StringBuilder();
        boolean escaped = false;
        for (int i = firstQuote + 1; i < rawJson.length(); i++) {
            char c = rawJson.charAt(i);
            if (escaped) {
                if (c == 'n') sb.append('\n');
                else if (c == 'r') sb.append('\r');
                else if (c == 't') sb.append('\t');
                else sb.append(c);
                escaped = false;
            } else if (c == '\\') {
                escaped = true;
            } else if (c == '"') {
                break;
            } else {
                sb.append(c);
            }
        }
        return sb.toString().trim();
    }

    private ClasificacionResultado parsearRespuestaGemini(String raw, String ubicacionOriginal, int scoreBase) {
        String linea = raw.lines()
                .map(String::trim)
                .filter(l -> l.contains("|"))
                .findFirst()
                .orElse(null);

        if (linea == null) return null;

        String[] partes = linea.split("\\|");
        if (partes.length < 4) return null;

        String categoria = normalizarCategoria(partes[0].trim());
        String severidad = normalizarSeveridad(partes[1].trim());
        String entidad = normalizarEntidad(partes[2].trim());
        String ubicacionDetectada = partes[3].trim();

        int ajuste = 0;
        if (partes.length >= 5) {
            try {
                ajuste = Integer.parseInt(partes[4].trim().replace("+", ""));
                ajuste = Math.max(-15, Math.min(15, ajuste));
            } catch (NumberFormatException ignored) {
                ajuste = 0;
            }
        }

        String ubicacionFinal = (ubicacionOriginal != null && !ubicacionOriginal.isBlank())
                ? ubicacionOriginal.trim()
                : ("NO_ESPECIFICADA".equalsIgnoreCase(ubicacionDetectada) ? "Abancay" : ubicacionDetectada);

        int scoreFinal = Math.max(0, Math.min(100, scoreBase + ajuste));

        return new ClasificacionResultado(
                categoria,
                severidad,
                entidad,
                ubicacionFinal,
                scoreFinal,
                "GEMINI"
        );
    }

    private String normalizarCategoria(String valor) {
        String upper = valor.toUpperCase(Locale.ROOT);
        return switch (upper) {
            case "SEGURIDAD", "LIMPIEZA", "VIALIDAD", "SERVICIOS", "OTRO" -> upper;
            default -> "OTRO";
        };
    }

    private String normalizarSeveridad(String valor) {
        String upper = valor.toUpperCase(Locale.ROOT);
        return switch (upper) {
            case "ALTA", "MEDIA", "BAJA" -> upper;
            default -> "MEDIA";
        };
    }

    private String normalizarEntidad(String valor) {
        String upper = valor.toUpperCase(Locale.ROOT);
        return switch (upper) {
            case "SERENAZGO", "PNP", "LIMPIEZA_PUBLICA", "MUNICIPALIDAD", "SERVICIOS_PUBLICOS" -> upper;
            default -> "MUNICIPALIDAD";
        };
    }

    private record ImagenAdjunta(String mimeType, String base64Data) {}
}