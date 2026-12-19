# Unit Converter

A length, weight and temperature converter built with plain HTML, CSS and
JavaScript — no libraries, no API. Type a value and the result updates live.

**Live demo:** https://mz128675-afk.github.io/js-unit-converter/ *(once uploaded)*

## Features

- **Three categories** — Length (mm, cm, m, km, inch, foot, yard, mile),
  Weight (mg, g, kg, tonne, ounce, pound) and Temperature (°C, °F, Kelvin)
- **Live result** as you type, with a swap button (⇄) to reverse the units
- **Formula line** for the chosen pair — e.g. `1 km = 0.621371 mi`, or for
  temperature the real formula `°F = °C × 9/5 + 32`
- **"In all units" table** — your value converted into every unit of the
  category at once; click any row to convert to that unit
- **Common conversions** — one-click presets like `37 °C → °F (body temp)`,
  `1 kg → pounds`, `6 ft → cm`
- **Copy result** button (`1 km = 0.621371 mi`) with a clipboard fallback
- **Saved history** — save conversions to a list kept in `localStorage`
  (newest first, up to 20, delete one or clear all)
- **Honest validation** — empty/non-number input, negative length or weight,
  and temperatures below absolute zero (−273.15 °C) are refused with a clear
  message instead of a wrong answer
- **Smart number formatting** — thousands separators, up to 6 decimal places,
  scientific notation only for very large/small results
- Responsive layout and reduced-motion support

## How the maths works

Length and weight convert through a base unit (metre / kilogram): every unit
stores how many base units it is worth, so any pair converts with one exact
formula — `value × fromFactor ÷ toFactor`. Temperature is different because
it has an offset, so it converts through Celsius with the real formulas
(`°F = °C × 9/5 + 32`, `K = °C + 273.15`).

## Run it

Open `index.html` in any browser — that's it. No build step, no server.

## Tests

The conversion logic is covered by a Node test file:

```bash
node test_converter.js
# 118/118 checks pass
```

It checks known conversions (1 mile = 1.609344 km, 37 °C = 98.6 °F,
−40 °C = −40 °F), round trips, the absolute-zero limits, number formatting,
presets/defaults, and history save/load including corrupt-storage handling.

## Tech used

- HTML5
- CSS3 (custom properties, grid, flexbox)
- JavaScript (DOM events, `localStorage`, Clipboard API)

---

Built by **Mirza Zubair** as part of a daily portfolio project series.
