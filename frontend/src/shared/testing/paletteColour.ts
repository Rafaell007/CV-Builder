// Computed colour of a palette token, as `rgb(...)` text. For story assertions on a colour: the
// expected value follows tokens.css, so a story does not copy a colour value. Runs in the browser only.
export function paletteColour(token: `--palette-${string}`): string {
  const probe = document.createElement("span");
  probe.style.color = `var(${token})`;
  document.body.append(probe);
  const { color } = getComputedStyle(probe);
  probe.remove();
  return color;
}
