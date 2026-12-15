import {
  FileUpload,
  FormGroup,
  FormGroupLabelHelp,
  FormHelperText,
  HelperText,
  HelperTextItem,
  Popover,
} from "@patternfly/react-core";
import type React from "react";
import { useCallback, useState } from "react";
import { useFileUpload } from "../../../api/useFileUpload.ts";
import { useOsacGlobal } from "./useOsacGlobal.ts";

export const OsacAapLicenseSection: React.FC = () => {
  const { globalData, setField, showValidation } = useOsacGlobal();
  const aapLicenseFile = (globalData.osacAapLicenseFile as string) ?? "";
  const [uploadFilename, setUploadFilename] = useState("");
  const { upload, uploading, error: uploadError } = useFileUpload();

  const handleFileUpload = useCallback(
    async (_e: unknown, file: File) => {
      setUploadFilename(file.name);
      try {
        const { path } = await upload(file, "plugins");
        setField("osacAapLicenseFile", path);
      } catch {
        // error is tracked by useFileUpload
      }
    },
    [upload, setField],
  );

  const handleFileClear = useCallback(() => {
    setUploadFilename("");
    setField("osacAapLicenseFile", "");
  }, [setField]);

  return (
    <FormGroup
      label="AAP subscription manifest"
      isRequired
      fieldId="aap-license"
      labelHelp={
        <Popover bodyContent="The OSAC platform uses Ansible Automation Platform (AAP) as its automation engine. AAP requires a Red Hat subscription manifest (manifest.zip) to operate. Download it from access.redhat.com under Subscription Allocations.">
          <FormGroupLabelHelp aria-label="More information about the AAP subscription manifest" />
        </Popover>
      }
    >
      <FileUpload
        id="aap-license-upload"
        type="dataURL"
        filename={
          uploadFilename ||
          (aapLicenseFile ? aapLicenseFile.split("/").pop() : "")
        }
        filenamePlaceholder="Upload your AAP license manifest.zip"
        onFileInputChange={(_e, file) => handleFileUpload(_e, file)}
        onClearClick={handleFileClear}
        isLoading={uploading}
        browseButtonText="Upload"
        validated={
          showValidation && !aapLicenseFile.trim()
            ? "error"
            : uploadError
              ? "error"
              : "default"
        }
      />
      {uploadError && (
        <FormHelperText>
          <HelperText>
            <HelperTextItem variant="error">{uploadError}</HelperTextItem>
          </HelperText>
        </FormHelperText>
      )}
      {aapLicenseFile && !uploadError && (
        <FormHelperText>
          <HelperText>
            <HelperTextItem variant="success">
              Saved to: {aapLicenseFile}
            </HelperTextItem>
          </HelperText>
        </FormHelperText>
      )}
      {!aapLicenseFile && !uploadError && (
        <FormHelperText>
          <HelperText>
            <HelperTextItem>
              Download manifest.zip from Red Hat Subscription Allocations
              (access.redhat.com)
            </HelperTextItem>
          </HelperText>
        </FormHelperText>
      )}
    </FormGroup>
  );
};
