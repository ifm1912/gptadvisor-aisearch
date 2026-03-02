-- =============================================================================
-- Tabla editable de Focus Lists en gpt_reporting
-- =============================================================================
-- Propósito: Tabla editable para gestionar las asignaciones de instrumentos
-- a focus lists, independiente de las vistas materializadas (que se refrescan
-- diariamente y son de solo lectura).
--
-- Esquema: gpt_reporting (para no ensuciar gpt_commonlayer)
-- =============================================================================

-- 1. Asegurar que el esquema existe
CREATE SCHEMA IF NOT EXISTS gpt_reporting;

-- 2. Crear la tabla de asignaciones instrument <-> focus_list
CREATE TABLE IF NOT EXISTS gpt_reporting.instrument_focus_list (
    instrument_id VARCHAR NOT NULL,
    focus_list_name VARCHAR NOT NULL,
    entity_id VARCHAR NOT NULL DEFAULT '6984309a5da3c297faf0aa34',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    PRIMARY KEY (instrument_id, focus_list_name, entity_id)
);

-- Índices para consultas frecuentes
CREATE INDEX IF NOT EXISTS idx_ifl_entity
    ON gpt_reporting.instrument_focus_list (entity_id);

CREATE INDEX IF NOT EXISTS idx_ifl_focus_list_name
    ON gpt_reporting.instrument_focus_list (focus_list_name, entity_id);

-- Comentarios
COMMENT ON TABLE gpt_reporting.instrument_focus_list IS
    'Tabla editable para asignar instrumentos a focus lists por entidad. Reemplaza la lectura de gpt_commonlayer.focus_list + instrument_focus_list en las vistas.';
COMMENT ON COLUMN gpt_reporting.instrument_focus_list.instrument_id IS
    'ID del instrumento (referencia a gpt_commonlayer.instrument.id)';
COMMENT ON COLUMN gpt_reporting.instrument_focus_list.focus_list_name IS
    'Nombre de la focus list (ej: "Favoritos SAN", "Retail acumulación - EUR junio 25")';
COMMENT ON COLUMN gpt_reporting.instrument_focus_list.entity_id IS
    'ID de la entidad (ej: 6984309a5da3c297faf0aa34 para Santander)';


-- =============================================================================
-- 3. Poblar con datos existentes de gpt_commonlayer
-- =============================================================================
INSERT INTO gpt_reporting.instrument_focus_list (instrument_id, focus_list_name, entity_id)
SELECT DISTINCT
    ifl.instrument_id,
    fl.name AS focus_list_name,
    fl.entity_id
FROM gpt_commonlayer.instrument_focus_list ifl
JOIN gpt_commonlayer.focus_list fl
    ON ifl.focus_list_id = fl.id
WHERE fl.entity_id = '6984309a5da3c297faf0aa34'
ON CONFLICT DO NOTHING;


-- =============================================================================
-- 4. Vista helper para obtener focus_list como texto concatenado
--    (mismo formato que la vista materializada actual)
-- =============================================================================
CREATE OR REPLACE VIEW gpt_reporting.v_instrument_focus_list AS
SELECT
    instrument_id,
    entity_id,
    string_agg(DISTINCT focus_list_name, ', ' ORDER BY focus_list_name) AS focus_list
FROM gpt_reporting.instrument_focus_list
GROUP BY instrument_id, entity_id;


-- =============================================================================
-- Consultas útiles de ejemplo
-- =============================================================================

-- Ver todas las focus lists existentes:
-- SELECT DISTINCT focus_list_name FROM gpt_reporting.instrument_focus_list
--     WHERE entity_id = '6984309a5da3c297faf0aa34' ORDER BY focus_list_name;

-- Ver instrumentos de una focus list:
-- SELECT * FROM gpt_reporting.instrument_focus_list
--     WHERE focus_list_name = 'Favoritos SAN' AND entity_id = '6984309a5da3c297faf0aa34';

-- Añadir instrumento a una focus list:
-- INSERT INTO gpt_reporting.instrument_focus_list (instrument_id, focus_list_name)
--     VALUES ('INSTRUMENT_ID', 'Nombre Focus List');

-- Eliminar instrumento de una focus list:
-- DELETE FROM gpt_reporting.instrument_focus_list
--     WHERE instrument_id = 'INSTRUMENT_ID' AND focus_list_name = 'Nombre Focus List';

-- Obtener focus_list concatenada (para usar en la vista materializada):
-- SELECT * FROM gpt_reporting.v_instrument_focus_list
--     WHERE entity_id = '6984309a5da3c297faf0aa34';
