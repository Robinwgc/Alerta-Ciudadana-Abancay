package com.alerta.backend.service;

import com.alerta.backend.dto.ClasificacionResultado;
import com.alerta.backend.dto.ReporteDetalleResponse;
import com.alerta.backend.dto.ReportePublicoResponse;
import com.alerta.backend.dto.ReporteRequest;
import com.alerta.backend.entity.Reporte;
import com.alerta.backend.repository.ReporteRepository;
import org.springframework.context.annotation.Lazy;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import jakarta.annotation.PreDestroy;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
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

    private record NotificacionPendiente(Object marca, ScheduledFuture<?> tarea) {}

    private final ReporteRepository reporteRepository;
    private final ClasificacionService clasificacionService;
    private final DerivacionService derivacionService;
    private final WhatsAppNotificacionService whatsAppNotificacionService;
    private final NotificacionConsolidadaService notificacionConsolidadaService;
    private final ReporteService self;
    private final EstadoRecepcionWhatsApp estadoRecepcion;
    private final long esperaNotificacionMs;
    private final Object whatsappLock = new Object();
    private AccesoEvidenciaService accesoEvidencia;

    @Autowired
    void configurarAccesoEvidencia(AccesoEvidenciaService acceso) { this.accesoEvidencia = acceso; }

    private final ScheduledExecutorService scheduler = Executors.newSingleThreadScheduledExecutor();
    private final ConcurrentHashMap<Long, NotificacionPendiente> notificacionesProgramadas = new ConcurrentHashMap<>();

    @Autowired
    public ReporteService(
            ReporteRepository reporteRepository,
            ClasificacionService clasificacionService,
            DerivacionService derivacionService,
            WhatsAppNotificacionService whatsAppNotificacionService,
            NotificacionConsolidadaService notificacionConsolidadaService,
            @Lazy ReporteService self,
            EstadoRecepcionWhatsApp estadoRecepcion
    ) {
        this(reporteRepository, clasificacionService, derivacionService, whatsAppNotificacionService,
                notificacionConsolidadaService, self, estadoRecepcion, 20000);
    }

    ReporteService(ReporteRepository reporteRepository, ClasificacionService clasificacionService,
                   DerivacionService derivacionService, WhatsAppNotificacionService whatsAppNotificacionService,
                   NotificacionConsolidadaService notificacionConsolidadaService, ReporteService self,
                   EstadoRecepcionWhatsApp estadoRecepcion, long esperaNotificacionMs) {
        this.reporteRepository = reporteRepository;
        this.clasificacionService = clasificacionService;
        this.derivacionService = derivacionService;
        this.whatsAppNotificacionService = whatsAppNotificacionService;
        this.notificacionConsolidadaService = notificacionConsolidadaService;
        this.self = self;
        this.estadoRecepcion = estadoRecepcion;
        this.esperaNotificacionMs = esperaNotificacionMs;
    }

    public ReporteService(ReporteRepository repo, ClasificacionService clasificacion, DerivacionService derivacion,
                          WhatsAppNotificacionService whatsapp, NotificacionConsolidadaService notificacion,
                          ReporteService self) {
        this(repo, clasificacion, derivacion, whatsapp, notificacion, self, new EstadoRecepcionWhatsApp());
    }

    public ReporteDetalleResponse crearReporte(ReporteRequest request) {
        if (request == null || request.descripcion() == null || request.descripcion().isBlank()) {
            throw new IllegalArgumentException("La descripcion del reporte es obligatoria");
        }

        String canalNormalizado = (request.canal() == null || request.canal().isBlank())
                ? "WEB"
                : request.canal().trim().toUpperCase(Locale.ROOT);

        String contacto = normalizarContacto(request.origenContacto());

        if (accesoEvidencia != null && request.imagenUrl() != null) {
            for (String url : request.imagenUrl().split("\\|")) {
                if (accesoEvidencia.yaAsignada(url)) throw new IllegalArgumentException("La evidencia ya pertenece a otro reporte");
            }
        }

        ReporteDetalleResponse respuesta;
        if ("WHATSAPP".equals(canalNormalizado)) {
            synchronized (whatsappLock) {
                respuesta = self.procesarCreacionReporte(request, canalNormalizado, contacto);
            }
            if (TransactionSynchronizationManager.isActualTransactionActive()) {
                Long reporteId = respuesta.id();
                TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                    @Override
                    public void afterCommit() {
                        programarNotificacionConsolidadaWhatsApp(reporteId, contacto);
                    }
                });
            } else {
                programarNotificacionConsolidadaWhatsApp(respuesta.id(), contacto);
            }
            return respuesta;
        }

        ReporteDetalleResponse creadaWeb = self.procesarCreacionReporte(request, canalNormalizado, contacto);
        if (contacto != null && !contacto.isBlank()) {
            reporteRepository.findById(creadaWeb.id())
                    .ifPresent(rep -> whatsAppNotificacionService.enviarRespuestaWhatsApp(contacto, rep));
        }
        return creadaWeb;
    }

    void programarNotificacionConsolidadaWhatsApp(Long reporteId, String contacto) {
        if (reporteId == null || contacto == null || contacto.isBlank()) {
            return;
        }

        notificacionesProgramadas.compute(reporteId, (id, actual) -> {
            if (actual != null && actual.tarea() != null && !actual.tarea().isDone()) {
                actual.tarea().cancel(false);
            }

            Object marca = new Object();
            ScheduledFuture<?> futura = scheduler.schedule(() -> {
                try {
                    if (estadoRecepcion.hayMensajesEnCurso()) {
                        // Una imagen o audio puede estar clasificandose todavia.
                        programarNotificacionConsolidadaWhatsApp(id, contacto);
                        return;
                    }
                    notificacionConsolidadaService.enviarUnaVez(id, contacto);
                } finally {
                    notificacionesProgramadas.computeIfPresent(id,
                            (clave, pendiente) -> pendiente.marca() == marca ? null : pendiente);
                }
            }, esperaNotificacionMs, TimeUnit.MILLISECONDS);

            return new NotificacionPendiente(marca, futura);
        });
    }

    @PreDestroy
    void detenerPlanificador() { scheduler.shutdownNow(); }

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
            Optional<Reporte> candidatoOpt = buscarReporteRecienteParaFusion(contacto);

            if (candidatoOpt.isPresent()) {
                Reporte previo = candidatoOpt.get();
                Instant referenciaTiempo = previo.getCreadoEn() != null ? previo.getCreadoEn() : Instant.now();
                long segundosDesdeUltimo = Math.abs(Duration.between(referenciaTiempo, Instant.now()).getSeconds());

                // Una nueva descripcion despues de la orientacion inicia otro caso.
                // Ubicaciones y adjuntos sin texto siguen pudiendo completar el caso.
                boolean iniciaOtroReporte = Boolean.TRUE.equals(previo.getWhatsappCerrado())
                        || (Boolean.TRUE.equals(previo.getWhatsappNotificacionIntentada())
                        && !esDescripcionGenerica(request.descripcion()));
                if (segundosDesdeUltimo <= 300 && !iniciaOtroReporte) {
                    boolean yaEstabaDerivado = "DERIVADO".equalsIgnoreCase(previo.getEstado())
                            || "CLASIFICADO".equalsIgnoreCase(previo.getEstado());

                    if (esSoloUbicacion) {
                        String ubicacionPrevia = previo.getUbicacion();
                        String imagenPrevia = previo.getImagenUrl();

                        if (request.ubicacion() != null && !request.ubicacion().isBlank()) {
                            previo.setUbicacion(request.ubicacion().trim());
                        }
                        if (request.imagenUrl() != null && !request.imagenUrl().isBlank()) {
                            previo.setImagenUrl(combinarUrls(previo.getImagenUrl(), request.imagenUrl().trim()));
                        }
                        if (previo.getOrigenContacto() == null && contacto != null) {
                            previo.setOrigenContacto(contacto);
                        }

                        boolean cambioUbi = !Objects.equals(ubicacionPrevia, previo.getUbicacion());
                        boolean cambioImg = !Objects.equals(imagenPrevia, previo.getImagenUrl());

                        if (!cambioUbi && !cambioImg) {
                            return toDetalleResponse(previo);
                        }

                        Reporte guardadoUbi = reporteRepository.saveAndFlush(previo);
                        if (!yaEstabaDerivado) {
                            derivacionService.derivarReporte(guardadoUbi);
                            return toDetalleResponse(reporteRepository.saveAndFlush(guardadoUbi));
                        }
                        return toDetalleResponse(guardadoUbi);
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

                    if (!yaEstabaDerivado || !mismaDescripcion || !mismaImagen) {
                        ClasificacionResultado clasif = clasificacionService.clasificar(
                                descripcionFinal,
                                previo.getUbicacion(),
                                previo.getImagenUrl()
                        );
                        previo.setCategoria(clasif.categoria());
                        previo.setSeveridad(clasif.severidad());
                        previo.setEntidadDestino(clasif.entidadDestino());
                        previo.setScoreVeracidad(clasif.scoreVeracidad());
                        if (ReglasEmergencia.esSensible(clasif.categoria()) || "CEM_LINEA_100".equals(clasif.entidadDestino())) {
                            previo.setPublico(false);
                        }
                    }

                    Reporte guardadoPrevio = reporteRepository.saveAndFlush(previo);
                    if (!yaEstabaDerivado) {
                        derivacionService.derivarReporte(guardadoPrevio);
                        return toDetalleResponse(reporteRepository.saveAndFlush(guardadoPrevio));
                    }
                    return toDetalleResponse(guardadoPrevio);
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
        // Los casos de violencia y los mensajes multimedia sin descripcion pueden
        // contener datos sensibles; requieren revision antes de publicarse.
        reporte.setPublico(!ReglasEmergencia.esSensible(clasificacion.categoria())
                && !"CEM_LINEA_100".equals(clasificacion.entidadDestino())
                && !("WHATSAPP".equals(canalNormalizado) && esDescripcionGenerica(request.descripcion())));

        Reporte guardado = reporteRepository.saveAndFlush(reporte);
        derivacionService.derivarReporte(guardado);
        Reporte actualizado = reporteRepository.saveAndFlush(guardado);

        return toDetalleResponse(actualizado);
    }

    private Optional<Reporte> buscarReporteRecienteParaFusion(String contacto) {
        // Nunca mezclar reportes de remitentes desconocidos.
        if (contacto == null || contacto.isBlank()) return Optional.empty();
        Optional<Reporte> ultimoOpt = reporteRepository.findTopByCanalOrderByIdDesc("WHATSAPP");
        if (ultimoOpt.isEmpty()) {
            return Optional.empty();
        }
        Reporte ultimo = ultimoOpt.get();
        String contactoPrevio = normalizarContacto(ultimo.getOrigenContacto());
        if (contacto.equals(contactoPrevio)) {
            return ultimoOpt;
        }
        return reporteRepository.findAllByOrderByCreadoEnDesc().stream()
                .filter(r -> "WHATSAPP".equalsIgnoreCase(r.getCanal()))
                .filter(r -> contacto.equals(normalizarContacto(r.getOrigenContacto())))
                .findFirst();
    }

    @Transactional
    public boolean cerrarReporteWhatsApp(String telefono) {
        String contacto = normalizarContacto(telefono);
        Optional<Reporte> candidato = buscarReporteRecienteParaFusion(contacto);
        if (candidato.isEmpty()) return false;
        Reporte reporte = candidato.get();
        if (reporte.getCreadoEn() == null || Duration.between(reporte.getCreadoEn(), Instant.now()).getSeconds() > 300) return false;
        reporte.setWhatsappCerrado(true);
        reporteRepository.saveAndFlush(reporte);
        return true;
    }

    private boolean esDescripcionGenerica(String descripcion) {
        if (descripcion == null || descripcion.isBlank()) return true;
        String d = descripcion.trim();
        return d.startsWith("Ubicacion compartida por WhatsApp")
                || d.equalsIgnoreCase("Evidencia fotografica enviada por WhatsApp")
                || d.equalsIgnoreCase("Evidencia en video enviada por WhatsApp")
                || d.equalsIgnoreCase("Nota de audio enviada por WhatsApp");
    }

    private String combinarUrls(String actual, String nueva) {
        if (nueva == null || nueva.isBlank()) {
            return (actual == null || actual.isBlank()) ? null : actual.trim();
        }
        if (actual == null || actual.isBlank()) {
            return nueva.trim();
        }
        List<String> partes = new ArrayList<>(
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
                .map(r -> toDetalleResponse(r, true))
                .toList();
    }

    @Transactional
    public ReporteDetalleResponse corregirClasificacion(Long id, String categoria, String severidad, String entidad) {
        var categorias = List.of("INCENDIO", "PROTECCION_MENORES", "VIOLENCIA_FAMILIAR", "EMERGENCIA_MEDICA", "ACCIDENTE_TRANSITO", "DESASTRE", "SEGURIDAD", "LIMPIEZA", "VIALIDAD", "SERVICIOS", "OTRO");
        var entidades = List.of("BOMBEROS", "CEM_LINEA_100", "SAMU", "DEFENSA_CIVIL", "SERENAZGO", "PNP", "LIMPIEZA_PUBLICA", "MUNICIPALIDAD", "SERVICIOS_PUBLICOS", "POR_REVISAR");
        if (categoria == null || severidad == null || entidad == null || !categorias.contains(categoria) || !List.of("ALTA", "MEDIA", "BAJA").contains(severidad) || !entidades.contains(entidad)) {
            throw new IllegalArgumentException("Selecciona una categoria, severidad y entidad validas");
        }
        Reporte reporte = reporteRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Reporte no encontrado"));
        reporte.setCategoria(categoria);
        reporte.setSeveridad(severidad);
        reporte.setEntidadDestino(entidad);
        if (ReglasEmergencia.esSensible(categoria) || "CEM_LINEA_100".equals(entidad)) reporte.setPublico(false);
        return toDetalleResponse(reporteRepository.save(reporte));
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

        if (esPublico && (ReglasEmergencia.esSensible(reporte.getCategoria())
                || "CEM_LINEA_100".equals(reporte.getEntidadDestino()))) {
            throw new IllegalArgumentException("Los reportes de violencia o proteccion de menores deben permanecer privados");
        }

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
        return toDetalleResponse(r, false);
    }

    private ReporteDetalleResponse toDetalleResponse(Reporte r, boolean paraOperador) {
        return new ReporteDetalleResponse(
                r.getId(),
                r.getCategoria(),
                r.getSeveridad(),
                r.getEntidadDestino(),
                r.getUbicacion(),
                r.getDescripcion(),
                paraOperador && accesoEvidencia != null ? accesoEvidencia.firmarParaOperador(r) : r.getImagenUrl(),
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
