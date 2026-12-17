"use client";

import { useEffect, useState } from "react";

import { cachedBackgroundUrl } from "@/lib/projection/cache";
import type { LiveState, Slide, StageBackground } from "@/lib/projection/types";
import { cn } from "@/lib/utils";

/** Tamanho da letra que cabe na tela: limitado pela linha mais comprida e pelo número de linhas. */
function fontSize(text: string, hasHeading: boolean) {
  const lines = text.split("\n");
  const longest = Math.max(1, ...lines.map((l) => l.length));
  const byWidth = 88 / (longest * 0.56); // em cqw
  const byHeight = (hasHeading ? 62 : 74) / (lines.length * 1.25); // em cqh
  return `min(${byWidth.toFixed(2)}cqw, ${byHeight.toFixed(2)}cqh, 11cqh)`;
}

function useBackgroundSrc(bg: StageBackground | null) {
  const [src, setSrc] = useState<{ id: string; src: string } | null>(null);
  useEffect(() => {
    if (!bg) return;
    let alive = true;
    let objectUrl: string | null = null;
    cachedBackgroundUrl(bg.id, bg.url).then((u) => {
      if (u.startsWith("blob:")) objectUrl = u;
      if (alive) setSrc({ id: bg.id, src: u });
    });
    return () => {
      alive = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [bg]);
  if (!bg) return null;
  return src?.id === bg.id ? src.src : bg.url;
}

function SlideView({ slide }: { slide: Slide }) {
  if (slide.kind === "logo") {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-[3cqh] text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/brasao.png" alt="" className="h-[45cqh] w-auto drop-shadow-2xl" />
        <p className="font-display text-[7cqh] leading-none text-white uppercase">AD Belém 06</p>
        <p className="text-[3.5cqh] tracking-[0.3em] text-[#E0A52E] uppercase">Jardim Monte Alegre</p>
      </div>
    );
  }
  return (
    <div className="flex h-full flex-col items-center justify-center px-[5cqw] py-[6cqh] text-center">
      {slide.heading && (
        <p className="mb-[3cqh] font-display text-[5.5cqh] leading-tight text-[#E0A52E] uppercase">{slide.heading}</p>
      )}
      <p
        className="font-bold whitespace-pre-line text-white"
        style={{ fontSize: fontSize(slide.text, !!slide.heading), lineHeight: 1.22 }}
      >
        {slide.text}
      </p>
      {slide.footer && (
        <p className="absolute right-0 bottom-[3cqh] left-0 text-[2.6cqh] text-white/70">{slide.footer}</p>
      )}
    </div>
  );
}

/**
 * O que aparece no telão. Usado na tela cheia (/projecao/tela) e na prévia do controle
 * (o tamanho das letras acompanha o tamanho da caixa: unidades cq*).
 */
export function Stage({ state, className }: { state: LiveState; className?: string }) {
  const src = useBackgroundSrc(state.background);
  const bg = state.background;
  const black = state.mode === "black";
  const showSlide = state.mode === "content" && state.slide;

  return (
    <div
      className={cn("relative overflow-hidden bg-black [text-shadow:0_0.4cqh_1.2cqh_rgba(0,0,0,0.8)]", className)}
      style={{ containerType: "size" }}
    >
      {bg && src && !black && (
        <>
          {bg.mediaType === "video" ? (
            <video key={src} src={src} autoPlay loop muted playsInline className="absolute inset-0 size-full object-cover" />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={src} alt="" className="absolute inset-0 size-full object-cover" />
          )}
          <div
            className="absolute inset-0 bg-black transition-opacity duration-300"
            style={{ opacity: showSlide ? bg.overlay : Math.min(bg.overlay, 0.15) }}
          />
        </>
      )}
      <div className={cn("absolute inset-0 transition-opacity duration-300", showSlide ? "opacity-100" : "opacity-0")}>
        {state.slide && <SlideView slide={state.slide} />}
      </div>
    </div>
  );
}
