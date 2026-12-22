-- The resort transfers card shows the Butèle lodge instead of the helicopter (22 December 2026). The built-in copy is in
-- lib/charter-services.ts; this updates the service if it was saved on the admin Services screen with the previous main photo.

UPDATE charter_services SET content = content || jsonb_build_object('image', '/img/ajet/butele-winter-lodge.webp', 'focalX', 50, 'focalY', 50,
    'imageAlt', jsonb_build_object('mn', 'Бутэлэ амралтын байшингийн гэрэлтэй тагт, өвлийн орой', 'en', 'The lit deck of the Butèle Resort lodge on a winter evening')), updated_at = CURRENT_TIMESTAMP
WHERE id = 'resort-transfers' AND content->>'image' = '/img/ajet/service-resort-transfers.webp';
