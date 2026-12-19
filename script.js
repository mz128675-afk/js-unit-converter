"use strict";

/* ============================================================
   JS Unit Converter — Mirza Zubair
   Length, Weight and Temperature conversions with live results.
   Pure logic first (unit-tested in test_converter.js), then the
   page wiring at the bottom. No fetch / no API — everything is
   calculated in the browser.
   ============================================================ */

/* ---------- Unit data ----------
   Length and Weight use a base unit (metre / kilogram):
   `toBase` = how many base units one of this unit is worth.
   Temperature is NOT linear (it has an offset), so it is
   converted through Celsius with real formulas instead. */

const CATEGORIES = {
  length: {
    label: "Length",
    base: "m",
    units: [
      { id: "mm", name: "Millimetre", symbol: "mm", toBase: 0.001 },
      { id: "cm", name: "Centimetre", symbol: "cm", toBase: 0.01 },
      { id: "m", name: "Metre", symbol: "m", toBase: 1 },
      { id: "km", name: "Kilometre", symbol: "km", toBase: 1000 },
      { id: "in", name: "Inch", symbol: "in", toBase: 0.0254 },
      { id: "ft", name: "Foot", symbol: "ft", toBase: 0.3048 },
      { id: "yd", name: "Yard", symbol: "yd", toBase: 0.9144 },
      { id: "mi", name: "Mile", symbol: "mi", toBase: 1609.344 },
    ],
    defaultAmount: "1",
    defaultFrom: "km",
    defaultTo: "mi",
    presets: [
      { label: "1 km → miles", amount: "1", from: "km", to: "mi" },
      { label: "100 cm → inches", amount: "100", from: "cm", to: "in" },
      { label: "1 mile → km", amount: "1", from: "mi", to: "km" },
      { label: "6 ft → cm", amount: "6", from: "ft", to: "cm" },
    ],
  },
  weight: {
    label: "Weight",
    base: "kg",
    units: [
      { id: "mg", name: "Milligram", symbol: "mg", toBase: 0.000001 },
      { id: "g", name: "Gram", symbol: "g", toBase: 0.001 },
      { id: "kg", name: "Kilogram", symbol: "kg", toBase: 1 },
      { id: "t", name: "Tonne", symbol: "t", toBase: 1000 },
      { id: "oz", name: "Ounce", symbol: "oz", toBase: 0.028349523125 },
      { id: "lb", name: "Pound", symbol: "lb", toBase: 0.45359237 },
    ],
    defaultAmount: "1",
    defaultFrom: "kg",
    defaultTo: "lb",
    presets: [
      { label: "1 kg → pounds", amount: "1", from: "kg", to: "lb" },
      { label: "500 g → ounces", amount: "500", from: "g", to: "oz" },
      { label: "1 pound → kg", amount: "1", from: "lb", to: "kg" },
      { label: "70 kg → pounds", amount: "70", from: "kg", to: "lb" },
    ],
  },
  temperature: {
    label: "Temperature",
    base: "c",
    units: [
      { id: "c", name: "Celsius", symbol: "°C" },
      { id: "f", name: "Fahrenheit", symbol: "°F" },
      { id: "k", name: "Kelvin", symbol: "K" },
    ],
    defaultAmount: "37",
    defaultFrom: "c",
    defaultTo: "f",
    presets: [
      { label: "37 °C → °F (body temp)", amount: "37", from: "c", to: "f" },
      { label: "100 °C → °F (boiling)", amount: "100", from: "c", to: "f" },
      { label: "32 °F → °C (freezing)", amount: "32", from: "f", to: "c" },
      { label: "0 °C → Kelvin", amount: "0", from: "c", to: "k" },
    ],
  },
};

const MAX_ABS_VALUE = 1e15;
const HISTORY_KEY = "unit-converter-history-v1";
const HISTORY_LIMIT = 20;

function getUnit(category, unitId) {
  const cat = CATEGORIES[category];
  if (!cat) return null;
  return cat.units.find((u) => u.id === unitId) || null;
}

/* ---------- Conversion maths ---------- */

function toCelsius(value, fromId) {
  if (fromId === "c") return value;
  if (fromId === "f") return ((value - 32) * 5) / 9;
  if (fromId === "k") return value - 273.15;
  return NaN;
}

function fromCelsius(celsius, toId) {
  if (toId === "c") return celsius;
  if (toId === "f") return (celsius * 9) / 5 + 32;
  if (toId === "k") return celsius + 273.15;
  return NaN;
}

