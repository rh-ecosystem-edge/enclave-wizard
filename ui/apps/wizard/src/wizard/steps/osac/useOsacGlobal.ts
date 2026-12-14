import { useCallback } from "react";
import { useWizard } from "../../WizardContext.tsx";

/** Shared global.* field access for OSAC step sections. */
export function useOsacGlobal() {
  const { state, dispatch } = useWizard();
  const globalData = ((state.configData as Record<string, unknown>).global ??
    {}) as Record<string, unknown>;

  const setField = useCallback(
    (field: string, value: unknown) =>
      dispatch({ type: "SET_FIELD", path: `global.${field}`, value }),
    [dispatch],
  );

  return {
    state,
    globalData,
    setField,
    showValidation: state.showValidation,
  };
}
