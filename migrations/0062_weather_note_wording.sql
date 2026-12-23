-- The weather note under the home weather map, in the client's own words (23 December 2026). Only the saved wording from
-- 23 December is replaced; a note staff have since changed on the Text screen is left as it is.

UPDATE site_copy SET value = 'Цаг агаарын мэдээлэл нь зөвхөн мэдээллийн зорилготой ба явах нислэгийн цаг агаарын мэдээллийг тухай бүрт нь нисэх баг хүлээн авч ажиллана.', updated_at = CURRENT_TIMESTAMP
WHERE key = 'uiSiteDestDisclaimer' AND locale = 'mn' AND value = 'Цаг агаарын мэдээлэл нь зөвхөн мэдээллийн зорилготой бөгөөд явах нислэгийн цаг агаарын мэдээллийг нисэх баг тухай бүрт нь хүлээн авч ажиллана.';
