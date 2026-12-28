import {
  Button,
  Content,
  Flex,
  FormGroup,
  FormHelperText,
  FormSection,
  HelperText,
  HelperTextItem,
  MenuToggle,
  type MenuToggleElement,
  Select,
  SelectList,
  SelectOption,
} from "@patternfly/react-core";
import { css as pfCss } from "@patternfly/react-styles";
import formStyles from "@patternfly/react-styles/css/components/Form/form.mjs";
import type React from "react";
import { useCallback, useState } from "react";
import {
  DEFAULT_OSAC_NETWORKING,
  getOsacNetworking,
  nicoNetworking,
  usesNicoDefaults,
} from "../../osacNetworkingValidation.ts";
import { stepStyles } from "../stepStyles.ts";
import {
  BARE_METAL_PROVISIONING_INTRO,
  BARE_METAL_PROVISIONING_PROVIDERS,
  type BareMetalProvisioningProvider,
  BCM_PAYLOAD_FIELDS,
  getBareMetalProvisioningProvider,
  isBareMetalProvisioningProvider,
  METAL3_PAYLOAD_FIELDS,
  NETBOX_PAYLOAD_FIELDS,
  NICO_PAYLOAD_FIELDS,
} from "./bareMetalProvisioning.ts";
import { OsacBcmProviderFields } from "./OsacBcmProviderFields.tsx";
import { OsacMetal3ProviderFields } from "./OsacMetal3ProviderFields.tsx";
import { OsacNetboxProviderFields } from "./OsacNetboxProviderFields.tsx";
import { OsacNicoProviderFields } from "./OsacNicoProviderFields.tsx";
import { useOsacGlobal } from "./useOsacGlobal.ts";

function ProviderFields({
  provider,
}: {
  provider: BareMetalProvisioningProvider;
}) {
  switch (provider) {
    case "bcm":
      return <OsacBcmProviderFields />;
    case "metal3":
      return <OsacMetal3ProviderFields />;
    case "netbox":
      return <OsacNetboxProviderFields />;
    case "nico":
      return <OsacNicoProviderFields />;
    case "none":
      return null;
    default: {
      const _exhaustive: never = provider;
      return _exhaustive;
    }
  }
}

export const OsacBareMetalProvisioningSection: React.FC = () => {
  const { globalData, setField } = useOsacGlobal();
  const [providerOpen, setProviderOpen] = useState(false);

  const bcmEnabled = (globalData.osacBcmEnabled as boolean) ?? false;
  const metal3Enabled = (globalData.osacMetal3Enabled as boolean) ?? false;
  const netboxEnabled = (globalData.osacNetboxEnabled as boolean) ?? false;

  const provider = getBareMetalProvisioningProvider(
    bcmEnabled,
    metal3Enabled,
    netboxEnabled,
    globalData.osacNicoEnabled === true,
  );
  const selectedOption =
    BARE_METAL_PROVISIONING_PROVIDERS.find(
      (option) => option.value === provider,
    ) ?? BARE_METAL_PROVISIONING_PROVIDERS[0];

  const setProvider = useCallback(
    (next: BareMetalProvisioningProvider) => {
      const clearFields = (fields: readonly string[]) => {
        for (const field of fields) {
          setField(field, undefined);
        }
      };

      setField("osacBcmEnabled", next === "bcm" ? true : undefined);
      setField("osacMetal3Enabled", next === "metal3" ? true : undefined);
      setField("osacNetboxEnabled", next === "netbox" ? true : undefined);

      setField("osacNicoEnabled", next === "nico" ? true : undefined);
      if (next !== "nico") {
        clearFields(NICO_PAYLOAD_FIELDS);
        if (usesNicoDefaults(globalData))
          setField("osacNetworking", DEFAULT_OSAC_NETWORKING);
      } else if (!getOsacNetworking(globalData).netris) {
        setField("osacNetworking", nicoNetworking(globalData));
      }
      if (next !== "bcm") clearFields(BCM_PAYLOAD_FIELDS);
      if (next !== "metal3") clearFields(METAL3_PAYLOAD_FIELDS);
      if (next !== "netbox") clearFields(NETBOX_PAYLOAD_FIELDS);
    },
    [globalData, setField],
  );

  return (
    <FormSection aria-labelledby="osac-bare-metal-provisioning-title">
      <Flex direction={{ default: "column" }} gap={{ default: "gapXs" }}>
        <h4
          id="osac-bare-metal-provisioning-title"
          className={pfCss(formStyles.formSectionTitle)}
        >
          Bare-metal provisioning
        </h4>
        <Content component="p" className={stepStyles.formSectionIntro}>
          {BARE_METAL_PROVISIONING_INTRO}
        </Content>
      </Flex>
      <FormGroup
        label="Bare-metal provisioning provider"
        fieldId="osac-bare-metal-provider"
      >
        <Select
          id="osac-bare-metal-provider-select"
          isOpen={providerOpen}
          selected={provider}
          onSelect={(_e, value) => {
            if (
              typeof value === "string" &&
              isBareMetalProvisioningProvider(value)
            ) {
              setProvider(value);
            }
            setProviderOpen(false);
          }}
          onOpenChange={setProviderOpen}
          toggle={(toggleRef: React.Ref<MenuToggleElement>) => (
            <MenuToggle
              ref={toggleRef}
              id="osac-bare-metal-provider"
              aria-label="Bare-metal provisioning provider"
              onClick={() => setProviderOpen((open) => !open)}
              isExpanded={providerOpen}
              isFullWidth
            >
              {selectedOption.label}
            </MenuToggle>
          )}
        >
          <SelectList>
            {BARE_METAL_PROVISIONING_PROVIDERS.map((option) => (
              <SelectOption
                key={option.value}
                value={option.value}
                description={option.description}
                isSelected={provider === option.value}
              >
                {option.label}
              </SelectOption>
            ))}
          </SelectList>
        </Select>
        {selectedOption.docUrl ? (
          <FormHelperText>
            <HelperText>
              <HelperTextItem>
                <Button
                  variant="link"
                  isInline
                  component="a"
                  href={selectedOption.docUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Learn more
                </Button>
              </HelperTextItem>
            </HelperText>
          </FormHelperText>
        ) : null}
      </FormGroup>

      <ProviderFields provider={provider} />
    </FormSection>
  );
};
