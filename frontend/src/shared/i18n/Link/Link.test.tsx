import { describe, expect, it } from "vitest";
import { renderWithProviders, screen } from "@/shared/testing";
import { Link } from "./Link";

describe("Link", () => {
  it("is a link to the page with the language and shows its children", () => {
    renderWithProviders(<Link href="/skills">Skills</Link>);

    expect(screen.getByRole("link", { name: "Skills" })).toHaveAttribute("href", "/en/skills");
  });

  it("passes the other props to the link", () => {
    renderWithProviders(
      <Link href="/skills" aria-current="page" className="active">
        Skills
      </Link>,
    );

    const link = screen.getByRole("link", { name: "Skills" });
    expect(link).toHaveAttribute("aria-current", "page");
    expect(link).toHaveClass("active");
  });
});
