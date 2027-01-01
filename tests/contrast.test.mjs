import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const css = fs.readFileSync(new URL("../app/global.css", import.meta.url), "utf-8");
const blocks = {
  light: css.slice(css.indexOf('[data-theme="light"]'), css.indexOf(".dark,")),
  dark: css.slice(css.indexOf(".dark,"), css.indexOf("@theme")),
};

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const mix = (top, bottom, alpha) => top.map((value, i) => value * alpha + bottom[i] * (1 - alpha));
const luminance = (color) => {
  const [r, g, b] = color.map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

for (const [theme, block] of Object.entries(blocks)) {
  test(`${theme} theme text is readable (WCAG AA, 4.5:1)`, () => {
    const color = (name) => rgb(block.match(new RegExp(`--color-fd-${name}: (#[0-9a-f]{6})`))[1]);
    const primary = color("primary");
    const check = (label, text, surface) => assert.ok(contrast(text, surface) >= 4.5, `${label}: ${contrast(text, surface).toFixed(2)}`);

    check("button text", color("primary-foreground"), primary);
    for (const name of ["background", "card", "secondary"]) {
      check(`primary on ${name}`, primary, color(name));
      check(`muted text on ${name}`, color("muted-foreground"), color(name));
    }
    for (const name of ["background", "card", "secondary"]) check(`primary on tinted ${name}`, primary, mix(primary, color(name), 0.1));
  });
}
