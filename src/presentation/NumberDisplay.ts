export class NumberDisplay {
  public static format(value: number): string {
    return Number.isInteger(value) ? value.toFixed(0) : String(value);
  }
}

