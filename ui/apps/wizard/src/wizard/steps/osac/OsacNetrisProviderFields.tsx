import { FormGroup, TextInput } from "@patternfly/react-core";
import type React from "react";
import { isValidNetrisControllerUrl } from "../../osacNetworkingValidation.ts";
import { useOsacNetworking } from "./useOsacNetworking.ts";

export const OsacNetrisProviderFields: React.FC = () => {
  const {
    netrisControllerUrl,
    netrisUsername,
    netrisPassword,
    netrisSiteId,
    netrisTenantId,
    netrisTenantName,
    patchNetris,
    showValidation,
  } = useOsacNetworking();

  const netrisUrlError =
    showValidation &&
    (!netrisControllerUrl.trim() ||
      !isValidNetrisControllerUrl(netrisControllerUrl));
  const netrisUsernameError = showValidation && !netrisUsername.trim();
  const netrisPasswordError = showValidation && !netrisPassword.trim();
  const netrisSiteIdError = showValidation && !netrisSiteId.trim();
  const netrisTenantIdError = showValidation && !netrisTenantId.trim();
  const netrisTenantNameError = showValidation && !netrisTenantName.trim();

  return (
    <>
      <FormGroup
        label="Controller URL"
        isRequired
        fieldId="osac-netris-controller-url"
      >
        <TextInput
          id="osac-netris-controller-url"
          value={netrisControllerUrl}
          onChange={(_e, val) => patchNetris({ controllerUrl: val })}
          placeholder="https://ctl.netris.example.com"
          validated={netrisUrlError ? "error" : "default"}
        />
      </FormGroup>
      <FormGroup label="Username" isRequired fieldId="osac-netris-username">
        <TextInput
          id="osac-netris-username"
          value={netrisUsername}
          onChange={(_e, val) =>
            patchNetris({ credentials: { username: val } })
          }
          validated={netrisUsernameError ? "error" : "default"}
        />
      </FormGroup>
      <FormGroup label="Password" isRequired fieldId="osac-netris-password">
        <TextInput
          id="osac-netris-password"
          type="password"
          value={netrisPassword}
          onChange={(_e, val) =>
            patchNetris({ credentials: { password: val } })
          }
          validated={netrisPasswordError ? "error" : "default"}
        />
      </FormGroup>
      <FormGroup label="Site ID" isRequired fieldId="osac-netris-site-id">
        <TextInput
          id="osac-netris-site-id"
          value={netrisSiteId}
          onChange={(_e, val) => patchNetris({ siteId: val })}
          validated={netrisSiteIdError ? "error" : "default"}
        />
      </FormGroup>
      <FormGroup label="Tenant ID" isRequired fieldId="osac-netris-tenant-id">
        <TextInput
          id="osac-netris-tenant-id"
          value={netrisTenantId}
          onChange={(_e, val) => patchNetris({ tenantId: val })}
          validated={netrisTenantIdError ? "error" : "default"}
        />
      </FormGroup>
      <FormGroup
        label="Tenant name"
        isRequired
        fieldId="osac-netris-tenant-name"
      >
        <TextInput
          id="osac-netris-tenant-name"
          value={netrisTenantName}
          onChange={(_e, val) => patchNetris({ tenantName: val })}
          validated={netrisTenantNameError ? "error" : "default"}
        />
      </FormGroup>
    </>
  );
};
