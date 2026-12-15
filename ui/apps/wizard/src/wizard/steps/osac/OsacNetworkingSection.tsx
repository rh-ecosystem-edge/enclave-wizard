import {
  Content,
  Flex,
  FormGroup,
  FormSection,
  MenuToggle,
  type MenuToggleElement,
  Select,
  SelectList,
  SelectOption,
} from "@patternfly/react-core";
import { css as pfCss } from "@patternfly/react-styles";
import formStyles from "@patternfly/react-styles/css/components/Form/form.mjs";
import type React from "react";
import { useEffect, useState } from "react";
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
  const [fabricManagerOpen, setFabricManagerOpen] = useState(false);

  useEffect(() => {
    const normalized = normalizeOsacNetworkingIfNeeded({
      osacNetworking: globalData.osacNetworking,
    });
    if (normalized) {
      setNetworking(normalized);
    }
  }, [globalData.osacNetworking, setNetworking]);

  const fabricManager = getOsacFabricManager(netrisSelected);
  const selectedOption =
    OSAC_FABRIC_MANAGERS.find((option) => option.value === fabricManager) ??
    OSAC_FABRIC_MANAGERS[0];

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
        <Select
          id="osac-fabric-manager-select"
          isOpen={fabricManagerOpen}
          selected={fabricManager}
          onSelect={(_e, value) => {
            if (typeof value === "string" && isOsacFabricManager(value)) {
              setFabricManager(value);
            }
            setFabricManagerOpen(false);
          }}
          onOpenChange={setFabricManagerOpen}
          toggle={(toggleRef: React.Ref<MenuToggleElement>) => (
            <MenuToggle
              ref={toggleRef}
              id="osac-fabric-manager"
              aria-label="Fabric manager"
              onClick={() => setFabricManagerOpen((open) => !open)}
              isExpanded={fabricManagerOpen}
              isFullWidth
            >
              {selectedOption.label}
            </MenuToggle>
          )}
        >
          <SelectList>
            {OSAC_FABRIC_MANAGERS.map((option) => (
              <SelectOption
                key={option.value}
                value={option.value}
                description={option.description}
                isSelected={fabricManager === option.value}
              >
                {option.label}
              </SelectOption>
            ))}
          </SelectList>
        </Select>
      </FormGroup>

      <FabricManagerFields fabricManager={fabricManager} />
    </FormSection>
  );
};
