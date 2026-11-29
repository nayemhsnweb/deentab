import { Compass, MapPin } from "lucide-react";
import { useEffect, useState } from "react";
import { useSettings } from "@/app/providers/settingsContext";
import { CITY_PRESETS } from "@/data/prayerPresets";
import { getQiblaDirectionWithCache } from "@/services/api/aladhanClient";
import {
  bearingToCardinal,
  calculateDistanceToKaabaKm,
  calculateQiblaBearing,
} from "@/utils/qibla";

interface QiblaToolProps {
  resolvedCoords?: { latitude: number; longitude: number };
}

export function QiblaTool({ resolvedCoords }: QiblaToolProps) {
  const { settings } = useSettings();
  const isBn = settings.language === "bn";

  const presetMatch = CITY_PRESETS.find(
    (p) => p.city.toLowerCase() === settings.location.city.trim().toLowerCase(),
  );
  const latitude =
    settings.location.latitude ?? presetMatch?.latitude ?? resolvedCoords?.latitude ?? 23.8103;
  const longitude =
    settings.location.longitude ?? presetMatch?.longitude ?? resolvedCoords?.longitude ?? 90.4125;
  const usingFallbackDefaultCoords =
    typeof settings.location.latitude !== "number" &&
    !presetMatch &&
    typeof resolvedCoords?.latitude !== "number";

  const computedBearing = calculateQiblaBearing(latitude, longitude);
  const distanceKm = calculateDistanceToKaabaKm(latitude, longitude);

  const [verifiedBearing, setVerifiedBearing] = useState<number | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    void getQiblaDirectionWithCache(latitude, longitude, controller.signal)
      .then((res) => {
        if (!controller.signal.aborted) {
          setVerifiedBearing(res.data.directionDegrees);
        }
      })
      .catch(() => {
        // Offline mathematical bearing remains accurate.
      });
    return () => controller.abort();
  }, [latitude, longitude]);

  const activeBearing = verifiedBearing ?? computedBearing;
  const cardinal = bearingToCardinal(activeBearing);

  return (
    <div className="mx-auto max-w-md space-y-5 text-center">
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-6">
        <div className="flex items-center justify-center gap-2 text-xs text-[var(--text-muted)]">
          <MapPin className="h-3.5 w-3.5 text-[var(--primary)]" aria-hidden="true" />
          <span>
            {settings.location.city}, {settings.location.country} ({latitude.toFixed(3)},{" "}
            {longitude.toFixed(3)})
          </span>
        </div>

        <div className="my-6 flex justify-center">
          <svg
            viewBox="0 0 220 220"
            className="h-52 w-52"
            role="img"
            aria-label={`Qibla bearing ${activeBearing.toFixed(1)} degrees ${cardinal}`}
          >
            <circle
              cx="110"
              cy="110"
              r="96"
              fill="none"
              stroke="var(--border-strong)"
              strokeWidth="1.5"
            />
            <circle
              cx="110"
              cy="110"
              r="76"
              fill="none"
              stroke="var(--border-subtle)"
              strokeDasharray="4 4"
              strokeWidth="1"
            />
            <text
              x="110"
              y="28"
              textAnchor="middle"
              fill="var(--gold)"
              fontSize="13"
              fontWeight="700"
            >
              N
            </text>
            <text x="196" y="114" textAnchor="middle" fill="var(--text-muted)" fontSize="12">
              E
            </text>
            <text x="110" y="202" textAnchor="middle" fill="var(--text-muted)" fontSize="12">
              S
            </text>
            <text x="24" y="114" textAnchor="middle" fill="var(--text-muted)" fontSize="12">
              W
            </text>

            <g transform={`rotate(${activeBearing} 110 110)`}>
              <line
                x1="110"
                y1="110"
                x2="110"
                y2="38"
                stroke="var(--primary)"
                strokeWidth="3.5"
                strokeLinecap="round"
              />
              <polygon points="110,24 102,44 118,44" fill="var(--primary)" />
              <circle cx="110" cy="110" r="7" fill="var(--gold)" />
            </g>
          </svg>
        </div>

        <div className="space-y-1">
          <p className="tabular-nums text-2xl font-bold text-[var(--text-main)]">
            {activeBearing.toFixed(1)}° {cardinal}
          </p>
          <p className="text-xs text-[var(--text-muted)]">
            {isBn ? "কাবা শরীফ থেকে দূরত্ব:" : "Distance to Kaaba:"}{" "}
            <strong className="text-[var(--text-main)]">{distanceKm.toLocaleString()} km</strong>
          </p>
        </div>
      </div>

      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-3.5 text-left text-xs leading-relaxed text-[var(--text-muted)]">
        <p className="flex items-start gap-2">
          <Compass className="mt-0.5 h-4 w-4 shrink-0 text-[var(--gold)]" aria-hidden="true" />
          <span>
            {isBn
              ? "এই দিকটি প্রকৃত উত্তর (True North) সাপেক্ষে হিসাব করা হয়েছে। ডেস্কটপ ব্রাউজারে ম্যাগনেটোমিটার না থাকায় কম্পাসটি নিজে থেকে ঘুরবে না।"
              : "Bearing is calculated relative to True North. Desktop browsers do not expose a hardware magnetometer sensor, so orient the N marker toward True North."}
          </span>
        </p>
        {usingFallbackDefaultCoords ? (
          <p className="mt-2 text-[11px] text-[var(--gold)]">
            {isBn
              ? "সঠিক অবস্থানের জন্য সেটিংস থেকে শহর প্রিসেট বা GPS ব্যবহার করুন।"
              : "Tip: Use a City Preset or GPS in Prayer Settings for exact local coordinates."}
          </p>
        ) : null}
      </div>
    </div>
  );
}
