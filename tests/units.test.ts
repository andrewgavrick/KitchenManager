
import { describe, expect, it } from "vitest";
import {
  areUnitsCompatible,
  convertToBaseUnit,
  convertUnit,
  getUnitDefinition,
  normalizeUnit,
} from "../src/domain/units";

describe("normalizeUnit", () => {
  it("normalizes whitespace and case", () => {
    expect(normalizeUnit(" КГ ")).toBe("кг");
  });
});

describe("getUnitDefinition", () => {
  it("returns a definition for known units", () => {
    expect(getUnitDefinition("кг")?.baseUnit).toBe("г");
  });

  it("returns undefined for unknown units", () => {
    expect(getUnitDefinition("щепотка")).toBeUndefined();
  });
});

describe("areUnitsCompatible", () => {
  it("allows mass conversion", () => {
    expect(areUnitsCompatible("кг", "г")).toBe(true);
  });

  it("rejects mass and volume conversion", () => {
    expect(areUnitsCompatible("г", "мл")).toBe(false);
  });

  it("allows identical unknown units", () => {
    expect(areUnitsCompatible("щепотка", "щепотка")).toBe(true);
  });

  it("rejects different unknown units", () => {
    expect(areUnitsCompatible("щепотка", "шт.")).toBe(false);
  });
});

describe("convertToBaseUnit", () => {
  it("converts kilograms to grams", () => {
    expect(convertToBaseUnit(2, "кг")).toEqual({
      amount: 2000,
      unit: "г",
    });
  });

  it("converts liters to milliliters", () => {
    expect(convertToBaseUnit(1.5, "л")).toEqual({
      amount: 1500,
      unit: "мл",
    });
  });

  it("preserves unknown units", () => {
    expect(convertToBaseUnit(2, "щепотка")).toEqual({
      amount: 2,
      unit: "щепотка",
    });
  });
});

describe("convertUnit", () => {
  it("converts grams to kilograms", () => {
    expect(convertUnit(1500, "г", "кг")).toBe(1.5);
  });

  it("throws for incompatible units", () => {
    expect(() => convertUnit(100, "г", "мл")).toThrow(
      "Incompatible units",
    );
  });
});
