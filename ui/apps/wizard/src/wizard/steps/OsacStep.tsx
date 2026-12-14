import { Content, Flex, FlexItem, Form, Title } from "@patternfly/react-core";
import type React from "react";
import { useWizard } from "../WizardContext.tsx";
import { OsacAapLicenseSection } from "./osac/OsacAapLicenseSection.tsx";
import { OsacAdvancedSettingsSection } from "./osac/OsacAdvancedSettingsSection.tsx";
import { OsacBareMetalProvisioningSection } from "./osac/OsacBareMetalProvisioningSection.tsx";
import { OsacNetworkingSection } from "./osac/OsacNetworkingSection.tsx";
import { stepStyles } from "./stepStyles.ts";

export const OsacStep: React.FC = () => {
  const { state } = useWizard();
  const showBareMetal = state.selectedFlavors.has("bmaas");

  return (
    <Flex direction={{ default: "column" }} gap={{ default: "gapLg" }}>
      <FlexItem>
        <Title headingLevel="h3" size="lg">
          OSAC Platform
        </Title>
        <Content component="p" className={stepStyles.subtitle}>
          Configure the Open Sovereign AI Cloud platform.
        </Content>
      </FlexItem>

      <FlexItem>
        <Form isWidthLimited>
          <OsacAapLicenseSection />
          <OsacNetworkingSection />
          {showBareMetal && <OsacBareMetalProvisioningSection />}
          <OsacAdvancedSettingsSection />
        </Form>
      </FlexItem>
    </Flex>
  );
};
