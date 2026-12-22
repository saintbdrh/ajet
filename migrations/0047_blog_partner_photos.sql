-- The partners' own photographs on their blog posts, used with the partners' permission (22 December 2026): Intermed (intermed.mn),
-- SOS Medica Mongolia (its clinic photo on internationalsos.com), The Apollo (theapollo.mn) and Mongol Tour (mongoltour.com).
-- Only posts nobody has edited on the admin Blog screen change. The built-in copies are in lib/blog-seed.ts.

UPDATE blog_posts SET image_key = $t$/img/ajet/partner-intermed-hospital.webp$t$, focal_x = 50, focal_y = 50,
  alt_mn = $t$Интермед эмнэлгийн барилга, Улаанбаатарын үдшийн гэрэлд$t$, alt_en = $t$The Intermed Hospital building in Ulaanbaatar at dusk$t$, updated_at = CURRENT_TIMESTAMP
WHERE id = $t$partner-intermed$t$ AND image_key = $t$/img/ajet/emergency-intermed-poster.webp$t$ AND updated_by = 'seed';

UPDATE blog_posts SET image_key = $t$/img/ajet/partner-sos-medica-clinic.webp$t$, focal_x = 50, focal_y = 0,
  alt_mn = $t$SOS Медика Монгол эмнэлгийн барилга, хаалганы дэргэд зогсох түргэн тусламжийн машин$t$, alt_en = $t$The SOS Medica Mongolia clinic with an ambulance at the gate$t$, updated_at = CURRENT_TIMESTAMP
WHERE id = $t$partner-sos-medica$t$ AND image_key = $t$/img/ajet/service-air-ambulance.webp$t$ AND updated_by = 'seed';

UPDATE blog_posts SET image_key = $t$/img/ajet/partner-apollo-interior.webp$t$, focal_x = 50, focal_y = 50,
  alt_mn = $t$The Apollo Restaurant & Lounge-ийн танхим$t$, alt_en = $t$The dining room of The Apollo Restaurant & Lounge$t$, updated_at = CURRENT_TIMESTAMP
WHERE id = $t$partner-apollo$t$ AND image_key = $t$/img/ajet/service-special-events.webp$t$ AND updated_by = 'seed';

UPDATE blog_posts SET image_key = $t$/img/ajet/partner-mongol-tour-riders.webp$t$, focal_x = 50, focal_y = 50,
  alt_mn = $t$Хээр талд морин аялал хийж буй хүмүүс$t$, alt_en = $t$Riders on a horseback trip across the steppe$t$, updated_at = CURRENT_TIMESTAMP
WHERE id = $t$partner-mongol-tour$t$ AND image_key = $t$/img/ajet/ec145-river-valley.webp$t$ AND updated_by = 'seed';
