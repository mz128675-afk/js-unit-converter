"use strict";

/* Tests for the Unit Converter logic. Run: node test_converter.js */

const {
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
} = require("./script.js");

let passed = 0;
let failed = 0;

function check(name, condition) {
  if (condition) {
    passed++;
  } else {
    failed++;
    console.log("FAIL: " + name);
  }
}

function near(name, actual, expected, tolerance) {
  const tol = tolerance === undefined ? 1e-9 : tolerance;
  check(
    name + " (got " + actual + ", want " + expected + ")",
    Math.abs(actual - expected) <= tol
  );
}

/* ---------- Length ---------- */
near("1 km = 1000 m", convert("length", 1, "km", "m"), 1000);
near("1 m = 1000 mm", convert("length", 1, "m", "mm"), 1000);
near("1 inch = 2.54 cm", convert("length", 1, "in", "cm"), 2.54);
near("1 foot = 12 inches", convert("length", 1, "ft", "in"), 12);
near("1 yard = 3 feet", convert("length", 1, "yd", "ft"), 3);
near("1 mile = 1.609344 km", convert("length", 1, "mi", "km"), 1.609344);
near("1 km in miles", convert("length", 1, "km", "mi"), 0.621371192237334, 1e-12);
near("100 cm in inches", convert("length", 100, "cm", "in"), 39.37007874015748, 1e-12);
near("6 ft = 182.88 cm", convert("length", 6, "ft", "cm"), 182.88);
near("same unit stays same", convert("length", 42.5, "m", "m"), 42.5);
near("zero stays zero", convert("length", 0, "km", "mi"), 0);
near(
  "length round trip km->mi->km",
  convert("length", convert("length", 12.34, "km", "mi"), "mi", "km"),
  12.34
);

/* ---------- Weight ---------- */
near("1 kg in pounds", convert("weight", 1, "kg", "lb"), 2.2046226218487757, 1e-12);
near("1 pound = 0.45359237 kg", convert("weight", 1, "lb", "kg"), 0.45359237);
near("500 g in ounces", convert("weight", 500, "g", "oz"), 17.63698097478957, 1e-11);
near("1 ounce in grams", convert("weight", 1, "oz", "g"), 28.349523125);
near("1 tonne = 1000 kg", convert("weight", 1, "t", "kg"), 1000);
near("1 kg = 1,000,000 mg", convert("weight", 1, "kg", "mg"), 1000000);
near("70 kg in pounds", convert("weight", 70, "kg", "lb"), 154.3235835294143, 1e-10);
near(
  "weight round trip kg->lb->kg",
  convert("weight", convert("weight", 65.5, "kg", "lb"), "lb", "kg"),
  65.5
);

/* ---------- Temperature (offset formulas, not ratios) ---------- */
near("37 C = 98.6 F (body temp)", convert("temperature", 37, "c", "f"), 98.6);
near("100 C = 212 F (boiling)", convert("temperature", 100, "c", "f"), 212);
near("32 F = 0 C (freezing)", convert("temperature", 32, "f", "c"), 0);
near("0 C = 273.15 K", convert("temperature", 0, "c", "k"), 273.15);
near("-40 C = -40 F (the crossover)", convert("temperature", -40, "c", "f"), -40);
near("0 K = -273.15 C (absolute zero)", convert("temperature", 0, "k", "c"), -273.15);
near("0 K = -459.67 F", convert("temperature", 0, "k", "f"), -459.67);
near("273.15 K = 32 F", convert("temperature", 273.15, "k", "f"), 32);
near("-459.67 F = 0 K", convert("temperature", -459.67, "f", "k"), 0, 1e-9);
near(
  "temperature round trip C->F->C",
  convert("temperature", convert("temperature", 21.5, "c", "f"), "f", "c"),
  21.5
);

