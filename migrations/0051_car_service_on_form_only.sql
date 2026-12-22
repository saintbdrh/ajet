-- The car pick-up and drop-off is offered on the request form only (client, 22 December 2026). Its mention goes from the resort transfers
-- service and from the resort blog posts; wording an editor has changed is left alone. The built-in copies are in
-- lib/charter-services.ts and lib/blog-seed.ts.

UPDATE charter_services SET content = jsonb_set(content, '{groups}', (
    SELECT jsonb_agg(jsonb_set(g.value, '{items}', COALESCE((
        SELECT jsonb_agg(i.value ORDER BY i.ordinality) FROM jsonb_array_elements(g.value->'items') WITH ORDINALITY AS i
        WHERE i.value->>'mn' IS DISTINCT FROM 'Автомашинаар тосох, хүргэх'), '[]'::jsonb)) ORDER BY g.ordinality)
    FROM jsonb_array_elements(content->'groups') WITH ORDINALITY AS g)), updated_at = CURRENT_TIMESTAMP
WHERE id = 'resort-transfers' AND content->'groups' @> '[{"items": [{"mn": "Автомашинаар тосох, хүргэх"}]}]'::jsonb;

UPDATE blog_posts SET
    body_mn = replace(body_mn, 'Нислэгтэй хамт автомашинаар тосох, хүргэх үйлчилгээ, The Apollo', 'Нислэгтэй хамт The Apollo'),
    body_en = replace(body_en, 'you can add a pick-up and drop-off by car, and breakfast', 'you can add breakfast'),
    updated_at = CURRENT_TIMESTAMP
WHERE id IN ('resort-butele', 'resort-toilogt', 'resort-baatarvan', 'resort-caravan')
  AND (body_mn LIKE '%автомашинаар тосох, хүргэх%' OR body_en LIKE '%drop-off by car%');
