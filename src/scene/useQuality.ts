import { useMemo } from "react";
import { getInputProps } from "remotion";
import { resolveQuality, type QualityPreset } from "./lookConfig";

// Remotion input props (`--props='{"quality":"high"}'`) select the active preset.
// No props = standard. The value is stable for a whole render, so memo is safe.
export function useQuality(): QualityPreset {
  return useMemo(() => resolveQuality(getInputProps()), []);
}
