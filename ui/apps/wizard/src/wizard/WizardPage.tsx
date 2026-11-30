import { css } from "@emotion/css";
import {
  Alert,
  Button,
  Card,
  CardBody,
  Divider,
  Flex,
  FlexItem,
  ProgressStep,
  ProgressStepper,
  Spinner,
  Split,
  SplitItem,
  Title,
} from "@patternfly/react-core";
import { ListIcon } from "@patternfly/react-icons";
import type React from "react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useEnclaveApi } from "../api/useEnclaveApi.ts";
import { AboutDialog } from "../common/components/AboutDialog.tsx";
import { RedHatLogo } from "../common/components/RedHatLogo.tsx";
import {
  type StepValidationError,
  validateFields,
  validateHostEntries,
} from "../schema/schemaUtils.ts";
import { useOpenApiSchema } from "../schema/useOpenApiSchema.ts";
import { CatalogProvider } from "./contexts/CatalogContext.tsx";
import type { ConfigData } from "./contexts/ConfigContext.tsx";
import { isValidDnsZone } from "./dnsZone.ts";
import { isValidFlavorSelection } from "./flavorConstraints.ts";
import { useWizardInit } from "./hooks/useWizardInit.ts";
import { validateOsacInventoryBackends } from "./osacBcmValidation.ts";
import {
  normalizeOsacNetworkingIfNeeded,
  validateOsacNetworking,
} from "./osacNetworkingValidation.ts";
import { STEP_REQUIRED_FIELDS } from "./stepFields.ts";
import { AAPStep } from "./steps/AAPStep.tsx";
import { CaasStep } from "./steps/CaasStep.tsx";
import { DeployStep } from "./steps/DeployStep.tsx";
import { GpuAiStep } from "./steps/GpuAiStep.tsx";
import { HubClusterStep } from "./steps/HubClusterStep.tsx";
import { LandingZoneStep } from "./steps/LandingZoneStep.tsx";
import { OsacStep } from "./steps/OsacStep.tsx";
import { ReviewStep } from "./steps/ReviewStep.tsx";
import { SelectFlavorStep } from "./steps/SelectFlavorStep.tsx";
import { StorageStep } from "./steps/StorageStep.tsx";
import { TrustManagerStep } from "./steps/TrustManagerStep.tsx";
import { WelcomeStep } from "./steps/WelcomeStep.tsx";
import { toWireConfig } from "./toWireConfig.ts";
import { useWizard, WizardProvider } from "./WizardContext.tsx";
import { wizardStyles as styles } from "./wizardStyles.ts";

const taskNavButton = css`
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.375rem 1rem;
  border: 1px solid var(--pf-t--global--border--color--default);
  border-radius: var(--pf-t--global--border--radius--small);
  color: var(--pf-t--global--text--color--regular);
  text-decoration: none;
  font-size: 0.875rem;
  &:hover {
    background-color: var(--pf-t--global--background--color--secondary--hover);
  }
`;

const configLayout = css`
  display: flex;
  gap: 2rem;
`;

const configNav = css`
  min-width: 200px;
  padding-top: 0.5rem;
`;

const configNavItem = css`
  display: flex;
  align-items: flex-start;
  gap: 0.75rem;
  width: 100%;
  padding: 0.5rem 0;
  border: none;
  background: none;
  font: inherit;
  text-align: left;
  cursor: pointer;
  color: var(--pf-t--global--text--color--subtle);
  &:hover {
    color: var(--pf-t--global--text--color--regular);
  }
`;

const configNavItemActive = css`
  color: var(--pf-t--global--text--color--regular);
  font-weight: 600;
`;

const configNavCircle = css`
  width: 20px;
  height: 20px;
  border-radius: 50%;
  border: 2px solid var(--pf-t--global--border--color--default);
  flex-shrink: 0;
  margin-top: 2px;
`;

const configNavCircleActive = css`
  border-color: var(--pf-t--global--icon--color--brand--default);
  background-color: var(--pf-t--global--icon--color--brand--default);
`;

const configNavLine = css`
  width: 2px;
  height: 24px;
  background-color: var(--pf-t--global--border--color--default);
  margin-left: 9px;
`;

const configContent = css`
  flex: 1;
  min-width: 0;
`;

interface StepDef {
  id: string;
  label: string;
}

interface ConfigSubStep {
  id: string;
  label: string;
}

const TOP_STEPS: StepDef[] = [
  { id: "welcome", label: "Welcome" },
  { id: "flavor", label: "Select" },
  { id: "configure", label: "Configure" },
  { id: "review", label: "Review" },
  { id: "deploy", label: "Deploy" },
];

