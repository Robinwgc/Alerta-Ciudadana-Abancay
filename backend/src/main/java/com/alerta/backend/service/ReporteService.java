package com.alerta.backend.service;

import com.alerta.backend.dto.ClasificacionResultado;
import com.alerta.backend.dto.ReporteDetalleResponse;
import com.alerta.backend.dto.ReportePublicoResponse;
import com.alerta.backend.dto.ReporteRequest;
import com.alerta.backend.entity.Reporte;
import com.alerta.backend.repository.ReporteRepository;
import org.springframework.context.annotation.Lazy;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Locale;
import java.util.Objects;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.ScheduledFuture;
import java.util.concurrent.TimeUnit;

@Service
public class ReporteService {

    private record NotificacionPendiente(String telefono, String huellaEstado, ScheduledFuture<?> tarea) {}

    private final ReporteRepository reporteRepository;
    private final ClasificacionService clasificacionService;
    private final DerivacionService derivacionService;
    private final WhatsAppNotificacionService whatsAppNotificacionService;
    private final ReporteService self;
    private final Object whatsappLock = new Object();

    private final ScheduledExecutorService scheduler = Executors.newSingleThreadScheduledExecutor();
    private final ConcurrentHashMap<Long, NotificacionPendiente> notificacionesProgramadas = new ConcurrentHashMap<>();
    private final ConcurrentHashMap<Long, String> ultimaHuellaEnviada = new ConcurrentHashMap<>();

    public ReporteService(
            ReporteRepository reporteRepository,
            ClasificacionService clasificacionService,
            DerivacionService derivacionService,
            WhatsAppNotificacionService whatsAppNotificacionService,
            @Lazy ReporteService self
    ) {
        this.reporteRepository = reporteRepository;
        this.clasificacionService = clasificacionService;
        this.derivacionService = derivacionService;
        this.whatsAppNotificacionService = whatsAppNotificacionService;
        this.self = self;
    }

    public ReporteDetalleResponse crearReporte(ReporteRequest request) {
        if (request == null || request.descripcion() == null || request.descripcion().isBlank()) {
            throw new IllegalArgumentException("La descripcion del reporte es obligatoria");
        }

        String canalNormalizado = (request.canal() == null || request.canal().isBlank())
                ? "WEB"
                : request.canal().trim().toUpperCase(Locale.ROOT);

        String contacto = normalizarContacto(request.origenContacto());

        ReporteDetalleResponse respuesta;
        if ("WHATSAPP".equals(canalNormalizado)) {
            synchronized (whatsappLock) {
                respuesta = self.procesarCreacionReporte(request, canalNormalizado, contacto);
            }
            programarNotificacionConsolidadaWhatsApp(respuesta.id(), contacto);
            return respuesta;
        }

        ReporteDetalleResponse creadaWeb = self.procesarCreacionReporte(request, canalNormalizado, contacto);
        if (contacto != null && !contacto.isBlank()) {
            reporteRepository.findById(creadaWeb.id())
                    .ifPresent(rep -> whatsAppNotificacionService.enviarRespuestaWhatsApp(contacto, rep));
        }
        return creadaWeb;
    }

    private void programarNotificacionConsolidadaWhatsApp(Long reporteId, String contacto) {
        if (reporteId == null || contacto == null || contacto.isBlank()) {
            return;
        }

        notificacionesProgramadas.compute(reporteId, (id, actual) -> {
            if (actual != null && actual.tarea() != null && !actual.tarea().isDone()) {
                actual.tarea().cancel(false);
            }

            ScheduledFuture<?> futura = scheduler.schedule(() -> {
                try {
                    reporteRepository.findById(id).ifPresent(rep -> {
                        String huellaActual = construirHuellaNotificacion(rep);
                        String huellaPrevia = ultimaHuellaEnviada.get(id);
                        if (!Objects.equals(huellaActual, huellaPrevia)) {
                            boolean enviado = whatsAppNotificacionService.enviarRespuestaWhatsApp(contacto, rep);
                            if (enviado) {
                                ultimaHuellaEnviada.put(id, huellaActual);
                            }
                        }
                    });
                } finally {
                    notificacionesProgramadas.remove(id);
                }
            }, 2500, TimeUnit.MILLISECONDS);

            return new NotificacionPendiente(contacto, "", futura);
        });
    }

    private String construirHuellaNotificacion(Reporte rep) {
        return String.join("||",
                Objects.toString(rep.getCategoria(), ""),
                Objects.toString(rep.getSeveridad(), ""),
                Objects.toString(rep.getEntidadDestino(), ""),
                Objects.toString(rep.getUbicacion(), ""),
                Objects.toString(rep.getDescripcion(), ""),
                Objects.toString(rep.getImagenUrl(), "")
        );
    }

    @Transactional(readOnly = true)
    public Optional<Reporte> buscarEntidadReporte(Long id) {
        return reporteRepository.findById(id);
    }