/* ---------- Unknown / invalid conversion requests ---------- */
check("unknown category is NaN", Number.isNaN(convert("speed", 1, "km", "mi")));
check("unit from another category is NaN", Number.isNaN(convert("length", 1, "kg", "m")));
check("unknown target unit is NaN", Number.isNaN(convert("length", 1, "km", "zz")));
check("non-number value is NaN", Number.isNaN(convert("length", "5", "km", "m")));
check("Infinity value is NaN", Number.isNaN(convert("length", Infinity, "km", "m")));
check("getUnit finds a unit", getUnit("length", "km").symbol === "km");
check("getUnit rejects junk", getUnit("length", "kg") === null && getUnit("nope", "km") === null);

/* ---------- All-units table data ---------- */
const allLength = convertToAll("length", 1, "km");
check("all-units length has 8 rows", allLength.length === 8);
near("1 km row: metres", allLength.find((r) => r.unit.id === "m").value, 1000);
near("1 km row: centimetres", allLength.find((r) => r.unit.id === "cm").value, 100000);
check("all-units weight has 6 rows", convertToAll("weight", 1, "kg").length === 6);
check("all-units temperature has 3 rows", convertToAll("temperature", 0, "c").length === 3);
check("all-units junk category is empty", convertToAll("speed", 1, "km").length === 0);

/* ---------- Formula text ---------- */
check("formula km->m", formulaText("length", "km", "m") === "1 km = 1,000 m");
check("formula kg->lb", formulaText("weight", "kg", "lb") === "1 kg = 2.204623 lb");
check("formula C->F", formulaText("temperature", "c", "f") === "°F = °C × 9/5 + 32");
check("formula F->C", formulaText("temperature", "f", "c") === "°C = (°F − 32) × 5/9");
check("formula K->F", formulaText("temperature", "k", "f") === "°F = (K − 273.15) × 9/5 + 32");
check(
  "formula same unit",
  formulaText("length", "m", "m") === "Same unit — the value stays the same."
);
check("formula junk is empty", formulaText("length", "km", "zz") === "");

/* ---------- Validation ---------- */
check("empty input rejected", validateAmount("length", "", "km").ok === false);
check("spaces-only rejected", validateAmount("length", "   ", "km").ok === false);
check("letters rejected", validateAmount("length", "abc", "km").ok === false);
check("negative length rejected", validateAmount("length", "-5", "km").ok === false);
check("negative weight rejected", validateAmount("weight", "-1", "kg").ok === false);
check("zero length allowed", validateAmount("length", "0", "km").ok === true);
check("negative temperature allowed", validateAmount("temperature", "-10", "c").ok === true);
check("below absolute zero C rejected", validateAmount("temperature", "-300", "c").ok === false);
check("absolute zero C allowed", validateAmount("temperature", "-273.15", "c").ok === true);
check("below absolute zero F rejected", validateAmount("temperature", "-500", "f").ok === false);
check("absolute zero F allowed", validateAmount("temperature", "-459.67", "f").ok === true);
check("negative Kelvin rejected", validateAmount("temperature", "-1", "k").ok === false);
check("zero Kelvin allowed", validateAmount("temperature", "0", "k").ok === true);
check("huge value rejected", validateAmount("length", "10000000000000000", "km").ok === false);
check("trimmed decimal accepted", validateAmount("length", " 12.5 ", "km").value === 12.5);
check("scientific notation accepted", validateAmount("length", "1e3", "m").value === 1000);
check(
  "absolute-zero error explains itself",
  validateAmount("temperature", "-300", "c").error.includes("absolute zero")
);

