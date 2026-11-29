import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "@/app/App";

describe("DeenTab Phase 1 UI interactions", () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockImplementation(() => Promise.resolve(new Response("Not Found", { status: 404 }))),
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("switches UI language between English and Bengali while keeping Arabic RTL", () => {
    render(<App />);

    expect(screen.getByRole("heading", { name: "Daily Ayah" })).toBeInTheDocument();
    const arabicParagraph = document.querySelector('p[lang="ar"]');
    expect(arabicParagraph).toHaveAttribute("dir", "rtl");

    fireEvent.click(screen.getByRole("button", { name: "Switch to Bengali" }));

    expect(document.documentElement.lang).toBe("bn");
    expect(screen.getByRole("heading", { name: "আজকের আয়াত" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "দৈনিক নামাজের সময়সূচি" })).toBeInTheDocument();
    expect(arabicParagraph).toHaveAttribute("dir", "rtl");
  });

  it("cycles theme mode and updates data-theme on root", () => {
    render(<App />);
    expect(document.documentElement.getAttribute("data-theme")).toBe("dark");

    fireEvent.click(screen.getByRole("button", { name: /Cycle theme/i }));
    expect(document.documentElement.getAttribute("data-theme")).toBe("light");
  });

  it("opens Settings modal, toggles cards, and closes on Escape", () => {
    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: "Settings" }));
    expect(screen.getByRole("dialog", { name: "Settings" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: "Dashboard" }));
    const duaCheckbox = screen.getByLabelText("Show Daily Dua card");
    fireEvent.click(duaCheckbox);
    expect(screen.queryByRole("heading", { name: "Daily Dua" })).not.toBeInTheDocument();

    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("dialog", { name: "Settings" })).not.toBeInTheDocument();
  });

  it("validates and manages quick links locally", () => {
    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: "Add shortcut" }));
    fireEvent.change(screen.getByLabelText("Title (e.g. Quran.com)"), {
      target: { value: "Bad Link" },
    });
    fireEvent.change(screen.getByLabelText("https://example.com"), {
      target: { value: "javascript:alert(1)" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Please enter a valid http:// or https:// URL.",
    );

    fireEvent.change(screen.getByLabelText("Title (e.g. Quran.com)"), {
      target: { value: "AlQuran Cloud" },
    });
    fireEvent.change(screen.getByLabelText("https://example.com"), {
      target: { value: "https://alquran.cloud" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    expect(screen.getByRole("link", { name: /AlQuran Cloud/i })).toHaveAttribute(
      "href",
      "https://alquran.cloud/",
    );
  });

  it("changes Quran audio reciter and search engine dropdowns cleanly across live clock ticks", () => {
    vi.useFakeTimers();
    try {
      render(<App />);

      const engineSelect = screen.getByLabelText("Search engine") as HTMLSelectElement;
      fireEvent.change(engineSelect, { target: { value: "duckduckgo" } });
      expect(engineSelect.value).toBe("duckduckgo");

      fireEvent.click(screen.getByRole("button", { name: "Settings" }));
      fireEvent.click(screen.getByRole("tab", { name: "Quran" }));

      const reciterSelect = screen.getByLabelText("Audio reciter") as HTMLSelectElement;
      reciterSelect.focus();
      expect(document.activeElement).toBe(reciterSelect);

      // Advance timers past the 1s clock interval to verify Settings does not steal focus
      vi.advanceTimersByTime(2200);
      expect(document.activeElement).toBe(reciterSelect);

      fireEvent.change(reciterSelect, { target: { value: "ar.husary" } });
      expect(reciterSelect.value).toBe("ar.husary");
    } finally {
      vi.useRealTimers();
    }
  });
});
