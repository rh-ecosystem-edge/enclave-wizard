import {
  ExpandableSection,
  Flex,
  FormGroup,
  FormHelperText,
  HelperText,
  HelperTextItem,
  Radio,
  Switch,
  TextInput,
} from "@patternfly/react-core";
import type React from "react";
import { useCallback, useState } from "react";
import { CertificateField } from "../../components/CertificateField.tsx";
import {
  NETBOX_TOKEN_PASTE_HELPER,
  NETBOX_TOKEN_SECRET_HELPER,
  type NetboxTokenPath,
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
  const [tokenPath, setTokenPath] = useState<NetboxTokenPath>(() =>
    netboxTokenValue.trim() ? "paste" : "secret",
  );

  const setTokenPathChoice = useCallback(
    (path: NetboxTokenPath) => {
      setTokenPath(path);
      if (path === "paste") {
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
    tokenPath === "secret" &&
    !!netboxTokenSecretKey.trim() &&
    !/^[A-Za-z0-9._-]+$/.test(netboxTokenSecretKey.trim());
  const netboxTokenValueError =
    showValidation && tokenPath === "paste" && !netboxTokenValue.trim();
  const netboxBothTokenPaths =
    !!netboxTokenValue.trim() &&
    (!!netboxTokenSecret.trim() || !!netboxTokenSecretKey.trim());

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
              External NetBox base URL. Wizard expects https:// unless allow
              insecure HTTP is enabled (chart / installer own final scheme
              policy)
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
        fieldId="osac-netbox-token-path"
        isRequired
      >
        <Flex
          direction={{ default: "column" }}
          spaceItems={{ default: "spaceItemsSm" }}
        >
          <Radio
            id="osac-netbox-token-secret-path"
            name="osac-netbox-token-path"
            label="Existing Secret (Recommended)"
            description="Reference a Secret you created in the OSAC release namespace"
            isChecked={tokenPath === "secret"}
            onChange={() => setTokenPathChoice("secret")}
          />
          <Radio
            id="osac-netbox-token-paste-path"
            name="osac-netbox-token-path"
            label="Paste token"
            description="Store a plaintext token on the Landing Zone"
            isChecked={tokenPath === "paste"}
            onChange={() => setTokenPathChoice("paste")}
          />
        </Flex>
      </FormGroup>

      {tokenPath === "secret" && (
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
            <FormHelperText>
              <HelperText>
                <HelperTextItem>{NETBOX_TOKEN_SECRET_HELPER}</HelperTextItem>
              </HelperText>
            </FormHelperText>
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
      )}

      {tokenPath === "paste" && (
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
            placeholder="Paste token"
            validated={netboxTokenValueError ? "error" : "default"}
          />
          <FormHelperText>
            <HelperText>
              <HelperTextItem
                variant={netboxTokenValueError ? "error" : "default"}
              >
                {netboxTokenValueError
                  ? "API token is required when pasting a token"
                  : NETBOX_TOKEN_PASTE_HELPER}
              </HelperTextItem>
            </HelperText>
          </FormHelperText>
        </FormGroup>
      )}

      {netboxBothTokenPaths && (
        <FormHelperText>
          <HelperText>
            <HelperTextItem variant="error">
              Choose either a plaintext API token or an existing Secret
              name/key, not both
            </HelperTextItem>
          </HelperText>
        </FormHelperText>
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
