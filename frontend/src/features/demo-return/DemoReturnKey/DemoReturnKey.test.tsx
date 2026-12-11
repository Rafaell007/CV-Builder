import { fireEvent, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DemoReturnKey } from "./DemoReturnKey";

afterEach(() => {
  document.body.innerHTML = "";
});

function setup() {
  const onReturn = vi.fn();
  render(<DemoReturnKey onReturn={onReturn} />);
  return onReturn;
}

describe("DemoReturnKey", () => {
  it("goes back to the logo slide on Space after a click on an empty part of the page", () => {
    const onReturn = setup();

    fireEvent.pointerDown(document.body, { button: 0 });
    fireEvent.keyDown(document.body, { code: "Space" });

    expect(onReturn).toHaveBeenCalledWith("http://localhost:5000/#3");
  });

  it("does nothing on Space without a click first", () => {
    const onReturn = setup();

    fireEvent.keyDown(document.body, { code: "Space" });

    expect(onReturn).not.toHaveBeenCalled();
  });

  it("does nothing after a click on a button", () => {
    const onReturn = setup();
    const button = document.createElement("button");
    document.body.append(button);

    fireEvent.pointerDown(button, { button: 0 });
    fireEvent.keyDown(document.body, { code: "Space" });

    expect(onReturn).not.toHaveBeenCalled();
  });

  it("does nothing when a field has the focus", () => {
    const onReturn = setup();
    const input = document.createElement("input");
    document.body.append(input);

    fireEvent.pointerDown(document.body, { button: 0 });
    input.focus();
    fireEvent.keyDown(input, { code: "Space" });

    expect(onReturn).not.toHaveBeenCalled();
  });

  it("does nothing for the right mouse button", () => {
    const onReturn = setup();

    fireEvent.pointerDown(document.body, { button: 2 });
    fireEvent.keyDown(document.body, { code: "Space" });

    expect(onReturn).not.toHaveBeenCalled();
  });

  it("goes back on Ctrl+Alt+Space even when a field has the focus", () => {
    const onReturn = setup();
    const input = document.createElement("input");
    document.body.append(input);
    input.focus();

    fireEvent.keyDown(input, { code: "Space", ctrlKey: true, altKey: true });

    expect(onReturn).toHaveBeenCalledWith("http://localhost:5000/#3");
  });

  it("goes back on Option+Command+Space", () => {
    const onReturn = setup();

    fireEvent.keyDown(document.body, { code: "Space", metaKey: true, altKey: true });

    expect(onReturn).toHaveBeenCalledWith("http://localhost:5000/#3");
  });

  it("does nothing on Alt+Space alone", () => {
    const onReturn = setup();

    fireEvent.keyDown(document.body, { code: "Space", altKey: true });

    expect(onReturn).not.toHaveBeenCalled();
  });
});
