import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "@/app/App";

describe("DeenTab dashboard shell", () => {
  beforeEach(() => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockImplementation(() => Promise.resolve(new Response("Not Found", { status: 404 }))),
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders brand, clock, search bar, shortcuts, prayer strip, daily ayah, dua, and SupportKori link", () => {
    render(<App />);
    expect(screen.getByText("DeenTab")).toBeInTheDocument();
    expect(screen.getByRole("search")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add shortcut" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Daily Prayer Times" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Daily Ayah" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Daily Dua" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Quick Shortcuts" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Support nayemhossain/i })).toHaveAttribute(
      "href",
      "https://www.supportkori.com/nayemhossain",
    );
  });
});
