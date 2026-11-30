import { describe, expect, it } from "vitest";
import { renderWithProviders, screen, within } from "@/shared/testing";
import { LevelGroup } from "./LevelGroup";

describe("LevelGroup", () => {
  it("names each region by its heading and shows its own items in it", () => {
    renderWithProviders(
      <>
        <LevelGroup title="Frontend">
          <li>React</li>
          <li>Vue</li>
        </LevelGroup>
        <LevelGroup title="Backend">
          <li>Node.js</li>
        </LevelGroup>
      </>,
    );

    const frontend = screen.getByRole("region", { name: "Frontend" });
    expect(
      within(frontend).getByRole("heading", { level: 2, name: "Frontend" }),
    ).toBeInTheDocument();
    expect(within(frontend).getAllByRole("listitem")).toHaveLength(2);
    const backend = screen.getByRole("region", { name: "Backend" });
    expect(within(backend).getAllByRole("listitem")).toHaveLength(1);
  });
});
