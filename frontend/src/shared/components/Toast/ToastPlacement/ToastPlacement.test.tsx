import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ToastPlacement } from "./ToastPlacement";

describe("ToastPlacement", () => {
  it("marks the page with the placement and shows nothing", () => {
    const { container } = render(<ToastPlacement placement="top-right" />);

    const marker = container.querySelector("[data-toast-placement]");
    expect(marker).toHaveAttribute("data-toast-placement", "top-right");
    expect(marker).not.toBeVisible();
  });
});
