import { describe, expect, it } from "vitest";
import { formatSkala, parseSkala } from "./uang";

describe("parseSkala / formatSkala", () => {
  it("mengubah tulisan jadi bilangan bulat sesuai skala", () => {
    expect(parseSkala("25000", 2)).toBe(2500000n);
    expect(parseSkala("25000.5", 2)).toBe(2500050n);
    expect(parseSkala("18", 3)).toBe(18000n);
    expect(parseSkala("0.125", 3)).toBe(125n);
    expect(parseSkala("150.000", 3)).toBe(150000n);
  });
  it("bolak-balik tetap sama", () => {
    expect(formatSkala(11550000n, 2)).toBe("115500.00");
    expect(formatSkala(5n, 2)).toBe("0.05");
    expect(formatSkala(0n, 3)).toBe("0.000");
    expect(formatSkala(18500n, 3)).toBe("18.500");
  });
  it("tidak meleset seperti 0.1 + 0.2", () => {
    expect(parseSkala("0.1", 3) + parseSkala("0.2", 3)).toBe(parseSkala("0.3", 3));
  });
});