const BASE_CONFIG_SUBSTEPS: ConfigSubStep[] = [
  { id: "landing-zone", label: "Landing Zone" },
  { id: "storage", label: "Storage" },
  { id: "hub-cluster", label: "Hub Cluster" },
];

function buildConfigSubSteps(
  selectedFlavors: Set<string>,
  enabledPlugins: string[],
): ConfigSubStep[] {
  const subs = [...BASE_CONFIG_SUBSTEPS];
  const hasOsac =
    selectedFlavors.has("caas") ||
    selectedFlavors.has("vmaas") ||
    selectedFlavors.has("bmaas");
  if (hasOsac) {
    subs.push({ id: "osac", label: "OSAC Platform" });
  }
  if (enabledPlugins.includes("aap") && !hasOsac) {
    subs.push({ id: "aap", label: "AAP Config" });
  }
  if (enabledPlugins.includes("trust-manager") && !hasOsac) {
    subs.push({ id: "trust-manager", label: "Trust Manager" });
  }
  if (selectedFlavors.has("vmaas")) {
    subs.push({ id: "gpu-ai", label: "VMaaS" });
  }
  if (selectedFlavors.has("caas")) {
    subs.push({ id: "caas", label: "CaaS" });
  }
  return subs;
}

function SubStepContent({
  subStepId,
}: {
  subStepId: string;
}): React.ReactElement {
  switch (subStepId) {
    case "landing-zone":
      return <LandingZoneStep />;
    case "storage":
      return <StorageStep />;
    case "hub-cluster":
      return <HubClusterStep />;
    case "osac":
      return <OsacStep />;
    case "gpu-ai":
      return <GpuAiStep />;
    case "aap":
      return <AAPStep />;
    case "trust-manager":
      return <TrustManagerStep />;
    case "caas":
      return <CaasStep />;
    default:
      return <div>Unknown section</div>;
  }
}

function ConfigureStep({
  subSteps,
  activeSubStep,
  onSubStepChange,
}: {
  subSteps: ConfigSubStep[];
  activeSubStep: number;
  onSubStepChange: (index: number) => void;
}): React.ReactElement {
  const currentSub = subSteps[activeSubStep];

  return (
    <div>
      <Title headingLevel="h2" size="xl" style={{ marginBottom: "0.25rem" }}>
        Configure your deployment
      </Title>
      <p
        style={{
          color: "var(--pf-t--global--text--color--subtle)",
          marginBottom: "1.5rem",
        }}
      >
        Answer a few questions to set up your chosen services.
      </p>

      <div className={configLayout}>
        <nav className={configNav}>
          {subSteps.map((sub, i) => (
            <div key={sub.id}>
              <button
                type="button"
                className={`${configNavItem} ${i === activeSubStep ? configNavItemActive : ""}`}
                onClick={() => onSubStepChange(i)}
              >
                <div
                  className={`${configNavCircle} ${i === activeSubStep ? configNavCircleActive : ""}`}
                />
                <span>{sub.label}</span>
              </button>
              {i < subSteps.length - 1 && <div className={configNavLine} />}
            </div>
          ))}
        </nav>

        <div className={configContent}>
          <p
            style={{
              color: "var(--pf-t--global--text--color--subtle)",
              marginBottom: "1rem",
              fontSize: "0.875rem",
            }}
          >
            Step {activeSubStep + 1} of {subSteps.length} &middot;{" "}
            {currentSub?.label}
          </p>
          <SubStepContent subStepId={currentSub?.id ?? ""} />
        </div>
      </div>
    </div>
  );
}

function StepContent({
  stepId,
  configSubSteps,
  activeSubStep,
  onSubStepChange,
}: {
  stepId: string;
  configSubSteps: ConfigSubStep[];
  activeSubStep: number;
  onSubStepChange: (index: number) => void;
}): React.ReactElement {
  switch (stepId) {
    case "welcome":
      return <WelcomeStep />;
    case "flavor":
      return <SelectFlavorStep />;
    case "configure":
      return (
        <ConfigureStep
          subSteps={configSubSteps}
          activeSubStep={activeSubStep}
          onSubStepChange={onSubStepChange}
        />
      );
    case "review":
      return <ReviewStep />;
    case "deploy":
      return <DeployStep />;
    default:
      return <div>Unknown step</div>;
  }
}

