package com.alerta.backend.repository;

import com.alerta.backend.entity.Reporte;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

public interface ReporteRepository extends JpaRepository<Reporte, Long> {
    @Modifying
    @Transactional
    @Query("update Reporte r set r.whatsappNotificacionIntentada = true "
            + "where r.id = :id and (r.whatsappNotificacionIntentada is null or r.whatsappNotificacionIntentada = false)")
    int reservarNotificacionWhatsApp(@Param("id") Long id);
    @Query("select r from Reporte r where r.imagenUrl like concat('%', :nombre, '%')")
    List<Reporte> buscarPorEvidencia(@Param("nombre") String nombre);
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
