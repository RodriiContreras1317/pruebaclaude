import { describe, expect, it } from "vitest";
import { centsToInput, formatMoney, parseAmount } from "@/lib/money";

describe("parseAmount", () => {
  it.each([
    ["1500", 150000],
    ["1500,5", 150050],
    ["1500,50", 150050],
    ["1.500", 150000],
    ["1.500,50", 150050],
    ["1.234.567,89", 123456789],
    ["$ 1.500", 150000],
    ["1500.5", 150050],
    ["0,99", 99],
  ])("%s -> %i centavos", (input, cents) => {
    expect(parseAmount(input)).toBe(cents);
  });

  it.each(["", "abc", "0", "-100", "1,234,5", "1.50.0", "12,345", "1500,555"])("rechaza %j", (input) => {
    expect(parseAmount(input)).toBeNull();
  });
});

describe("formateo", () => {
  it("formatea en pesos argentinos", () => {
    expect(formatMoney(150050).replace(/\s/g, " ")).toBe("$ 1.500,50");
  });

  it("vuelve al formato del campo", () => {
    expect(centsToInput(150000)).toBe("1500");
    expect(centsToInput(150005)).toBe("1500,05");
    expect(parseAmount(centsToInput(123456789))).toBe(123456789);
  });
});
