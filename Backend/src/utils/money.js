/**
 * Decimal-safe monetary helpers using integer minor units (e.g. paise/cents).
 */
export const toMinorUnits = (amount) => {
  const num = Number(amount || 0);
  if (!Number.isFinite(num)) {
    throw new Error("Invalid monetary amount");
  }
  return Math.round(num * 100);
};

export const fromMinorUnits = (minorUnits) => {
  return Number((minorUnits / 100).toFixed(2));
};

export const roundMoney = (amount) => {
  return fromMinorUnits(toMinorUnits(amount));
};

export const addMoney = (...amounts) => {
  const totalMinor = amounts.reduce((sum, a) => sum + toMinorUnits(a), 0);
  return fromMinorUnits(totalMinor);
};

export const subtractMoney = (a, b) => {
  return fromMinorUnits(toMinorUnits(a) - toMinorUnits(b));
};

export const multiplyMoney = (amount, factor) => {
  const minor = Math.round(toMinorUnits(amount) * Number(factor || 0));
  return fromMinorUnits(minor);
};

export const percentageOfMoney = (amount, percent) => {
  const minor = Math.round((toMinorUnits(amount) * Number(percent || 0)) / 100);
  return fromMinorUnits(minor);
};
