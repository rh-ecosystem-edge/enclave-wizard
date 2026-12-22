export interface ExperiencePlugin {
  name: string;
  order?: number;
}

export interface Experience {
  id: string;
  name: string;
  description: string;
  plugins: ExperiencePlugin[];
}

/** Hardcoded fallback used when GET /api/v1/experiences is unavailable */
export const FALLBACK_EXPERIENCES: Experience[] = [
  {
    id: "caas",
    name: "Containers as a Service",
    description:
      "Self-service OpenShift cluster provisioning with Hosted Control Planes on bare metal infrastructure",
    plugins: [
      { name: "trust-manager", order: 100 },
      { name: "rhbk", order: 101 },
      { name: "aap", order: 103 },
      { name: "amq-streams", order: 104 },
      { name: "osac", order: 200 },
    ],
  },
  {
    id: "vmaas",
    name: "VMs as a Service",
    description:
      "Self-service virtual machine provisioning on OpenShift Virtualization",
    plugins: [
      { name: "trust-manager", order: 100 },
      { name: "rhbk", order: 101 },
      { name: "aap", order: 103 },
      { name: "cnv", order: 104 },
      { name: "amq-streams", order: 105 },
      { name: "osac", order: 200 },
    ],
  },
  {
    id: "bmaas",
    name: "Bare Metal as a Service",
    description:
      "Self-service bare metal server provisioning and lifecycle management",
    plugins: [
      { name: "trust-manager", order: 100 },
      { name: "rhbk", order: 101 },
      { name: "aap", order: 103 },
      { name: "amq-streams", order: 104 },
      { name: "osac", order: 200 },
    ],
  },
  {
    id: "gpu",
    name: "GPU Compute",
    description: "NVIDIA GPU Operator for GPU-accelerated workloads",
    plugins: [{ name: "nvidia-gpu", order: 110 }],
  },
];

/** @deprecated Use FALLBACK_EXPERIENCES instead */
export const EXPERIENCES = FALLBACK_EXPERIENCES;

function sortExperiencePlugins(
  plugins: ExperiencePlugin[],
): ExperiencePlugin[] {
  return [...plugins].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
}

export function getExperiencePlugins(
  experienceId: string,
  experiences: Experience[] = FALLBACK_EXPERIENCES,
): string[] {
  const exp = experiences.find((e) => e.id === experienceId);
  if (!exp) return [];
  return sortExperiencePlugins(exp.plugins).map((p) => p.name);
}

/**
 * Merges plugins across multiple selected experiences while preserving both
 * per-experience plugin precedence (including orderless live YAML lists) and
 * numeric `order` hints when present.
 */
export function mergeExperiencePlugins(
  experienceIds: string[],
  experiences: Experience[] = FALLBACK_EXPERIENCES,
): string[] {
  const firstSeen = new Map<string, number>();
  const minOrder = new Map<string, number>();
  const edges = new Map<string, Set<string>>();
  const inDegree = new Map<string, number>();

  const ensureNode = (name: string, order?: number) => {
    if (!firstSeen.has(name)) {
      firstSeen.set(name, firstSeen.size);
      edges.set(name, new Set());
      inDegree.set(name, 0);
    }
    if (typeof order === "number") {
      const prev = minOrder.get(name);
      if (prev === undefined || order < prev) {
        minOrder.set(name, order);
      }
    }
  };

  for (const id of experienceIds) {
    const exp = experiences.find((e) => e.id === id);
    if (!exp) continue;
    const sorted = sortExperiencePlugins(exp.plugins);
    let prevName: string | undefined;
    for (const plugin of sorted) {
      ensureNode(plugin.name, plugin.order);
      if (prevName !== undefined && prevName !== plugin.name) {
        const neighbors = edges.get(prevName);
        if (neighbors && !neighbors.has(plugin.name)) {
          neighbors.add(plugin.name);
          inDegree.set(plugin.name, (inDegree.get(plugin.name) ?? 0) + 1);
        }
      }
      prevName = plugin.name;
    }
  }

  const compareNodes = (a: string, b: string): number => {
    const orderA = minOrder.get(a) ?? Number.POSITIVE_INFINITY;
    const orderB = minOrder.get(b) ?? Number.POSITIVE_INFINITY;
    if (orderA !== orderB) return orderA - orderB;
    return (firstSeen.get(a) ?? 0) - (firstSeen.get(b) ?? 0);
  };

  const ready: string[] = [];
  for (const [name, deg] of inDegree) {
    if (deg === 0) ready.push(name);
  }

  const result: string[] = [];
  const emitted = new Set<string>();
  while (ready.length > 0) {
    ready.sort(compareNodes);
    const current = ready.shift();
    if (!current) break;
    result.push(current);
    emitted.add(current);
    for (const next of edges.get(current) ?? []) {
      const nextDeg = (inDegree.get(next) ?? 0) - 1;
      inDegree.set(next, nextDeg);
      if (nextDeg === 0) {
        ready.push(next);
      }
    }
  }

  // Safeguard if two experiences specify conflicting plugin orders (cycle).
  if (result.length < firstSeen.size) {
    const remaining = [...firstSeen.keys()]
      .filter((name) => !emitted.has(name))
      .sort(compareNodes);
    result.push(...remaining);
  }

  return result;
}