/* Convert `value` between two units of one category.
   Returns NaN for unknown category/unit or non-finite input. */
function convert(category, value, fromId, toId) {
  const from = getUnit(category, fromId);
  const to = getUnit(category, toId);
  if (!from || !to || typeof value !== "number" || !Number.isFinite(value)) {
    return NaN;
  }
  if (fromId === toId) return value;
  if (category === "temperature") {
    return fromCelsius(toCelsius(value, fromId), toId);
  }
  return (value * from.toBase) / to.toBase;
}

/* The amount expressed in every unit of the category (for the
   "in all units" table). Returns [] when the input is invalid. */
function convertToAll(category, value, fromId) {
  const cat = CATEGORIES[category];
  if (!cat || !getUnit(category, fromId)) return [];
  return cat.units.map((unit) => ({
    unit,
    value: convert(category, value, fromId, unit.id),
  }));
}

/* Human-readable formula for the chosen pair. */
function formulaText(category, fromId, toId) {
  const from = getUnit(category, fromId);
  const to = getUnit(category, toId);
  if (!from || !to) return "";
  if (fromId === toId) return "Same unit — the value stays the same.";
  if (category === "temperature") {
    const formulas = {
      "c>f": "°F = °C × 9/5 + 32",
      "f>c": "°C = (°F − 32) × 5/9",
      "c>k": "K = °C + 273.15",
      "k>c": "°C = K − 273.15",
      "f>k": "K = (°F − 32) × 5/9 + 273.15",
      "k>f": "°F = (K − 273.15) × 9/5 + 32",
    };
    return formulas[fromId + ">" + toId] || "";
  }
  const oneUnit = convert(category, 1, fromId, toId);
  return "1 " + from.symbol + " = " + formatNumber(oneUnit) + " " + to.symbol;
}

/* ---------- Validation ---------- */

/* Absolute zero in each temperature unit — nothing can be colder. */
const ABSOLUTE_ZERO = { c: -273.15, f: -459.67, k: 0 };

/* Validate the typed amount for a category + source unit.
   Returns { ok: true, value } or { ok: false, error }. */
function validateAmount(category, raw, fromId) {
  const text = String(raw == null ? "" : raw).trim();
  if (text === "") return { ok: false, error: "Please enter a value to convert." };
  const value = Number(text);
  if (!Number.isFinite(value)) {
    return { ok: false, error: "That is not a number — please type digits only, like 12.5." };
  }
  if (Math.abs(value) > MAX_ABS_VALUE) {
    return { ok: false, error: "That value is too large to convert." };
  }
  if (category === "length" && value < 0) {
    return { ok: false, error: "Length cannot be negative." };
  }
  if (category === "weight" && value < 0) {
    return { ok: false, error: "Weight cannot be negative." };
  }
  if (category === "temperature") {
    const limit = ABSOLUTE_ZERO[fromId];
    if (limit !== undefined && value < limit) {
      const unit = getUnit(category, fromId);
      return {
        ok: false,
        error:
          "That is below absolute zero (" +
          formatNumber(limit) +
          " " +
          (unit ? unit.symbol : "") +
          ") — nothing can be colder than that.",
      };
    }
  }
  return { ok: true, value };
}

/* ---------- Number formatting ---------- */

/* Friendly display: thousands separators, up to 6 decimal places
   (trailing zeros trimmed), scientific notation only for very
   large or very small results. -0 is shown as 0. */
function formatNumber(value) {
  if (typeof value !== "number" || !Number.isFinite(value)) return "—";
  if (value === 0) return "0";
  const abs = Math.abs(value);
  if (abs >= 1e12 || abs < 1e-6) {
    return value.toExponential(6).replace(/\.?0+e/, "e");
  }
  const rounded = Math.round(value * 1e6) / 1e6;
  if (rounded === 0) return "0";
  const negative = rounded < 0;
  const parts = Math.abs(rounded).toFixed(6).split(".");
  const intPart = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const fracPart = parts[1].replace(/0+$/, "");
  return (negative ? "-" : "") + intPart + (fracPart ? "." + fracPart : "");
}

/* "1 km = 0.621371 mi" — used for the result line, copy and history. */
function conversionText(category, value, fromId, toId) {
  const from = getUnit(category, fromId);
  const to = getUnit(category, toId);
  if (!from || !to) return "";
  const result = convert(category, value, fromId, toId);
  return (
    formatNumber(value) +
    " " +
    from.symbol +
    " = " +
    formatNumber(result) +
    " " +
    to.symbol
  );
}

/* ---------- Saved history (localStorage) ---------- */

