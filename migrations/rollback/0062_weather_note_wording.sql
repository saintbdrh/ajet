-- Undo 0062: put back the weather note saved before it.

UPDATE site_copy SET value = 'Цаг агаарын мэдээлэл нь зөвхөн мэдээллийн зорилготой бөгөөд явах нислэгийн цаг агаарын мэдээллийг нисэх баг тухай бүрт нь хүлээн авч ажиллана.', updated_at = CURRENT_TIMESTAMP
WHERE key = 'uiSiteDestDisclaimer' AND locale = 'mn' AND value = 'Цаг агаарын мэдээлэл нь зөвхөн мэдээллийн зорилготой ба явах нислэгийн цаг агаарын мэдээллийг тухай бүрт нь нисэх баг хүлээн авч ажиллана.';