function WizardContent(): React.ReactElement {
  useWizardInit();
  const { state, dispatch } = useWizard();
  const { schema, loading: schemaLoading } = useOpenApiSchema();
  const api = useEnclaveApi();
  const [initDone, setInitDone] = useState(false);
  const [stepErrors, setStepErrors] = useState<StepValidationError[]>([]);
  const [activeSubStep, setActiveSubStep] = useState(0);

  const globalData = (state.configData as Record<string, unknown>).global as
    | Record<string, unknown>
    | undefined;
  const enabledPlugins = Array.isArray(globalData?.enabled_plugins)
    ? (globalData.enabled_plugins as string[])
    : [];

  const configSubSteps = useMemo(
    () => buildConfigSubSteps(state.selectedFlavors, enabledPlugins),
    [state.selectedFlavors, enabledPlugins],
  );

  useEffect(() => {
    if (schema) {
      dispatch({ type: "SET_SCHEMA", schema });
    }
  }, [schema, dispatch]);

  useEffect(() => {
    if (initDone) return;
    const init = async () => {
      try {
        const [defaults, pluginsResult, existingConfig] =
          await Promise.allSettled([
            api.getDefaults(),
            api.getPlugins(),
            api.getConfig(),
          ]);

        if (pluginsResult.status === "fulfilled") {
          dispatch({
            type: "SET_PLUGINS",
            plugins: pluginsResult.value.plugins ?? [],
          });
        }

        // Load existing config first, then apply defaults for missing fields
        if (existingConfig.status === "fulfilled") {
          dispatch({
            type: "LOAD_CONFIG",
            config: toWireConfig(existingConfig.value) as ConfigData,
          });
        }

        if (defaults.status === "fulfilled") {
          const d = defaults.value;
          const loaded =
            existingConfig.status === "fulfilled"
              ? (toWireConfig(existingConfig.value) as Record<
                  string,
                  Record<string, unknown>
                >)
              : null;
          const g = loaded?.global ?? {};
          if (!g.storage_plugin)
            dispatch({
              type: "SET_FIELD",
              path: "global.storage_plugin",
              value: d.storagePlugin,
            });
          if (!g.defaultPrefix)
            dispatch({
              type: "SET_FIELD",
              path: "global.defaultPrefix",
              value: 24,
            });
          if (!g.quayBackend)
            dispatch({
              type: "SET_FIELD",
              path: "global.quayBackend",
              value: "LocalStorage",
            });
          if (
            !Array.isArray(g.enabled_plugins) ||
            g.enabled_plugins.length === 0
          ) {
            dispatch({
              type: "SET_FIELD",
              path: "global.enabled_plugins",
              value: [d.storagePlugin ?? "lvms"],
            });
          }
          const normalizedNetworking = normalizeOsacNetworkingIfNeeded({
            osacNetworking: g.osacNetworking,
          });
          if (normalizedNetworking) {
            dispatch({
              type: "SET_FIELD",
              path: "global.osacNetworking",
              value: normalizedNetworking,
            });
          }
        }

        // Always connected mode (disconnected greyed out in UI)
        dispatch({
          type: "SET_FIELD",
          path: "global.disconnected",
          value: false,
        });
      } catch (err) {
        console.warn("Failed to load initial data:", err);
      }
      setInitDone(true);
    };
    init();
  }, [api, dispatch, initDone]);

  const currentStepId = TOP_STEPS[state.currentStep]?.id;
  const isWelcome = currentStepId === "welcome";
  const isFirst = state.currentStep === 0;
  const isLast = state.currentStep === TOP_STEPS.length - 1;
  const isConfigure = currentStepId === "configure";
  const isFlavorStep = currentStepId === "flavor";
  const flavorSelectionInvalid =
    isFlavorStep && !isValidFlavorSelection(state.selectedFlavors);
  const isLastSubStep = activeSubStep === configSubSteps.length - 1;
  const isFirstSubStep = activeSubStep === 0;

  const currentSubStepId = isConfigure
    ? configSubSteps[activeSubStep]?.id
    : currentStepId;

  const goBack = () => {
    setStepErrors([]);
    dispatch({ type: "SET_SHOW_VALIDATION", show: false });

    if (isConfigure && !isFirstSubStep) {
      setActiveSubStep((s) => s - 1);
      return;
    }

    if (isConfigure && isFirstSubStep) {
      setActiveSubStep(0);
    }

    dispatch({ type: "SET_STEP", step: Math.max(0, state.currentStep - 1) });
  };

  const validateCurrentSubStep = useCallback((): StepValidationError[] => {
    if (!state.schema || !currentSubStepId) return [];

    const fieldsToValidate = STEP_REQUIRED_FIELDS[currentSubStepId];
    let errors: StepValidationError[] = [];

    if (fieldsToValidate) {
      const nonHostFields = fieldsToValidate.filter(
        (f) => f !== "global.agentHosts",
      );
      errors = validateFields(
        state.schema,
        nonHostFields,
        state.configData as Record<string, unknown>,
      );
    }

    if (currentSubStepId === "storage") {
      const globalData = ((state.configData as Record<string, unknown>)
        .global ?? {}) as Record<string, unknown>;
      const disconnected = globalData.disconnected !== false;
      const backend = globalData.storage_plugin as string;
      if (
        backend === "odf" &&
        !((globalData.odfExternalConfig as string) ?? "").trim()
      ) {
        errors.push({
          path: "global.odfExternalConfig",
          label: "ODF connection details",
          message: "ODF external Ceph connection details are required",
        });
      }
      if (backend === "vast-csi") {
        for (const [field, label] of [
          ["vastEndpoint", "Management endpoint"],
          ["vastAdminUsername", "Admin username"],
          ["vastAdminPassword", "Admin password"],
        ] as const) {
          if (!((globalData[field] as string) ?? "").trim()) {
            errors.push({
              path: `global.${field}`,
              label,
              message: `${label} is required for VAST CSI`,
            });
          }
        }
        const pool = globalData.vastVipPool as
          | {
              subnet_cidr?: number;
              ip_ranges?: { start: string; end: string }[];
            }
          | undefined;
        if (
          !pool ||
          !pool.ip_ranges?.length ||
          pool.ip_ranges.some((r) => !r.start.trim() || !r.end.trim())
        ) {
          errors.push({
            path: "global.vastVipPool",
            label: "VIP pool",
            message:
              "VIP pool with at least one complete IP range is required for VAST CSI",
          });
        }
      }
      if (disconnected) {
        for (const [field, label] of [
          ["quayUser", "Admin username"],
          ["quayPassword", "Admin password"],
        ] as const) {
          if (!((globalData[field] as string) ?? "").trim()) {
            errors.push({
              path: `global.${field}`,
              label,
              message: `Quay ${label} is required`,
            });
          }
        }
        const quayBackend = globalData.quayBackend as string;
        if (quayBackend === "RadosGWStorage") {
          const rgw = (globalData.quayBackendRGWConfiguration ?? {}) as Record<
            string,
            unknown
          >;
          for (const key of [
            "access_key",
            "secret_key",
            "bucket_name",
            "hostname",
          ]) {
            if (
              !rgw[key] ||
              (typeof rgw[key] === "string" &&
                (rgw[key] as string).trim() === "")
            ) {
              errors.push({
                path: `global.quayBackendRGWConfiguration.${key}`,
                label: key,
                message: `${key} is required for RadosGW backend`,
              });
            }
          }
        }
      }
    }

    if (currentSubStepId === "osac") {
      const globalData = ((state.configData as Record<string, unknown>)
        .global ?? {}) as Record<string, unknown>;
      if (!((globalData.osacAapLicenseFile as string) ?? "").trim()) {
        errors.push({
          path: "global.osacAapLicenseFile",
          label: "AAP subscription manifest",
          message: "AAP subscription manifest is required for OSAC",
        });
      }
      errors.push(...validateOsacInventoryBackends(globalData));
      errors.push(...validateOsacNetworking(globalData));
    }

    if (currentSubStepId === "caas") {
      const globalData = ((state.configData as Record<string, unknown>)
        .global ?? {}) as Record<string, unknown>;
      if (!((globalData.osacDnsClass as string) ?? "").trim()) {
        errors.push({
          path: "global.osacDnsClass",
          label: "DNS class",
          message: "DNS class is required for CaaS",
        });
      }
      if (!((globalData.osacDnsZone as string) ?? "").trim()) {
        errors.push({
          path: "global.osacDnsZone",
          label: "DNS zone",
          message: "DNS zone is required for CaaS",
        });
      } else if (!isValidDnsZone(globalData.osacDnsZone as string)) {
        errors.push({
          path: "global.osacDnsZone",
          label: "DNS zone",
          message: "DNS zone must be a valid DNS name (e.g. example.com)",
        });
      }
    }

    if (currentSubStepId === "aap") {
      const globalData = ((state.configData as Record<string, unknown>)
        .global ?? {}) as Record<string, unknown>;
      const aapDefaults = (globalData.aapDefaults ?? {}) as Record<
        string,
        unknown
      >;
      if (!((aapDefaults.aapLicenseFile as string) ?? "").trim()) {
        errors.push({
          path: "global.aapDefaults.aapLicenseFile",
          label: "Subscription file path",
          message: "AAP subscription file path is required",
        });
      }
    }

    if (currentSubStepId === "hub-cluster") {
      const globalData = ((state.configData as Record<string, unknown>)
        .global ?? {}) as Record<string, unknown>;
      const agentHosts = Array.isArray(globalData.agent_hosts)
        ? (globalData.agent_hosts as Record<string, unknown>[])
        : [];
      if (agentHosts.length !== 3) {
        errors.push({
          path: "global.agentHosts",
          label: "Control Plane Nodes",
          message: `Exactly 3 control plane nodes are required (currently ${agentHosts.length})`,
        });
      } else {
        errors.push(...validateHostEntries(state.schema, agentHosts, "Node"));
      }
    }

    return errors;
  }, [currentSubStepId, state.schema, state.configData]);

  const goNext = useCallback(() => {
    if (isFlavorStep && !isValidFlavorSelection(state.selectedFlavors)) {
      return;
    }

    if (isConfigure) {
      const errors = validateCurrentSubStep();
      if (errors.length > 0) {
        setStepErrors(errors);
        dispatch({ type: "SET_SHOW_VALIDATION", show: true });
        return;
      }
      setStepErrors([]);
      dispatch({ type: "SET_SHOW_VALIDATION", show: false });

      if (!isLastSubStep) {
        setActiveSubStep((s) => s + 1);
        return;
      }
    }

    setStepErrors([]);
    dispatch({ type: "SET_SHOW_VALIDATION", show: false });
    dispatch({
      type: "SET_STEP",
      step: Math.min(TOP_STEPS.length - 1, state.currentStep + 1),
    });

    if (
      state.currentStep + 1 ===
      TOP_STEPS.findIndex((s) => s.id === "configure")
    ) {
      setActiveSubStep(0);
    }
  }, [
    isFlavorStep,
    isConfigure,
    isLastSubStep,
    state.currentStep,
    state.selectedFlavors,
    dispatch,
    validateCurrentSubStep,
  ]);

  if (schemaLoading) {
    return <Spinner aria-label="Loading wizard..." />;
  }

  return (
    <div className={styles.root}>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <Split hasGutter>
            <SplitItem isFilled>
              <RedHatLogo width={240} />
            </SplitItem>
            <SplitItem>
              <Link to="/tasks" className={taskNavButton}>
                <ListIcon /> Tasks
              </Link>
            </SplitItem>
            <SplitItem>
              <AboutDialog />
            </SplitItem>
          </Split>
        </div>
        <Divider />
        {!isWelcome && (
          <div className={styles.headerInner}>
            <ProgressStepper aria-label="Wizard progress">
              {TOP_STEPS.map((step, i) => (
                <ProgressStep
                  key={step.id}
                  id={step.id}
                  titleId={`step-title-${step.id}`}
                  variant={
                    i < state.currentStep
                      ? "success"
                      : i === state.currentStep
                        ? "info"
                        : "pending"
                  }
                  isCurrent={i === state.currentStep}
                  aria-label={step.label}
                >
                  {step.label}
                </ProgressStep>
              ))}
            </ProgressStepper>
          </div>
        )}
      </header>

      <div className={styles.content}>
        <div className={styles.contentInner}>
          {stepErrors.length > 0 && (
            <Alert
              variant="danger"
              title="Please fill in all required fields"
              isInline
              className={styles.errorAlert}
            >
              <ul>
                {stepErrors.map((err) => (
                  <li key={err.path}>{err.message}</li>
                ))}
              </ul>
            </Alert>
          )}
          <Card>
            <CardBody className={styles.cardBody}>
              <StepContent
                stepId={currentStepId ?? "welcome"}
                configSubSteps={configSubSteps}
                activeSubStep={activeSubStep}
                onSubStepChange={setActiveSubStep}
              />
            </CardBody>
          </Card>
        </div>
      </div>

      {!isWelcome && (
        <div className={styles.footer}>
          <div className={styles.footerInner}>
            <Flex justifyContent={{ default: "justifyContentSpaceBetween" }}>
              <FlexItem>
                <Button
                  variant="secondary"
                  onClick={goBack}
                  isDisabled={isFirst}
                >
                  Back
                </Button>
              </FlexItem>
              <FlexItem>
                <Button
                  variant="primary"
                  onClick={goNext}
                  isDisabled={isLast || flavorSelectionInvalid}
                >
                  {isConfigure && !isLastSubStep ? "Continue" : "Next"}
                </Button>
              </FlexItem>
            </Flex>
          </div>
        </div>
      )}
    </div>
  );
}

export const WizardPage: React.FC = () => {
  return (
    <CatalogProvider>
      <WizardProvider>
        <WizardContent />
      </WizardProvider>
    </CatalogProvider>
  );
};
