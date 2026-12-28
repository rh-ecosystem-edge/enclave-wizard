import {
  Content,
  FormGroup,
  FormHelperText,
  HelperText,
  HelperTextItem,
  TextArea,
  TextInput,
} from "@patternfly/react-core";
import { useState } from "react";
import {
  NICO_FIELDS,
  validateOsacNicoFields,
} from "../../osacBcmValidation.ts";
import { useOsacGlobal } from "./useOsacGlobal.ts";

const pool = "osacNicoMachinePoolSelector";

export function OsacNicoProviderFields() {
  const { globalData, setField, showValidation } = useOsacGlobal();
  const [labels, setLabels] = useState(() =>
    globalData[pool] ? JSON.stringify(globalData[pool], null, 2) : "",
  );
  const errors = validateOsacNicoFields(globalData, showValidation);
  const error = (key: string) =>
    errors.find((e) => e.path === `global.${key}`)?.message;

  function updateLabels(value: string) {
    setLabels(value);
    let parsed: unknown;
    try {
      parsed = JSON.parse(value);
    } catch {
      parsed = undefined;
    }
    setField(pool, parsed);
  }

  return (
    <>
      <Content>
        Use an OSAC chart that supports NICo and an existing Flat VPC. Select
        None for the fabric manager. The Landing Zone stores the OAuth secret in
        the plugin file.
      </Content>
      {NICO_FIELDS.map(([key, label]) => {
        const secret = key === "osacNicoClientSecret";
        return (
          <FormGroup
            key={key}
            fieldId={key}
            label={label}
            isRequired={key !== "osacNicoSiteId"}
          >
            <TextInput
              id={key}
              type={secret ? "password" : "text"}
              autoComplete={secret ? "new-password" : "off"}
              value={(globalData[key] as string) ?? ""}
              onChange={(_, v) =>
                setField(key, secret ? v : v.trim() || undefined)
              }
              validated={error(key) ? "error" : "default"}
            />
            {error(key) && (
              <FormHelperText>
                <HelperText>
                  <HelperTextItem variant="error">{error(key)}</HelperTextItem>
                </HelperText>
              </FormHelperText>
            )}
          </FormGroup>
        );
      })}
      <FormGroup fieldId={pool} label="Machine pool labels" isRequired>
        <TextArea
          id={pool}
          rows={3}
          value={labels}
          onChange={(_, v) => updateLabels(v)}
          placeholder='{"pool": "east"}'
          validated={error(pool) ? "error" : "default"}
        />
        <FormHelperText>
          <HelperText>
            <HelperTextItem variant={error(pool) ? "error" : "default"}>
              {error(pool) ??
                'Enter all required labels as JSON, for example {"pool": "east"}.'}
            </HelperTextItem>
          </HelperText>
        </FormHelperText>
      </FormGroup>
    </>
  );
}
