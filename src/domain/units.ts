
export type UnitGroup = "mass" | "volume" | "count" | "unknown";

export interface UnitDefinition {
  readonly symbol: string;
  readonly group: UnitGroup;
  readonly baseUnit: string;
  readonly factor: number;
}

const UNITS: Record<string, UnitDefinition> = {
  г: {
    symbol: "г",
    group: "mass",
    baseUnit: "г",
    factor: 1,
  },
  кг: {
    symbol: "кг",
    group: "mass",
    baseUnit: "г",
    factor: 1000,
  },
  мл: {
    symbol: "мл",
    group: "volume",
    baseUnit: "мл",
    factor: 1,
  },
  л: {
    symbol: "л",
    group: "volume",
    baseUnit: "мл",
    factor: 1000,
  },
  "шт.": {
    symbol: "шт.",
    group: "count",
    baseUnit: "шт.",
    factor: 1,
  },
};

export function normalizeUnit(unit: string): string {
  return unit.trim().toLowerCase();
}

export function getUnitDefinition(
  unit: string,
): UnitDefinition | undefined {
  return UNITS[normalizeUnit(unit)];
}

export function areUnitsCompatible(
  first: string,
  second: string,
): boolean {
  const firstDefinition = getUnitDefinition(first);
  const secondDefinition = getUnitDefinition(second);

  if (!firstDefinition || !secondDefinition) {
    return normalizeUnit(first) === normalizeUnit(second);
  }

  return firstDefinition.group === secondDefinition.group;
}

export function convertToBaseUnit(
  amount: number,
  unit: string,
): { amount: number; unit: string } {
  const definition = getUnitDefinition(unit);

  if (!definition) {
    return {
      amount,
      unit: normalizeUnit(unit),
    };
  }

  return {
    amount: amount * definition.factor,
    unit: definition.baseUnit,
  };
}

export function convertUnit(
  amount: number,
  from: string,
  to: string,
): number {
  if (!areUnitsCompatible(from, to)) {
    throw new Error(`Incompatible units: ${from} and ${to}`);
  }

  const source = getUnitDefinition(from);
  const target = getUnitDefinition(to);

  if (!source || !target) {
    return amount;
  }

  return (amount * source.factor) / target.factor;
}
