"use client";
import { useRef, useState } from "react";
import type { SiteText } from "@/lib/cms-fields";
import type { Locale } from "@/lib/i18n";
export type GalleryText = Pick<SiteText, "fleetGalleryKicker" | "fleetGalleryTitle" | "fleetGalleryHint">;
/** An editable gallery photo (lib/photos.ts photoProps); its description doubles as the caption. */
export type GalleryPhoto = { src: string; alt: string; style: React.CSSProperties; "data-slot": string };
export default function AircraftGallery({locale,cms,photos:slotPhotos}:{locale:Locale;cms:GalleryText;photos:GalleryPhoto[]}) {
 const mn=locale==='mn',dialog=useRef<HTMLDialogElement>(null),[index,setIndex]=useState(0);
 const photos=slotPhotos.map(p=>({...p,title:p.alt}));
 return <section className="section aircraft-gallery"><div className="wrap"><div className="section__head"><div><p className="eyebrow">{cms.fleetGalleryKicker}</p><h2>{cms.fleetGalleryTitle}</h2></div><p>{cms.fleetGalleryHint}</p></div><div className="aircraft-gallery-grid">{photos.map((p,i)=><button type="button" key={p.src} onClick={()=>{setIndex(i);dialog.current?.showModal();}}><img src={p.src} alt={p.title} style={p.style} data-slot={p["data-slot"]} loading="lazy" width="1600" height="1066"/><span>{p.title}</span></button>)}</div></div><dialog ref={dialog} className="signature-dialog gallery-dialog" aria-label={mn?'Нисдэг тэрэгний зургууд':'Aircraft photographs'} onClick={e=>{if(e.target===e.currentTarget)dialog.current?.close();}} onKeyDown={e=>{if(e.key==='ArrowRight')setIndex((index+1)%photos.length);if(e.key==='ArrowLeft')setIndex((index+photos.length-1)%photos.length);}}><button type="button" className="dialog-close" onClick={()=>dialog.current?.close()}>{mn?'Хаах':'Close'} ×</button><img src={photos[index].src} alt={photos[index].title} style={photos[index].style}/><div className="gallery-navigation"><button type="button" aria-label={mn?'Өмнөх зураг':'Previous photograph'} onClick={()=>setIndex((index+photos.length-1)%photos.length)}>←</button><p>{index+1} / {photos.length} · {photos[index].title}</p><button type="button" aria-label={mn?'Дараах зураг':'Next photograph'} onClick={()=>setIndex((index+1)%photos.length)}>→</button></div></dialog></section>;
}