/* Keep only well-formed history rows, newest first, capped. */
function sanitiseHistory(raw) {
  if (!Array.isArray(raw)) return [];
  const clean = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== "object") continue;
    const { category, value, fromId, toId } = entry;
    if (!CATEGORIES[category]) continue;
    if (!getUnit(category, fromId) || !getUnit(category, toId)) continue;
    if (typeof value !== "number" || !Number.isFinite(value)) continue;
    clean.push({
      id: typeof entry.id === "number" ? entry.id : clean.length + 1,
      category,
      value,
      fromId,
      toId,
      date: typeof entry.date === "string" ? entry.date : "",
    });
    if (clean.length >= HISTORY_LIMIT) break;
  }
  return clean;
}

function loadHistory(storage) {
  try {
    const raw = storage.getItem(HISTORY_KEY);
    if (!raw) return [];
    return sanitiseHistory(JSON.parse(raw));
  } catch (err) {
    return [];
  }
}

function saveHistory(storage, history) {
  try {
    storage.setItem(HISTORY_KEY, JSON.stringify(history.slice(0, HISTORY_LIMIT)));
  } catch (err) {
    /* storage full/blocked — the converter itself still works */
  }
}

/* ============================================================
   Page wiring (browser only)
   ============================================================ */

if (typeof document !== "undefined") {
  const els = {
    tabs: document.querySelectorAll(".tab-btn"),
    amount: document.getElementById("amount"),
    fromUnit: document.getElementById("from-unit"),
    toUnit: document.getElementById("to-unit"),
    swapBtn: document.getElementById("swap-btn"),
    resultValue: document.getElementById("result-value"),
    resultLine: document.getElementById("result-line"),
    formula: document.getElementById("formula"),
    error: document.getElementById("error"),
    presets: document.getElementById("presets"),
    allUnitsBody: document.getElementById("all-units-body"),
    allUnitsTitle: document.getElementById("all-units-title"),
    copyBtn: document.getElementById("copy-btn"),
    saveBtn: document.getElementById("save-btn"),
    resetBtn: document.getElementById("reset-btn"),
    copyNote: document.getElementById("copy-note"),
    historyList: document.getElementById("history-list"),
    historyEmpty: document.getElementById("history-empty"),
    clearHistoryBtn: document.getElementById("clear-history-btn"),
  };

  let category = "length";
  let history = loadHistory(window.localStorage);

  function fillUnitSelect(select, selectedId) {
    select.innerHTML = "";
    for (const unit of CATEGORIES[category].units) {
      const option = document.createElement("option");
      option.value = unit.id;
      option.textContent = unit.name + " (" + unit.symbol + ")";
      select.appendChild(option);
    }
    select.value = selectedId;
  }

  function renderPresets() {
    els.presets.innerHTML = "";
    for (const preset of CATEGORIES[category].presets) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "chip";
      btn.textContent = preset.label;
      btn.addEventListener("click", () => {
        els.amount.value = preset.amount;
        els.fromUnit.value = preset.from;
        els.toUnit.value = preset.to;
        update();
      });
      els.presets.appendChild(btn);
    }
  }

  function setCategory(next) {
    category = next;
    els.tabs.forEach((tab) => {
      const active = tab.dataset.category === next;
      tab.classList.toggle("active", active);
      tab.setAttribute("aria-selected", active ? "true" : "false");
    });
    const cat = CATEGORIES[category];
    els.amount.value = cat.defaultAmount;
    fillUnitSelect(els.fromUnit, cat.defaultFrom);
    fillUnitSelect(els.toUnit, cat.defaultTo);
    renderPresets();
    update();
  }

  function currentConversion() {
    const check = validateAmount(category, els.amount.value, els.fromUnit.value);
    if (!check.ok) return check;
    return {
      ok: true,
      value: check.value,
      fromId: els.fromUnit.value,
      toId: els.toUnit.value,
      result: convert(category, check.value, els.fromUnit.value, els.toUnit.value),
    };
  }

  function update() {
    const conv = currentConversion();
    els.copyNote.textContent = "";
    if (!conv.ok) {
      els.error.textContent = conv.error;
      els.error.hidden = false;
      els.resultValue.textContent = "—";
      els.resultLine.textContent = "Fix the value above to see the result.";
      els.formula.textContent = formulaText(category, els.fromUnit.value, els.toUnit.value);
      els.allUnitsBody.innerHTML = "";
      els.allUnitsTitle.textContent = "In all " + CATEGORIES[category].label.toLowerCase() + " units";
      els.copyBtn.disabled = true;
      els.saveBtn.disabled = true;
      return;
    }
    els.error.hidden = true;
    els.error.textContent = "";
    const toUnit = getUnit(category, conv.toId);
    els.resultValue.textContent = formatNumber(conv.result) + " " + toUnit.symbol;
    els.resultLine.textContent = conversionText(category, conv.value, conv.fromId, conv.toId);
    els.formula.textContent = "Formula: " + formulaText(category, conv.fromId, conv.toId);
    els.copyBtn.disabled = false;
    els.saveBtn.disabled = false;

    const fromUnit = getUnit(category, conv.fromId);
    els.allUnitsTitle.textContent =
      formatNumber(conv.value) + " " + fromUnit.symbol + " in all " +
      CATEGORIES[category].label.toLowerCase() + " units";
    els.allUnitsBody.innerHTML = "";
    for (const row of convertToAll(category, conv.value, conv.fromId)) {
      const tr = document.createElement("tr");
      if (row.unit.id === conv.toId) tr.className = "current";
      tr.title = "Click to convert to " + row.unit.name;
      const nameCell = document.createElement("td");
      nameCell.textContent = row.unit.name + " (" + row.unit.symbol + ")";
      const valueCell = document.createElement("td");
      valueCell.className = "num";
      valueCell.textContent = formatNumber(row.value);
      tr.appendChild(nameCell);
      tr.appendChild(valueCell);
      tr.addEventListener("click", () => {
        els.toUnit.value = row.unit.id;
        update();
      });
      els.allUnitsBody.appendChild(tr);
    }
  }

  function renderHistory() {
    els.historyList.innerHTML = "";
    els.historyEmpty.hidden = history.length > 0;
    els.clearHistoryBtn.disabled = history.length === 0;
    for (const entry of history) {
      const li = document.createElement("li");
      const text = document.createElement("span");
      text.className = "history-text";
      text.textContent =
        CATEGORIES[entry.category].label + ": " +
        conversionText(entry.category, entry.value, entry.fromId, entry.toId) +
        (entry.date ? "  ·  " + entry.date : "");
      const del = document.createElement("button");
      del.type = "button";
      del.className = "history-delete";
      del.textContent = "Delete";
      del.setAttribute("aria-label", "Delete this saved conversion");
      del.addEventListener("click", () => {
        history = history.filter((h) => h.id !== entry.id);
        saveHistory(window.localStorage, history);
        renderHistory();
      });
      li.appendChild(text);
      li.appendChild(del);
      els.historyList.appendChild(li);
    }
  }

  els.tabs.forEach((tab) => {
    tab.addEventListener("click", () => setCategory(tab.dataset.category));
  });
  els.amount.addEventListener("input", update);
  els.fromUnit.addEventListener("change", update);
  els.toUnit.addEventListener("change", update);

  els.swapBtn.addEventListener("click", () => {
    const from = els.fromUnit.value;
    els.fromUnit.value = els.toUnit.value;
    els.toUnit.value = from;
    update();
  });

  els.resetBtn.addEventListener("click", () => setCategory(category));

  els.copyBtn.addEventListener("click", async () => {
    const conv = currentConversion();
    if (!conv.ok) return;
    const text = conversionText(category, conv.value, conv.fromId, conv.toId);
    try {
      await navigator.clipboard.writeText(text);
      els.copyNote.textContent = "Copied: " + text;
    } catch (err) {
      els.copyNote.textContent = text;
    }
  });

  els.saveBtn.addEventListener("click", () => {
    const conv = currentConversion();
    if (!conv.ok) return;
    history.unshift({
      id: Date.now(),
      category,
      value: conv.value,
      fromId: conv.fromId,
      toId: conv.toId,
      date: new Date().toLocaleDateString("en-GB", {
        day: "numeric", month: "short", year: "numeric",
      }),
    });
    history = sanitiseHistory(history);
    saveHistory(window.localStorage, history);
    renderHistory();
    els.copyNote.textContent = "Saved to history below.";
  });

  els.clearHistoryBtn.addEventListener("click", () => {
    history = [];
    saveHistory(window.localStorage, history);
    renderHistory();
  });

  setCategory("length");
  renderHistory();
}

/* Exported for the Node test file; ignored in the browser. */
if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    CATEGORIES,
    getUnit,
    convert,
    convertToAll,
    formulaText,
    validateAmount,
    formatNumber,
    conversionText,
    sanitiseHistory,
    loadHistory,
    saveHistory,
    HISTORY_LIMIT,
  };
}
