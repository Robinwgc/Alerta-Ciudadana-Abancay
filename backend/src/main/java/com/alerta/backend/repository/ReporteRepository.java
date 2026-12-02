package com.alerta.backend.repository;

import com.alerta.backend.entity.Reporte;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ReporteRepository extends JpaRepository<Reporte, Long> {
    List<Reporte> findAllByOrderByCreadoEnDesc();
    List<Reporte> findByEntidadDestinoIgnoreCaseOrderByCreadoEnDesc(String entidadDestino);
    List<Reporte> findByCategoriaIgnoreCaseOrderByCreadoEnDesc(String categoria);
    List<Reporte> findByPublicoTrueAndEstadoNotIgnoreCaseAndScoreVeracidadGreaterThanEqualOrderByCreadoEnDesc(
            String estadoExcluido, Integer scoreMinimo
    );
    Optional<Reporte> findTopByCanalAndOrigenContactoOrderByIdDesc(
            String canal, String origenContacto
    );
    Optional<Reporte> findTopByCanalOrderByIdDesc(String canal);
}