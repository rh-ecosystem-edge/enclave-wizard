import {
  ExpandableSection,
  FormGroup,
  FormHelperText,
  FormSection,
  HelperText,
  HelperTextItem,
  NumberInput,
  Radio,
  Switch,
  TextInput,
} from "@patternfly/react-core";
import type React from "react";
import { useState } from "react";
import { useOsacGlobal } from "./useOsacGlobal.ts";

export const OsacAdvancedSettingsSection: React.FC = () => {
  const { globalData, setField, showValidation } = useOsacGlobal();
  const [advancedOpen, setAdvancedOpen] = useState(false);

  const byoDatabase = (globalData.osacBYODatabase as boolean) ?? false;
  const databaseUrl = (globalData.osacDatabaseUrl as string) ?? "";
  const rhbkInstances = (globalData.rhbk_instances as number) ?? 1;
  const rhbkDeployDatabase =
    (globalData.rhbk_deploy_database as boolean) ?? true;
  const rhbkDbSize = (globalData.rhbk_db_size as string) ?? "5Gi";

  return (
    <ExpandableSection
      toggleText={
        advancedOpen ? "Hide advanced settings" : "Advanced settings"
      }
      isExpanded={advancedOpen}
      onToggle={(_e, expanded) => setAdvancedOpen(expanded)}
    >
      <FormSection title="Fulfillment database" titleElement="h4">
        <FormGroup
          label="Database backend"
          fieldId="byo-database"
          role="radiogroup"
        >
          <Radio
            id="db-builtin"
            name="byo-database"
            label="Built-in PostgreSQL"
            description="Deploy a managed PostgreSQL instance (recommended for dev/test)"
            isChecked={!byoDatabase}
            onChange={() => setField("osacBYODatabase", false)}
          />
          <Radio
            id="db-external"
            name="byo-database"
            label="Bring your own database"
            description="Connect to an existing PostgreSQL instance"
            isChecked={byoDatabase}
            onChange={() => setField("osacBYODatabase", true)}
          />
        </FormGroup>

        {byoDatabase && (
          <FormGroup label="Database URL" isRequired fieldId="database-url">
            <TextInput
              id="database-url"
              value={databaseUrl}
              onChange={(_e, val) => setField("osacDatabaseUrl", val)}
              placeholder="postgres://user@host:5432/dbname?sslmode=require"
              validated={
                showValidation && byoDatabase && !databaseUrl.trim()
                  ? "error"
                  : "default"
              }
            />
          </FormGroup>
        )}
      </FormSection>

      <FormSection title="Identity provider (Keycloak)" titleElement="h4">
        <FormGroup label="Keycloak replicas" fieldId="rhbk-instances">
          <NumberInput
            id="rhbk-instances"
            value={rhbkInstances}
            min={1}
            max={5}
            onMinus={() =>
              setField("rhbk_instances", Math.max(1, rhbkInstances - 1))
            }
            onPlus={() =>
              setField("rhbk_instances", Math.min(5, rhbkInstances + 1))
            }
            onChange={(e) => {
              const v = Number.parseInt(
                (e.target as HTMLInputElement).value,
                10,
              );
              if (v >= 1 && v <= 5) setField("rhbk_instances", v);
            }}
          />
          <FormHelperText>
            <HelperText>
              <HelperTextItem>
                Use 3+ for production high availability
              </HelperTextItem>
            </HelperText>
          </FormHelperText>
        </FormGroup>

        <FormGroup label="Keycloak database" fieldId="rhbk-deploy-database">
          <Switch
            id="rhbk-deploy-database"
            label="Deploy built-in PostgreSQL for Keycloak"
            isChecked={rhbkDeployDatabase}
            onChange={(_e, checked) =>
              setField("rhbk_deploy_database", checked)
            }
          />
        </FormGroup>

        {rhbkDeployDatabase && (
          <FormGroup label="Keycloak database size" fieldId="rhbk-db-size">
            <TextInput
              id="rhbk-db-size"
              value={rhbkDbSize}
              onChange={(_e, val) => setField("rhbk_db_size", val)}
              placeholder="5Gi"
            />
            <FormHelperText>
              <HelperText>
                <HelperTextItem>
                  PVC size for the Keycloak PostgreSQL volume
                </HelperTextItem>
              </HelperText>
            </FormHelperText>
          </FormGroup>
        )}
      </FormSection>
    </ExpandableSection>
  );
};
