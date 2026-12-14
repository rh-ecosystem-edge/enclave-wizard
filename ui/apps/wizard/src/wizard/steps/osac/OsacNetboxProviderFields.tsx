import {
  ExpandableSection,
  FormGroup,
  FormHelperText,
  HelperText,
  HelperTextItem,
  MenuToggle,
  type MenuToggleElement,
  Select,
  SelectList,
  SelectOption,
  Switch,
  TextInput,
} from "@patternfly/react-core";
import type React from "react";
import { useCallback, useState } from "react";
import { CertificateField } from "../../components/CertificateField.tsx";
import {
  isNetboxTokenSource,
  NETBOX_TOKEN_SOURCE_OPTIONS,
  type NetboxTokenSource,
} from "./bareMetalProvisioning.ts";
import { useOsacGlobal } from "./useOsacGlobal.ts";

export const OsacNetboxProviderFields: React.FC = () => {
  const { globalData, setField, showValidation } = useOsacGlobal();

  const netboxUrl = (globalData.osacNetboxUrl as string) ?? "";
  const netboxBmhNamespace =
    (globalData.osacNetboxBmhNamespace as string) ?? "";
  const netboxTokenValue = (globalData.osacNetboxTokenValue as string) ?? "";
  const netboxTokenSecret = (globalData.osacNetboxTokenSecret as string) ?? "";
  const netboxTokenSecretKey =
    (globalData.osacNetboxTokenSecretKey as string) ?? "";
  const netboxCaCert = (globalData.osacNetboxCaCert as string) ?? "";
  const netboxCaSecret = (globalData.osacNetboxCaSecret as string) ?? "";
  const netboxAllowInsecureHTTP =
    (globalData.osacNetboxAllowInsecureHTTP as boolean) ?? false;

  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [tokenSourceOpen, setTokenSourceOpen] = useState(false);

  const storedTokenSource =
    typeof globalData.osacNetboxTokenSource === "string"
      ? globalData.osacNetboxTokenSource
      : "";
  const tokenSource: NetboxTokenSource = isNetboxTokenSource(storedTokenSource)
    ? storedTokenSource
    : netboxTokenValue.trim()
      ? "plaintext"
      : "secret";

  const selectedTokenSourceOption =
    NETBOX_TOKEN_SOURCE_OPTIONS.find(
      (option) => option.value === tokenSource,
    ) ?? NETBOX_TOKEN_SOURCE_OPTIONS[0];

  const setTokenSourceChoice = useCallback(
    (source: NetboxTokenSource) => {
      setField("osacNetboxTokenSource", source);
      if (source === "plaintext") {
        setField("osacNetboxTokenSecret", undefined);
        setField("osacNetboxTokenSecretKey", undefined);
      } else {
        setField("osacNetboxTokenValue", undefined);
      }
    },
    [setField],
  );

  const netboxUrlError =
    showValidation &&
    (!netboxUrl.trim() ||
      (netboxAllowInsecureHTTP
        ? !/^https?:\/\//i.test(netboxUrl.trim())
        : !/^https:\/\//i.test(netboxUrl.trim())));
  const netboxNsError = showValidation && !netboxBmhNamespace.trim();
  const netboxTokenKeyError =
    showValidation &&
    tokenSource === "secret" &&
    !!netboxTokenSecretKey.trim() &&
    !/^[A-Za-z0-9._-]+$/.test(netboxTokenSecretKey.trim());
  const netboxTokenValueError =
    showValidation &&
    tokenSource === "plaintext" &&
    !netboxTokenValue.trim();

  return (
    <>
      <FormGroup label="NetBox API URL" isRequired fieldId="osac-netbox-url">
        <TextInput
          id="osac-netbox-url"
          value={netboxUrl}
          onChange={(_e, val) => setField("osacNetboxUrl", val)}
          placeholder="https://netbox.example.com"
          validated={netboxUrlError ? "error" : "default"}
        />
        <FormHelperText>
          <HelperText>
            <HelperTextItem>
              External NetBox base URL. Wizard expects https:// unless allowInsecureHTTP is enabled.
            </HelperTextItem>
          </HelperText>
        </FormHelperText>
      </FormGroup>

      <FormGroup
        label="BareMetalHost namespace"
        isRequired
        fieldId="osac-netbox-bmh-namespace"
      >
        <TextInput
          id="osac-netbox-bmh-namespace"
          value={netboxBmhNamespace}
          onChange={(_e, val) => setField("osacNetboxBmhNamespace", val)}
          placeholder="openshift-machine-api"
          validated={netboxNsError ? "error" : "default"}
        />
      </FormGroup>

      <FormGroup
        label="API token source"
        fieldId="osac-netbox-token-source"
      >
        <Select
          id="osac-netbox-token-source-select"
          isOpen={tokenSourceOpen}
          selected={tokenSource}
          onSelect={(_e, value) => {
            if (typeof value === "string" && isNetboxTokenSource(value)) {
              setTokenSourceChoice(value);
            }
            setTokenSourceOpen(false);
          }}
          onOpenChange={setTokenSourceOpen}
          toggle={(toggleRef: React.Ref<MenuToggleElement>) => (
            <MenuToggle
              ref={toggleRef}
              id="osac-netbox-token-source"
              aria-label="API token source"
              onClick={() => setTokenSourceOpen((open) => !open)}
              isExpanded={tokenSourceOpen}
              isFullWidth
            >
              {selectedTokenSourceOption.label}
            </MenuToggle>
          )}
        >
          <SelectList>
            {NETBOX_TOKEN_SOURCE_OPTIONS.map((option) => (
              <SelectOption
                key={option.value}
                value={option.value}
                description={option.description}
                isSelected={tokenSource === option.value}
              >
                {option.label}
              </SelectOption>
            ))}
          </SelectList>
        </Select>
      </FormGroup>

      {tokenSource === "secret" ? (
        <>
          <FormGroup
            label="Token Secret name"
            fieldId="osac-netbox-token-secret"
          >
            <TextInput
              id="osac-netbox-token-secret"
              value={netboxTokenSecret}
              onChange={(_e, val) =>
                setField(
                  "osacNetboxTokenSecret",
                  val.trim() ? val : undefined,
                )
              }
              placeholder="osac-netbox-token"
            />
          </FormGroup>

          <FormGroup
            label="Token Secret key"
            fieldId="osac-netbox-token-secret-key"
          >
            <TextInput
              id="osac-netbox-token-secret-key"
              value={netboxTokenSecretKey}
              onChange={(_e, val) =>
                setField(
                  "osacNetboxTokenSecretKey",
                  val.trim() ? val : undefined,
                )
              }
              placeholder="token"
              validated={netboxTokenKeyError ? "error" : "default"}
            />
            {netboxTokenKeyError && (
              <FormHelperText>
                <HelperText>
                  <HelperTextItem variant="error">
                    Key must match ^[A-Za-z0-9._-]+$
                  </HelperTextItem>
                </HelperText>
              </FormHelperText>
            )}
          </FormGroup>
        </>
      ) : (
        <FormGroup
          label="API token"
          isRequired
          fieldId="osac-netbox-token-value"
        >
          <TextInput
            id="osac-netbox-token-value"
            type="password"
            autoComplete="new-password"
            value={netboxTokenValue}
            onChange={(_e, val) =>
              setField("osacNetboxTokenValue", val.trim() ? val : undefined)
            }
            placeholder="Enter token"
            validated={netboxTokenValueError ? "error" : "default"}
          />
          {netboxTokenValueError && (
            <FormHelperText>
              <HelperText>
                <HelperTextItem variant="error">
                  API token is required when using a plaintext token
                </HelperTextItem>
              </HelperText>
            </FormHelperText>
          )}
        </FormGroup>
      )}

      <ExpandableSection
        toggleText={
          advancedOpen
            ? "Hide NetBox advanced options"
            : "NetBox advanced options"
        }
        isExpanded={advancedOpen}
        onToggle={(_e, expanded) => setAdvancedOpen(expanded)}
      >
        <CertificateField
          label="NetBox CA certificate (optional)"
          description="Optional PEM CA for the NetBox endpoint (wins over CA Secret when both are set)"
          value={netboxCaCert}
          onChange={(v) =>
            setField("osacNetboxCaCert", v.trim() ? v : undefined)
          }
        />

        <FormGroup label="CA Secret name" fieldId="osac-netbox-ca-secret">
          <TextInput
            id="osac-netbox-ca-secret"
            value={netboxCaSecret}
            onChange={(_e, val) =>
              setField("osacNetboxCaSecret", val.trim() ? val : undefined)
            }
            placeholder="osac-netbox-ca"
          />
        </FormGroup>

        <FormGroup fieldId="osac-netbox-allow-http">
          <Switch
            id="osac-netbox-allow-http"
            label="Allow insecure HTTP"
            isChecked={netboxAllowInsecureHTTP}
            onChange={(_e, checked) =>
              setField(
                "osacNetboxAllowInsecureHTTP",
                checked ? true : undefined,
              )
            }
          />
          <FormHelperText>
            <HelperText>
              <HelperTextItem>
                When enabled, http:// URLs are allowed (not recommended)
              </HelperTextItem>
            </HelperText>
          </FormHelperText>
        </FormGroup>
      </ExpandableSection>
    </>
  );
};
