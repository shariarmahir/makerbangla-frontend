// IEC 60063 E96 preferred values, listed in Vishay's E-series reference.
const e96 = [
  100, 102, 105, 107, 110, 113, 115, 118, 121, 124, 127, 130,
  133, 137, 140, 143, 147, 150, 154, 158, 162, 165, 169, 174,
  178, 182, 187, 191, 196, 200, 205, 210, 215, 221, 226, 232,
  237, 243, 249, 255, 261, 267, 274, 280, 287, 294, 301, 309,
  316, 324, 332, 340, 348, 357, 365, 374, 383, 392, 402, 412,
  422, 432, 442, 453, 464, 475, 487, 499, 511, 523, 536, 549,
  562, 576, 590, 604, 619, 634, 649, 665, 681, 698, 715, 732,
  750, 768, 787, 806, 825, 845, 866, 887, 909, 931, 953, 976,
];

export const resistorValues = Array.from({ length: 11 }, (_, index) =>
  e96.map((base) => Number((base * 10 ** (index - 5)).toPrecision(3))),
).flat();

export function formatResistance(ohms: number) {
  const [factor, unit] = ohms >= 1_000_000 ? [1_000_000, "MΩ"] : ohms >= 1_000 ? [1_000, "kΩ"] : ohms < 1 ? [0.001, "mΩ"] : [1, "Ω"];
  return `${Number((ohms / factor).toPrecision(4))} ${unit}`;
}
