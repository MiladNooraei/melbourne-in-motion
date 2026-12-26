/** Presentation only: interprets the saved rank estimate and saved conditional interval. */
import { num, type Row } from "./data";
export function commercialInterpretation(r: Row | undefined): string {
  if (!r || !Number.isFinite(num(r, "spearman_rho")))
    return "No saved rank comparison is available for this measure.";
  const rho = num(r, "spearman_rho"),
    direction =
      rho > 0
        ? "The point estimate suggests higher values of this measure tend to go with higher movement."
        : rho < 0
          ? "The point estimate suggests higher values of this measure tend to go with lower movement."
          : "The point estimate shows no monotonic rank association.";
  const low = num(r, "ci_low"),
    high = num(r, "ci_high");
  const uncertainty =
    !Number.isFinite(low) || !Number.isFinite(high)
      ? "The interval is withheld, so its directional uncertainty cannot be assessed here."
      : low <= 0 && high >= 0
        ? "The interval includes zero; the direction remains uncertain."
        : low > 0
          ? "The saved interval is above zero; this remains an exploratory association."
          : "The saved interval is below zero; this remains an exploratory association.";
  return `${direction} ${uncertainty} This establishes neither cause nor useful prediction.`;
}
