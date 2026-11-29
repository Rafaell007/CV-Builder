import { describe, expect, it, vi } from "vitest";
import { renderWithProviders, screen } from "@/shared/testing";
import type { LanguageProficiency, UserLanguageItem } from "../../../languages.types";
import { userLanguage } from "../../../userLanguages.mocks";
import { LanguageItem } from "./LanguageItem";

/** The bar is hidden from screen readers, so only its fill (the only element with an inline width) can be read. */
const fillWidth = (container: HTMLElement) =>
  container.querySelector<HTMLElement>('[aria-hidden="true"] > span')?.style.width;

describe("LanguageItem", () => {
  it.each<[LanguageProficiency, string, string]>([
    ["A1", "English — A1", "15%"],
    ["A2", "English — A2", "30%"],
    ["B1", "English — B1", "45%"],
    ["B2", "English — B2", "60%"],
    ["C1", "English — C1", "75%"],
    ["C2", "English — C2", "90%"],
    ["NATIVE", "English — Native", "100%"],
  ])("shows the level %s as text and as the fill of the bar", (proficiency, text, width) => {
    const { container } = renderWithProviders(
      <LanguageItem language={userLanguage({ proficiency })} selecting={false} selected={false} />,
    );

    expect(screen.getByText(text)).toBeInTheDocument();
    expect(fillWidth(container)).toBe(width);
  });

  it("shows an unknown level of the backend with an empty bar", () => {
    const language = { ...userLanguage(), proficiency: "C3" } as unknown as UserLanguageItem;
    const { container } = renderWithProviders(
      <LanguageItem language={language} selecting={false} selected={false} />,
    );

    expect(screen.getByText("English — C3")).toBeInTheDocument();
    expect(fillWidth(container)).toBe("0%");
  });

  it("is plain text without the press handlers", () => {
    renderWithProviders(
      <LanguageItem language={userLanguage()} selecting={false} selected={false} />,
    );

    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("opens the language, and in the selection mode chooses it by the id of the link", async () => {
    const language = userLanguage();
    const onOpen = vi.fn();
    const onToggle = vi.fn();
    const item = (selecting: boolean) => (
      <LanguageItem
        language={language}
        selecting={selecting}
        selected={selecting}
        onOpen={onOpen}
        onToggle={onToggle}
      />
    );
    const { user, rerender } = renderWithProviders(item(false));
    const button = screen.getByRole("button", { name: "English — B2" });
    expect(button).not.toHaveAttribute("aria-pressed");

    await user.click(button);
    expect(onOpen).toHaveBeenCalledWith(language);
    expect(onToggle).not.toHaveBeenCalled();

    rerender(item(true));
    expect(button).toHaveAttribute("aria-pressed", "true");
    await user.click(button);
    expect(onToggle).toHaveBeenCalledWith(language.id);
    expect(onOpen).toHaveBeenCalledTimes(1);
  });
});
