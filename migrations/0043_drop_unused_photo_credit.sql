-- Migration 0002 credited the Wikimedia photo of Nepal (/img/hero.jpg) on the slots that held it: hero, journey-02, -03 and -07.
-- Those slots are no longer shown anywhere, but the site footer lists every saved credit, so it still credited a photo the site
-- does not use (December 2026). This clears that one credit. The rows stay, and any other credit staff entered is left as it is.
UPDATE media_slots SET credit_text = '', credit_url = '', updated_at = CURRENT_TIMESTAMP
WHERE credit_text = 'Vyacheslav Argenberg · CC BY 4.0'
  AND credit_url = 'https://commons.wikimedia.org/wiki/File:Tengboche,_Helicopter_in_flight,_Mountains_of_Nepal.jpg';
