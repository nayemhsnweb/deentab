import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SettingsProvider } from "@/app/providers/SettingsProvider";
import {
  SUPPORTKORI_COLOR,
  SUPPORTKORI_CREATOR_ID,
  SUPPORTKORI_CREATOR_URL,
  SUPPORTKORI_MESSAGE,
  SupportKoriButton,
} from "@/components/layout/SupportKoriButton";

describe("Phase 7 SupportKori integration", () => {
  it("renders safe bottom-right SupportKori link preserving creator ID, message, and #10B981 color", () => {
    render(
      <SettingsProvider>
        <SupportKoriButton />
      </SettingsProvider>,
    );

    const link = screen.getByRole("link", { name: /Support nayemhossain/i });
    expect(link).toHaveAttribute("href", SUPPORTKORI_CREATOR_URL);
    expect(link).toHaveAttribute("href", `https://www.supportkori.com/${SUPPORTKORI_CREATOR_ID}`);
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
    expect(link).toHaveTextContent(SUPPORTKORI_MESSAGE);
    expect(link).toHaveStyle({ backgroundColor: SUPPORTKORI_COLOR });
    expect(document.querySelector('script[src*="supportkori"]')).toBeNull();
  });
});
