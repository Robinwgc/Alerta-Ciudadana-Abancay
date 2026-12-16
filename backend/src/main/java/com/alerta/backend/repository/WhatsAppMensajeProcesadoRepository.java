package com.alerta.backend.repository;

import com.alerta.backend.entity.WhatsAppMensajeProcesado;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface WhatsAppMensajeProcesadoRepository extends JpaRepository<WhatsAppMensajeProcesado, String> {

    @Modifying
    @Query(value = "INSERT INTO whatsapp_mensajes_procesados (mensaje_id, procesado_en) "
            + "VALUES (:id, CURRENT_TIMESTAMP) ON CONFLICT (mensaje_id) DO NOTHING", nativeQuery = true)
    int registrarSiNuevo(@Param("id") String id);
}
