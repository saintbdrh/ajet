import { pageText } from "@/lib/text/page-text";
import { t, type Locale } from "@/lib/i18n";

const windyMapUrl = "https://embed.windy.com/embed.html?type=map&location=coordinates&metricRain=mm&metricTemp=%C2%B0C&metricWind=m%2Fs&zoom=5&overlay=wind&product=ecmwf&level=surface&lat=47.2&lon=104.5&detail=true&detailLat=47.918&detailLon=106.917";

export default function WeatherBand({ locale }: { locale: Locale }) {
  const copy = pageText[locale].home;
  const disclaimer = t(locale).dest.disclaimer;

  return (
    <section className="fig-section weather-band" aria-labelledby="weather-title">
      <div className="fig-wrap">
        <div className="section-head weather-band__head">
          <h2 id="weather-title" className="nd-title">{copy.weatherTitle}</h2>
          <a className="link-arrow" href="https://amc.namem.gov.mn/" target="_blank" rel="noopener noreferrer">
            {copy.weatherSource}
          </a>
        </div>
        <div className="weather-band__map">
          <iframe
            src={windyMapUrl}
            title={copy.weatherMap}
            loading="lazy"
            referrerPolicy="no-referrer"
            allow="fullscreen"
          />
        </div>
        <p className="weather-band__note">{disclaimer}</p>
      </div>
    </section>
  );
}
