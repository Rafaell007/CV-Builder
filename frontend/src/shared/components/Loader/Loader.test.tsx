import { describe, expect, it } from "vitest";
import { renderWithProviders, screen } from "@/shared/testing";
import { Loader } from "./Loader";

describe("Loader", () => {
  it("is a status with the label as its name", () => {
    renderWithProviders(<Loader label="Loading page" />);

    expect(screen.getByRole("status", { name: "Loading page" })).toBeInTheDocument();
  });

  it("hides the drawing from screen readers", () => {
    const { container } = renderWithProviders(<Loader label="Loading page" />);

    expect(container.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });
});
