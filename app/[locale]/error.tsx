"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { pageText } from "@/lib/text/page-text";
export default function ErrorPage({reset}:{error:Error & {digest?:string};reset:()=>void}){const params=useParams(),mn=params.locale==='mn',locale=mn?'mn':'en';return <section className="section"><div className="wrap"><p className="eyebrow">A-JET AVIATION</p><h1>{pageText[locale].error.couldNotLoad}</h1><p className="lede">{pageText[locale].error.tryInAMoment}</p><div className="hero__actions"><button className="btn" onClick={()=>reset()}>{pageText[locale].error.tryAgain}</button><Link className="link-arrow" href={`/${locale}`}>{pageText[locale].error.returnHome}</Link></div></div></section>;}
