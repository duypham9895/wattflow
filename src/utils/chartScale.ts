export interface NiceAxisScale {
  domain: [number, number];
  ticks: number[];
}

export interface NiceAxisOptions {
  padding?: number;
  targetIntervals?: number;
  includeZero?: boolean;
  minStep?: number;
}

const FRACTION_STEPS = [0.5, 1, 2, 2.5, 3, 5, 10, 15, 20, 25, 50, 100];
const INTEGER_STEPS = [1, 2, 3, 5, 10, 15, 20, 25, 50, 100];

/**
 * Compute uniform, round axis ticks and bounds for Recharts YAxis so ticks
 * always have equal intervals and clean integer/decimal formatting.
 */
export function buildNiceAxisScale(
  values: readonly number[],
  options: NiceAxisOptions = {},
): NiceAxisScale {
  const {
    padding = 0.8,
    targetIntervals = 4,
    includeZero = false,
    minStep = 1,
  } = options;

  const finite = values.filter((v) => typeof v === 'number' && Number.isFinite(v));
  if (finite.length === 0) {
    return { domain: [0, 4], ticks: [0, 1, 2, 3, 4] };
  }

  let rawMin = Math.min(...finite) - padding;
  let rawMax = Math.max(...finite) + padding;

  if (includeZero) {
    rawMin = Math.min(rawMin, 0);
    rawMax = Math.max(rawMax, 0);
  }

  const effectiveMinStep = Math.max(0.5, minStep);
  const minSpan = effectiveMinStep * 2;
  if (rawMax - rawMin < minSpan) {
    const mid = (rawMin + rawMax) / 2;
    rawMin = mid - minSpan / 2;
    rawMax = mid + minSpan / 2;
    if (includeZero) {
      rawMin = Math.min(rawMin, 0);
      rawMax = Math.max(rawMax, 0);
    }
  }

  const candidates = (effectiveMinStep >= 1 ? INTEGER_STEPS : FRACTION_STEPS).filter(
    (s) => s >= effectiveMinStep,
  );
  const stepsPool = candidates.length > 0 ? candidates : [effectiveMinStep];

  let chosenStep = stepsPool[stepsPool.length - 1];
  for (const step of stepsPool) {
    const startIdx = Math.floor(rawMin / step);
    const endIdx = Math.ceil(rawMax / step);
    const intervals = endIdx - startIdx;
    if (intervals <= targetIntervals + 1) {
      chosenStep = step;
      break;
    }
  }

  // Handle unusually large spans beyond 100 cleanly
  const startIdx = Math.floor(rawMin / chosenStep);
  const endIdx = Math.ceil(rawMax / chosenStep);
  if (endIdx - startIdx > targetIntervals + 2) {
    const rawStep = (rawMax - rawMin) / Math.max(2, targetIntervals);
    chosenStep = Math.max(effectiveMinStep, Math.ceil(rawStep / 50) * 50);
  }

  const finalStartIdx = Math.floor(rawMin / chosenStep);
  let finalEndIdx = Math.ceil(rawMax / chosenStep);
  if (finalEndIdx <= finalStartIdx) {
    finalEndIdx = finalStartIdx + 2;
  }

  const ticks: number[] = [];
  for (let i = finalStartIdx; i <= finalEndIdx; i += 1) {
    const val = Number((i * chosenStep).toFixed(2));
    ticks.push(Object.is(val, -0) ? 0 : val);
  }

  return {
    domain: [ticks[0], ticks[ticks.length - 1]],
    ticks,
  };
}
