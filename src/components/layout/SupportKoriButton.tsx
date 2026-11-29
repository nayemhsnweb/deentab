import { Coffee } from "lucide-react";
import { useSettings } from "@/app/providers/settingsContext";
import { getTranslations } from "@/i18n/translations";

export const SUPPORTKORI_CREATOR_ID = "nayemhossain";
export const SUPPORTKORI_COLOR = "#10B981";
export const SUPPORTKORI_MESSAGE = "Support nayemhossain";
export const SUPPORTKORI_CREATOR_URL = `https://www.supportkori.com/${SUPPORTKORI_CREATOR_ID}`;

/**
 * MV3-compliant SupportKori entry: Chrome Extension CSP prohibits executing
 * remote widget.js, and SupportKori does not document an extension-approved
 * iframe integration (widget.js relies on parent URL payment redirects).
 * Opens the creator's public SupportKori page safely in a new tab.
 */
export function SupportKoriButton() {
  const { settings } = useSettings();
  const t = getTranslations(settings.language);

  return (
    <div className="mx-auto flex w-full max-w-[1160px] justify-end px-4 pt-2 pb-6 sm:px-6 md:fixed md:right-5 md:bottom-6 md:z-30 md:w-auto md:max-w-none md:p-0">
      <a
        href={SUPPORTKORI_CREATOR_URL}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={t.support.ariaLabel}
        style={{ backgroundColor: SUPPORTKORI_COLOR }}
        className="inline-flex items-center gap-2 rounded-full border border-[#059669] px-3.5 py-1.5 text-xs font-semibold text-[#042419] shadow-lg transition-transform hover:-translate-y-0.5 hover:brightness-95"
      >
        <Coffee className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{SUPPORTKORI_MESSAGE}</span>
      </a>
    </div>
  );
}