    @Transactional
    public ReporteDetalleResponse procesarCreacionReporte(
            ReporteRequest request,
            String canalNormalizado,
            String contacto
    ) {
        boolean esSoloUbicacion = request.descripcion().startsWith("Ubicacion compartida por WhatsApp");

        if ("WHATSAPP".equals(canalNormalizado)) {
            Optional<Reporte> ultimoOpt = reporteRepository.findTopByCanalOrderByIdDesc("WHATSAPP");

            if (ultimoOpt.isPresent()) {
                Reporte previo = ultimoOpt.get();
                Instant referenciaTiempo = previo.getCreadoEn() != null ? previo.getCreadoEn() : Instant.now();
                long segundosDesdeUltimo = Math.abs(Duration.between(referenciaTiempo, Instant.now()).getSeconds());

                if (segundosDesdeUltimo <= 300) { // 5 minutos
                    if (esSoloUbicacion) {
                        if (request.ubicacion() != null && !request.ubicacion().isBlank()) {
                            previo.setUbicacion(request.ubicacion().trim());
                        }
                        if (request.imagenUrl() != null && !request.imagenUrl().isBlank()) {
                            previo.setImagenUrl(combinarUrls(previo.getImagenUrl(), request.imagenUrl().trim()));
                        }
                        if (previo.getOrigenContacto() == null && contacto != null) {
                            previo.setOrigenContacto(contacto);
                        }
                        Reporte guardadoUbi = reporteRepository.saveAndFlush(previo);
                        derivacionService.derivarReporte(guardadoUbi);
                        return toDetalleResponse(reporteRepository.saveAndFlush(guardadoUbi));
                    }

                    String ubicacionCombinada = (request.ubicacion() != null && !request.ubicacion().isBlank())
                            ? request.ubicacion().trim()
                            : previo.getUbicacion();

                    String descPrevia = previo.getDescripcion() == null ? "" : previo.getDescripcion().trim();
                    String descNueva = request.descripcion().trim();
                    boolean previoEraGenerico = descPrevia.startsWith("Ubicacion compartida por WhatsApp")
                            || "Evidencia fotografica enviada por WhatsApp".equalsIgnoreCase(descPrevia)
                            || "Evidencia en video enviada por WhatsApp".equalsIgnoreCase(descPrevia)
                            || "Nota de audio enviada por WhatsApp".equalsIgnoreCase(descPrevia);

                    String descripcionFinal;
                    if (previoEraGenerico || descPrevia.isBlank() || descPrevia.equalsIgnoreCase(descNueva)) {
                        descripcionFinal = descNueva;
                    } else if (descNueva.equalsIgnoreCase("Evidencia fotografica enviada por WhatsApp")
                            || descNueva.equalsIgnoreCase("Evidencia en video enviada por WhatsApp")
                            || descNueva.equalsIgnoreCase("Nota de audio enviada por WhatsApp")
                            || descPrevia.toLowerCase(Locale.ROOT).contains(descNueva.toLowerCase(Locale.ROOT))) {
                        descripcionFinal = descPrevia;
                    } else if (descNueva.toLowerCase(Locale.ROOT).contains(descPrevia.toLowerCase(Locale.ROOT))) {
                        descripcionFinal = descNueva;
                    } else {
                        descripcionFinal = descPrevia + " | " + descNueva;
                    }

                    String imagenNueva = (request.imagenUrl() == null || request.imagenUrl().isBlank())
                            ? null
                            : request.imagenUrl().trim();
                    String imagenFinal = combinarUrls(previo.getImagenUrl(), imagenNueva);

                    boolean mismaDescripcion = descPrevia.equalsIgnoreCase(descripcionFinal);
                    boolean mismaImagen = Objects.equals(previo.getImagenUrl(), imagenFinal);
                    boolean mismaUbicacion = Objects.equals(previo.getUbicacion(), ubicacionCombinada);

                    if (mismaDescripcion && mismaImagen && mismaUbicacion) {
                        return toDetalleResponse(previo);
                    }

                    ClasificacionResultado clasif = clasificacionService.clasificar(
                            descripcionFinal,
                            ubicacionCombinada,
                            imagenFinal
                    );

                    previo.setDescripcion(descripcionFinal);
                    if (ubicacionCombinada != null && !ubicacionCombinada.isBlank()) {
                        previo.setUbicacion(ubicacionCombinada);
                    }
                    if (imagenFinal != null && !imagenFinal.isBlank()) {
                        previo.setImagenUrl(imagenFinal);
                    }
                    if (previo.getOrigenContacto() == null && contacto != null) {
                        previo.setOrigenContacto(contacto);
                    }
                    previo.setCategoria(clasif.categoria());
                    previo.setSeveridad(clasif.severidad());
                    previo.setEntidadDestino(clasif.entidadDestino());
                    previo.setScoreVeracidad(clasif.scoreVeracidad());

                    Reporte guardadoPrevio = reporteRepository.saveAndFlush(previo);
                    derivacionService.derivarReporte(guardadoPrevio);
                    return toDetalleResponse(reporteRepository.saveAndFlush(guardadoPrevio));
                }
            }
        }

        ClasificacionResultado clasificacion = clasificacionService.clasificar(
                request.descripcion(),
                request.ubicacion(),
                request.imagenUrl()
        );

        String ubicacionFinal = (request.ubicacion() != null && !request.ubicacion().isBlank())
                ? request.ubicacion().trim()
                : clasificacion.ubicacion();

        Reporte reporte = new Reporte();
        reporte.setDescripcion(request.descripcion().trim());
        reporte.setUbicacion(ubicacionFinal);
        reporte.setImagenUrl(
                (request.imagenUrl() == null || request.imagenUrl().isBlank()) ? null : request.imagenUrl().trim()
        );
        reporte.setCanal(canalNormalizado);
        reporte.setOrigenContacto(contacto);
        reporte.setCategoria(clasificacion.categoria());
        reporte.setSeveridad(clasificacion.severidad());
        reporte.setEntidadDestino(clasificacion.entidadDestino());
        reporte.setScoreVeracidad(clasificacion.scoreVeracidad());
        reporte.setEstado("PENDIENTE");
        reporte.setPublico(true);

        Reporte guardado = reporteRepository.saveAndFlush(reporte);
        derivacionService.derivarReporte(guardado);
        Reporte actualizado = reporteRepository.saveAndFlush(guardado);

        return toDetalleResponse(actualizado);
    }

