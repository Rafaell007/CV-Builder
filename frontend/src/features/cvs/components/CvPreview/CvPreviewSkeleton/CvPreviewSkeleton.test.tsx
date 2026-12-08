import { describe, expect, it } from "vitest";
import { renderWithProviders, screen } from "@/shared/testing";
import { CvPreviewSkeleton } from "./CvPreviewSkeleton";

describe("CvPreviewSkeleton", () => {
  it("is a busy status with the given name and no text", () => {
    renderWithProviders(<CvPreviewSkeleton label="Loading CV preview" />);

    const skeleton = screen.getByRole("status", { name: "Loading CV preview" });
    expect(skeleton).toHaveAttribute("aria-busy", "true");
    expect(skeleton).toHaveTextContent("");
  });
});
