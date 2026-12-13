export interface DeviceInfo {
  webgl: boolean;
  reducedMotion: boolean;
  /** navigator.deviceMemory in GB, where the browser reports it. */
  deviceMemory?: number;
  /** navigator.hardwareConcurrency. */
  cores?: number;
}

export type Support =
  | { level: "ok" }
  | { level: "limited"; reasons: string[] }
  | { level: "none"; reasons: string[] };

/** Decides whether to open the gallery, warn first, or offer only the regular site. */
export function assessSupport(device: DeviceInfo): Support {
  if (!device.webgl) return { level: "none", reasons: ["This browser can't show 3D graphics (WebGL is off or missing)."] };
  const reasons: string[] = [];
  if (device.reducedMotion) reasons.push("Your device asks for reduced motion, and the gallery moves the camera.");
  const lowMemory = device.deviceMemory !== undefined && device.deviceMemory <= 2;
  const fewCores = device.cores !== undefined && device.cores <= 2;
  if (lowMemory || fewCores) reasons.push("This device may find 3D graphics slow.");
  return reasons.length ? { level: "limited", reasons } : { level: "ok" };
}

/** Reads the device's capabilities. Browser only. */
export function readDevice(): DeviceInfo {
  let webgl = false;
  try {
    const canvas = document.createElement("canvas");
    webgl = Boolean(canvas.getContext("webgl2") ?? canvas.getContext("webgl"));
  } catch {
    webgl = false;
  }
  const nav = navigator as Navigator & { deviceMemory?: number };
  return {
    webgl,
    reducedMotion: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    deviceMemory: nav.deviceMemory,
    cores: nav.hardwareConcurrency || undefined,
  };
}
