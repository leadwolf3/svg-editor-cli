import { EditorError } from "./EditorError.js";

export class NumericValue {
  public static parse(value: string, label = "number"): number {
    const parsed = Number(value);
    if (!Number.isFinite(parsed)) {
      throw new EditorError(`invalid ${label}: ${value}`);
    }
    return parsed;
  }

  public static requirePositive(value: number, message: string): number {
    if (!Number.isFinite(value) || value <= 0) {
      throw new EditorError(message);
    }
    return value;
  }

  public static requireNonNegative(value: number, label: string): number {
    if (!Number.isFinite(value) || value < 0) {
      throw new EditorError(`${label} must be non-negative`);
    }
    return value;
  }
}

