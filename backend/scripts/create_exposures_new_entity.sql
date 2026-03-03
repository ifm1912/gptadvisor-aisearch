-- Create exposures materialized view for new entity 6984309a5da3c297faf0aa34

CREATE MATERIALIZED VIEW gpt_reporting.csv_exposures_6984309a5da3c297faf0aa34
TABLESPACE pg_default
AS WITH exposures_prioritized AS (
         SELECT DISTINCT ON (ei.instrument_id) ei.instrument_id,
            COALESCE(ex.breakdown, ex_default.breakdown) AS breakdown
           FROM gpt_commonlayer.entity_instrument ei
             LEFT JOIN gpt_commonlayer.exposures ex ON ex.id::text = ei.exposure_id::text AND ei.entity_id::text = '6984309a5da3c297faf0aa34'::text
             LEFT JOIN gpt_commonlayer.exposures ex_default ON ex_default.id::text = ei.exposure_id::text AND ei.entity_id::text = '6984309a5da3c297faf0aa34'::text
          WHERE ei.entity_id::text = '6984309a5da3c297faf0aa34'::text
          ORDER BY ei.instrument_id, (
                CASE
                    WHEN ei.entity_id::text = '6984309a5da3c297faf0aa34'::text THEN 1
                    ELSE 2
                END)
        ), exposure_subtypes_expanded AS (
         SELECT ep.instrument_id,
            exposure_type.key AS exposure_type,
            ((elem.value ->> 'name'::text))::character varying(255) AS exposure_subtype,
            (elem.value ->> 'weight'::text)::numeric AS weight
           FROM exposures_prioritized ep
             CROSS JOIN LATERAL json_each(ep.breakdown -> 'exposures'::text) exposure_type(key, value)
             CROSS JOIN LATERAL json_array_elements(exposure_type.value) elem(value)
          WHERE ep.breakdown IS NOT NULL AND (ep.breakdown -> 'exposures'::text) IS NOT NULL AND json_typeof(exposure_type.value) = 'array'::text
        )
 SELECT ese.instrument_id::character varying AS instrument_id,
    ese.exposure_type::character varying(50) AS exposure_type,
    ese.exposure_subtype,
    ese.weight
   FROM exposure_subtypes_expanded ese
     JOIN gpt_commonlayer.instrument i ON i.id::text = ese.instrument_id::text
     LEFT JOIN gpt_commonlayer.market m ON m.code = i.market::text
WITH DATA;

-- Index for fuzzy search on exposure_subtype (pg_trgm)
CREATE INDEX idx_exposures_subtype_trgm_6984309a ON gpt_reporting.csv_exposures_6984309a5da3c297faf0aa34 USING gin (exposure_subtype gin_trgm_ops);
