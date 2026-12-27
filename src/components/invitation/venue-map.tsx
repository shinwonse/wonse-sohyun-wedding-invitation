"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";

import { KAKAO_JS_KEY, loadKakaoMaps } from "@/lib/kakao";
import { cn } from "@/lib/utils";

const PIN_PHOTO = "/photos/map-pin.jpg";

/**
 * Map locked behind a frosted overlay until the guest double-taps it, so scrolling
 * the invitation never gets hijacked by the map. Uses Kakao Maps when a key is set,
 * otherwise an OpenStreetMap embed.
 */
export function VenueMap({ lat, lng, name }: { lat: number; lng: number; name: string }) {
  const el = useRef<HTMLDivElement>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const map = useRef<any>(null);
  const lastTap = useRef(0);
  const [nearby, setNearby] = useState(false);
  const [unlocked, setUnlocked] = useState(false);

  const syncControls = useEffectEvent(() => {
    map.current?.setDraggable(unlocked);
    map.current?.setZoomable(unlocked);
  });

  useEffect(() => {
    if (!KAKAO_JS_KEY || !el.current) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      setNearby(true);
    }, { rootMargin: "900px 0px" });
    observer.observe(el.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!nearby) return;
    let cancelled = false;
    loadKakaoMaps()
      .then((maps) => {
        if (!maps || cancelled || !el.current) return;
        const center = new maps.LatLng(lat, lng);
        map.current = new maps.Map(el.current, { center, level: 3, draggable: false, scrollwheel: false });
        syncControls();
        // A round photo of the two of us as the pin, instead of Kakao's default marker.
        const pin = document.createElement("div");
        pin.className = "venue-pin";
        pin.title = name;
        const photo = document.createElement("img");
        photo.src = PIN_PHOTO;
        photo.alt = "";
        const heart = document.createElement("span");
        heart.textContent = "♥";
        pin.append(photo, heart);
        new maps.CustomOverlay({ position: center, content: pin, yAnchor: 1, zIndex: 3 }).setMap(map.current);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [nearby, lat, lng, name]);

  useEffect(() => {
    syncControls();
  }, [unlocked]);

  const d = 0.0035;
  const osm = `https://www.openstreetmap.org/export/embed.html?bbox=${lng - d},${lat - d * 0.7},${lng + d},${lat + d * 0.7}&layer=mapnik&marker=${lat},${lng}`;

  return (
    <div className="relative aspect-[356/294] w-full overflow-hidden">
      {KAKAO_JS_KEY ? (
        // `isolate` keeps Kakao's internal z-indexed layers (tiles, marker) below the lock overlay
        <div ref={el} className="isolate size-full bg-[#f2efe9]" />
      ) : (
        <iframe title={`${name} 지도`} src={osm} className={cn("size-full border-0", !unlocked && "pointer-events-none")} loading="lazy" />
      )}

      {!unlocked ? (
        // Transparent tap catcher: the map stays fully visible, only a small hint pill sits on top.
        <button
          type="button"
          className="absolute inset-0 z-10 flex items-start justify-center p-3 font-gothic"
          onPointerUp={() => {
            const now = Date.now();
            if (now - lastTap.current < 350) setUnlocked(true);
            lastTap.current = now;
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") setUnlocked(true);
          }}
          aria-label="지도 조작하기"
        >
          <span className="rounded-full bg-black/55 px-3 py-1.5 text-[12px] tracking-[-0.02em] text-white backdrop-blur-sm">
            지도를 두 번 탭하면 이동할 수 있어요
          </span>
        </button>
      ) : null}
    </div>
  );
}
