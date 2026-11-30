import { getExperiencePlugins } from "./experiences.ts";

export type FlavorId = "caas" | "vmaas" | "bmaas";

export interface FlavorDefinition {
  id: FlavorId;
  title: string;
  subtitle: string;
  description: string;
  experienceId: string;
}

/** Hardcoded fallback used when experiences API is unavailable */
export const FALLBACK_FLAVORS: FlavorDefinition[] = [
  {
    id: "caas",
    title: "CaaS",
    subtitle: "Containers as a Service",
    description:
      "Self-service OpenShift cluster provisioning with Hosted Control Planes on bare metal infrastructure.",
    experienceId: "caas",
  },
  {
    id: "vmaas",
    title: "VMaaS",
    subtitle: "VMs as a Service",
    description:
      "Self-service virtual machine provisioning on OpenShift Virtualization. Migrate existing VM workloads to a cloud-native platform.",
    experienceId: "vmaas",
  },
  {
    id: "bmaas",
    title: "BMaaS",
    subtitle: "Bare Metal as a Service",
    description:
      "Self-service bare metal server provisioning and lifecycle management via Metal3 and Ironic.",
    experienceId: "bmaas",
  },
];

/** @deprecated Use FALLBACK_FLAVORS instead */
export const FLAVORS = FALLBACK_FLAVORS;

export function getFlavorPlugins(
  flavor: FlavorDefinition,
  experiences?: import("./experiences.ts").Experience[],
): string[] {
  return getExperiencePlugins(flavor.experienceId, experiences);
}