/* ---------- Number formatting ---------- */
check("format 0", formatNumber(0) === "0");
check("format -0 as 0", formatNumber(-0) === "0");
check("format thousands", formatNumber(1000) === "1,000");
check("format big decimal", formatNumber(1234567.8912) === "1,234,567.8912");
check("format 6 decimal places", formatNumber(0.621371192237334) === "0.621371");
check("format trims trailing zeros", formatNumber(2.5) === "2.5");
check("format 182.88", formatNumber(182.88) === "182.88");
check("format negative", formatNumber(-40) === "-40");
check("format million", formatNumber(1000000) === "1,000,000");
check("format tiny uses exponent", formatNumber(0.0000001) === "1e-7");
check("format 1.5e-7", formatNumber(1.5e-7) === "1.5e-7");
check("format 0.000001 stays decimal", formatNumber(0.000001) === "0.000001");
check("format huge uses exponent", formatNumber(1e12) === "1e+12");
check("format NaN is a dash", formatNumber(NaN) === "—");
check("format rounds half up at 6dp", formatNumber(154.3235835294143) === "154.323584");

/* ---------- Conversion text (result line / copy / history) ---------- */
check(
  "conversion text km->mi",
  conversionText("length", 1, "km", "mi") === "1 km = 0.621371 mi"
);
check(
  "conversion text body temp",
  conversionText("temperature", 37, "c", "f") === "37 °C = 98.6 °F"
);
check("conversion text junk is empty", conversionText("length", 1, "km", "zz") === "");

/* ---------- Defaults and presets are all real ---------- */
for (const [key, cat] of Object.entries(CATEGORIES)) {
  check(key + " default from-unit exists", getUnit(key, cat.defaultFrom) !== null);
  check(key + " default to-unit exists", getUnit(key, cat.defaultTo) !== null);
  check(
    key + " default amount is valid",
    validateAmount(key, cat.defaultAmount, cat.defaultFrom).ok === true
  );
  check(key + " has 4 presets", cat.presets.length === 4);
  for (const preset of cat.presets) {
    const checkResult = validateAmount(key, preset.amount, preset.from);
    check(
      key + " preset '" + preset.label + "' is valid and converts",
      checkResult.ok &&
        Number.isFinite(convert(key, checkResult.value, preset.from, preset.to))
    );
  }
}
check(
  "default view: 1 km = 0.621371 mi",
  conversionText("length", 1, "km", "mi") === "1 km = 0.621371 mi"
);

/* ---------- History sanitising + storage ---------- */
const messy = [
  { id: 3, category: "length", value: 1, fromId: "km", toId: "mi", date: "16 Dec 2026" },
  { id: 2, category: "speed", value: 1, fromId: "km", toId: "mi", date: "" },
  { id: 1, category: "weight", value: "heavy", fromId: "kg", toId: "lb", date: "" },
  null,
  "junk",
  { category: "temperature", value: 37, fromId: "c", toId: "f" },
];
const cleaned = sanitiseHistory(messy);
check("sanitise keeps only valid rows", cleaned.length === 2);
check("sanitise keeps newest first", cleaned[0].id === 3);
check("sanitise fills a missing date", cleaned[1].date === "");
check("sanitise non-array is empty", sanitiseHistory("nope").length === 0);

const many = Array.from({ length: 30 }, (_, i) => ({
  id: i,
  category: "length",
  value: i,
  fromId: "m",
  toId: "cm",
  date: "",
}));
check("history capped at limit", sanitiseHistory(many).length === HISTORY_LIMIT);

function fakeStorage(initial) {
  const data = Object.assign({}, initial);
  return {
    getItem: (k) => (k in data ? data[k] : null),
    setItem: (k, v) => {
      data[k] = String(v);
    },
    data,
  };
}

const storage = fakeStorage({});
check("empty storage loads empty history", loadHistory(storage).length === 0);
saveHistory(storage, cleaned);
const reloaded = loadHistory(storage);
check("save/load round trip", reloaded.length === 2 && reloaded[0].value === 1);
const corrupt = fakeStorage({ "unit-converter-history-v1": "{not json" });
check("corrupt storage loads empty, no crash", loadHistory(corrupt).length === 0);

console.log(passed + "/" + (passed + failed) + " checks pass");
if (failed > 0) process.exit(1);
