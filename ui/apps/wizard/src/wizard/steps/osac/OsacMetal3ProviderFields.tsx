import {
  FormGroup,
  FormHelperText,
  HelperText,
  HelperTextItem,
  TextInput,
} from "@patternfly/react-core";
import type React from "react";
import { useOsacGlobal } from "./useOsacGlobal.ts";

export const OsacMetal3ProviderFields: React.FC = () => {
  const { globalData, setField, showValidation } = useOsacGlobal();

  const metal3Namespace = (globalData.osacMetal3Namespace as string) ?? "";
  const metal3HostClass = (globalData.osacMetal3HostClass as string) ?? "";
  const metal3NsError = showValidation && !metal3Namespace.trim();

  return (
    <>
      <FormGroup
        label="BareMetalHost namespace"
        isRequired
        fieldId="osac-metal3-namespace"
      >
        <TextInput
          id="osac-metal3-namespace"
          value={metal3Namespace}
          onChange={(_e, val) => setField("osacMetal3Namespace", val)}
          placeholder="openshift-machine-api"
          validated={metal3NsError ? "error" : "default"}
        />
        <FormHelperText>
          <HelperText>
            <HelperTextItem>
              Namespace where existing BareMetalHost CRs are managed
            </HelperTextItem>
          </HelperText>
        </FormHelperText>
      </FormGroup>

      <FormGroup label="Host class" fieldId="osac-metal3-host-class">
        <TextInput
          id="osac-metal3-host-class"
          value={metal3HostClass}
          onChange={(_e, val) => setField("osacMetal3HostClass", val)}
          placeholder="metal3"
        />
      </FormGroup>
    </>
  );
};
