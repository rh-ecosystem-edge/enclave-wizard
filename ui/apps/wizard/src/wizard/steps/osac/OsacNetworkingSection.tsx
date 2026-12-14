import {
  Content,
  Flex,
  FormGroup,
  FormHelperText,
  FormSection,
  FormSelect,
  FormSelectOption,
  HelperText,
  HelperTextItem,
} from "@patternfly/react-core";
import { css as pfCss } from "@patternfly/react-styles";
import formStyles from "@patternfly/react-styles/css/components/Form/form.mjs";
import type React from "react";
import { useEffect } from "react";
import { normalizeOsacNetworkingIfNeeded } from "../../osacNetworkingValidation.ts";
import { stepStyles } from "../stepStyles.ts";
import { OsacNetrisProviderFields } from "./OsacNetrisProviderFields.tsx";
import {
  getOsacFabricManager,
  isOsacFabricManager,
  NETWORKING_INTRO,
  OSAC_FABRIC_MANAGERS,
  type OsacFabricManager,
  useOsacNetworking,
} from "./useOsacNetworking.ts";

function FabricManagerFields({
  fabricManager,
}: {
  fabricManager: OsacFabricManager;
}) {
  switch (fabricManager) {
    case "netris":
      return <OsacNetrisProviderFields />;
    case "none":
      return null;
    default: {
      const _exhaustive: never = fabricManager;
      return _exhaustive;
    }
  }
}

export const OsacNetworkingSection: React.FC = () => {
  const { globalData, netrisSelected, setNetworking, setFabricManager } =
    useOsacNetworking();

  useEffect(() => {
    const normalized = normalizeOsacNetworkingIfNeeded({
      osacNetworking: globalData.osacNetworking,
    });
    if (normalized) {
      setNetworking(normalized);
    }
  }, [globalData.osacNetworking, setNetworking]);

  const fabricManager = getOsacFabricManager(netrisSelected);
  const selectedOption = OSAC_FABRIC_MANAGERS.find(
    (option) => option.value === fabricManager,
  )!;

  return (
    <FormSection aria-labelledby="osac-networking-title">
      <Flex direction={{ default: "column" }} gap={{ default: "gapXs" }}>
        <h4
          id="osac-networking-title"
          className={pfCss(formStyles.formSectionTitle)}
        >
          Networking
        </h4>
        <Content component="p" className={stepStyles.formSectionIntro}>
          {NETWORKING_INTRO}
        </Content>
      </Flex>
      <FormGroup label="Fabric manager" fieldId="osac-fabric-manager">
        <FormSelect
          id="osac-fabric-manager"
          aria-label="Fabric manager"
          value={fabricManager}
          onChange={(_e, value) => {
            if (isOsacFabricManager(value)) {
              setFabricManager(value);
            }
          }}
        >
          {OSAC_FABRIC_MANAGERS.map((option) => (
            <FormSelectOption
              key={option.value}
              value={option.value}
              label={option.label}
            />
          ))}
        </FormSelect>
        <FormHelperText>
          <HelperText>
            <HelperTextItem>{selectedOption.description}</HelperTextItem>
          </HelperText>
        </FormHelperText>
      </FormGroup>

      <FabricManagerFields fabricManager={fabricManager} />
    </FormSection>
  );
};