    private String combinarUrls(String actual, String nueva) {
        if (nueva == null || nueva.isBlank()) {
            return (actual == null || actual.isBlank()) ? null : actual.trim();
        }
        if (actual == null || actual.isBlank()) {
            return nueva.trim();
        }
        List<String> partes = new java.util.ArrayList<>(
                List.of(actual.split("\\|"))
        );
        for (String p : nueva.split("\\|")) {
            String limp = p.trim();
            if (!limp.isBlank() && !partes.contains(limp)) {
                partes.add(limp);
            }
        }
        return String.join("|", partes);
    }

    private String normalizarContacto(String raw) {
        if (raw == null || raw.isBlank()) {
            return null;
        }
        String soloDigitos = raw.replaceAll("\\D+", "");
        if (soloDigitos.isBlank()) {
            return raw.trim();
        }
        if (soloDigitos.length() == 9 && soloDigitos.startsWith("9")) {
            return "51" + soloDigitos;
        }
        return soloDigitos;
    }

    @Transactional(readOnly = true)
    public List<ReportePublicoResponse> listarPublicos() {
        return reporteRepository
                .findByPublicoTrueAndEstadoNotIgnoreCaseAndScoreVeracidadGreaterThanEqualOrderByCreadoEnDesc("DESCARTADO", 35)
                .stream()
                .map(this::toPublicoResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<ReporteDetalleResponse> listarParaOperacion(String entidadDestino) {
        List<Reporte> lista = (entidadDestino == null || entidadDestino.isBlank() || "TODOS".equalsIgnoreCase(entidadDestino))
                ? reporteRepository.findAllByOrderByCreadoEnDesc()
                : reporteRepository.findByEntidadDestinoIgnoreCaseOrderByCreadoEnDesc(entidadDestino.trim());

        return lista.stream()
                .map(this::toDetalleResponse)
                .toList();
    }

    @Transactional
    public ReporteDetalleResponse actualizarEstado(Long id, String nuevoEstado, String notaAtencion) {
        Reporte reporte = reporteRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Reporte no encontrado con id: " + id));

        if (nuevoEstado != null && !nuevoEstado.isBlank()) {
            reporte.setEstado(nuevoEstado.trim().toUpperCase(Locale.ROOT));
        }
        if (notaAtencion != null) {
            reporte.setNotaAtencion(notaAtencion.trim());
        }

        return toDetalleResponse(reporteRepository.save(reporte));
    }

    @Transactional
    public ReporteDetalleResponse actualizarVisibilidad(Long id, boolean esPublico) {
        Reporte reporte = reporteRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Reporte no encontrado con id: " + id));

        reporte.setPublico(esPublico);
        return toDetalleResponse(reporteRepository.save(reporte));
    }

    private ReportePublicoResponse toPublicoResponse(Reporte r) {
        return new ReportePublicoResponse(
                r.getId(),
                r.getCategoria(),
                r.getSeveridad(),
                r.getEntidadDestino(),
                r.getUbicacion(),
                r.getDescripcion(),
                r.getImagenUrl(),
                r.getCanal(),
                r.getScoreVeracidad(),
                r.getEstado(),
                Boolean.TRUE.equals(r.getPublico()),
                r.getCreadoEn()
        );
    }

    private ReporteDetalleResponse toDetalleResponse(Reporte r) {
        return new ReporteDetalleResponse(
                r.getId(),
                r.getCategoria(),
                r.getSeveridad(),
                r.getEntidadDestino(),
                r.getUbicacion(),
                r.getDescripcion(),
                r.getImagenUrl(),
                r.getCanal(),
                r.getOrigenContacto(),
                r.getScoreVeracidad(),
                r.getEstado(),
                r.getNotaAtencion(),
                Boolean.TRUE.equals(r.getPublico()),
                r.getCreadoEn()
        );
    }
}