import { describe, expect, it } from "vitest";
import { renderWithProviders, screen } from "@/shared/testing";
import { SKELETON_ROW_COUNT } from "./pageSkeleton.constants";
import { PageSkeleton } from "./PageSkeleton";

// The header, the toolbar and the table header come before the rows.
const PARTS_BEFORE_ROWS = 3;

describe("PageSkeleton", () => {
  it("is a busy status with the label as its name", () => {
    renderWithProviders(<PageSkeleton label="Loading page" />);

    expect(screen.getByRole("status", { name: "Loading page" })).toHaveAttribute(
      "aria-busy",
      "true",
    );
  });

  it("draws the header, the toolbar, the table header and the default number of rows", () => {
    renderWithProviders(<PageSkeleton label="Loading" />);

    expect(screen.getByRole("status").children).toHaveLength(
      PARTS_BEFORE_ROWS + SKELETON_ROW_COUNT,
    );
  });

  it("draws the number of rows it is given", () => {
    renderWithProviders(<PageSkeleton label="Loading" rows={3} />);

    expect(screen.getByRole("status").children).toHaveLength(PARTS_BEFORE_ROWS + 3);
  });

  it("gives every row and the table header the same columns", () => {
    renderWithProviders(<PageSkeleton label="Loading" rows={2} />);

    const [, , head, ...rows] = Array.from(screen.getByRole("status").children);
    for (const line of [head, ...rows]) expect(line?.children).toHaveLength(7);
  });
});
