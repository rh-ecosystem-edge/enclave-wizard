import {
  FormGroup,
  FormHelperText,
  HelperText,
  HelperTextItem,
  Switch,
  TextInput,
} from "@patternfly/react-core";
import type React from "react";
import { CertificateField } from "../../components/CertificateField.tsx";
import { useOsacGlobal } from "./useOsacGlobal.ts";

export const OsacBcmProviderFields: React.FC = () => {
  const { globalData, setField, showValidation } = useOsacGlobal();

  const bcmUrl = (globalData.osacBcmUrl as string) ?? "";
  const bcmCert = (globalData.osacBcmCert as string) ?? "";
  const bcmKey = (globalData.osacBcmKey as string) ?? "";
  const bcmCaCert = (globalData.osacBcmCaCert as string) ?? "";
  const bcmInsecure =
    (globalData.osacBcmInsecureSkipVerify as boolean) ?? false;
  const bcmHostClass = (globalData.osacBcmHostClass as string) ?? "";
  const bcmBmhNamespace = (globalData.osacBcmBmhNamespace as string) ?? "";

  const bcmUrlError =
    showValidation && (!bcmUrl.trim() || !bcmUrl.startsWith("https://"));
  const bcmCertError = showValidation && !bcmCert.trim();
  const bcmKeyError = showValidation && !bcmKey.trim();
  const bcmNsError = showValidation && !bcmBmhNamespace.trim();

  return (
    <>
      <FormGroup label="BCM API URL" isRequired fieldId="osac-bcm-url">
        <TextInput
          id="osac-bcm-url"
          value={bcmUrl}
          onChange={(_e, val) => setField("osacBcmUrl", val)}
          placeholder="https://bcm-head:8081"
          validated={bcmUrlError ? "error" : "default"}
        />
        <FormHelperText>
          <HelperText>
            <HelperTextItem>
              Head node JSON API endpoint (HTTPS, mTLS)
            </HelperTextItem>
          </HelperText>
        </FormHelperText>
      </FormGroup>

      <CertificateField
        label="BCM client certificate"
        description="PEM client certificate for mTLS"
        value={bcmCert}
        onChange={(v) => setField("osacBcmCert", v)}
      />
      {bcmCertError && (
        <FormHelperText>
          <HelperText>
            <HelperTextItem variant="error">
              Client certificate is required
            </HelperTextItem>
          </HelperText>
        </FormHelperText>
      )}

      <CertificateField
        label="BCM client private key"
        value={bcmKey}
        onChange={(v) => setField("osacBcmKey", v)}
      />
      {bcmKeyError && (
        <FormHelperText>
          <HelperText>
            <HelperTextItem variant="error">
              Client private key is required
            </HelperTextItem>
          </HelperText>
        </FormHelperText>
      )}

      <CertificateField
        label="BCM CA certificate (optional)"
        description="Trust anchor for the BCM server certificate"
        value={bcmCaCert}
        onChange={(v) => setField("osacBcmCaCert", v)}
      />

      <FormGroup
        label="BareMetalHost namespace"
        isRequired
        fieldId="osac-bcm-bmh-namespace"
      >
        <TextInput
          id="osac-bcm-bmh-namespace"
          value={bcmBmhNamespace}
          onChange={(_e, val) => setField("osacBcmBmhNamespace", val)}
          placeholder="openshift-machine-api"
          validated={bcmNsError ? "error" : "default"}
        />
      </FormGroup>

      <FormGroup label="Host class" fieldId="osac-bcm-host-class">
        <TextInput
          id="osac-bcm-host-class"
          value={bcmHostClass}
          onChange={(_e, val) => setField("osacBcmHostClass", val)}
          placeholder="bcm"
        />
      </FormGroup>

      <FormGroup fieldId="osac-bcm-insecure">
        <Switch
          id="osac-bcm-insecure"
          label="Skip TLS verification (test environments only)"
          isChecked={bcmInsecure}
          onChange={(_e, checked) =>
            setField("osacBcmInsecureSkipVerify", checked)
          }
        />
      </FormGroup>
    </>
  );
};
