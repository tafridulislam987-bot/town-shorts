import { useEffect, useState } from "react";
import * as THREE from "three";
import { staticFile } from "remotion";

// ---------------------------------------------------------------------------
// Optional photogrammetry hook (GLB / GLTF). Disabled gracefully when offline,
// missing or not switched on, so procedural sets always render. Enable with
// REMOTION_ENABLE_SCANS=true and place a file in public/scans/.
// Style cohesion: max 1-2 hero props, auto-normalized to target size, bottom
// pivot recentred on y = 0, dense meshes decimated, and the mesh uses the same
// shadow/fog/AO/colour-grade pass as procedural assets.
// ---------------------------------------------------------------------------

export type ScanOptions = {
  /** Target largest dimension in world units. */
  size?: number;
  /** Max triangles per mesh before simple decimation. */
  triangleBudget?: number;
  /** Optional texture map override (for texture-only scan integration). */
  albedo?: string;
};

export type ScanResult = {
  object: THREE.Object3D | null;
  status: "disabled" | "loading" | "ready" | "missing";
};

function decimate(geo: THREE.BufferGeometry, budget: number): THREE.BufferGeometry {
  const index = geo.getIndex();
  const triCount = index ? index.count / 3 : (geo.getAttribute("position")?.count ?? 0) / 3;
  if (triCount <= budget || !index) return geo;
  const step = Math.ceil(triCount / budget);
  const src = index.array;
  const out: number[] = [];
  for (let i = 0; i < triCount; i += step) {
    out.push(src[i * 3], src[i * 3 + 1], src[i * 3 + 2]);
  }
  const next = geo.clone();
  next.setIndex(out);
  return next;
}

export function normalizeScan(root: THREE.Object3D, opts: ScanOptions = {}): THREE.Object3D {
  const target = opts.size ?? 1.2;
  const budget = opts.triangleBudget ?? 60000;
  root.updateMatrixWorld(true);
  root.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    const geo = mesh.geometry as THREE.BufferGeometry;
    if (geo) mesh.geometry = decimate(geo, budget);
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const m of mats) {
      const std = m as THREE.MeshStandardMaterial;
      if (std && "envMapIntensity" in std) std.envMapIntensity = 0.26;
      if (std && "fog" in std) std.fog = true;
      m.needsUpdate = true;
    }
  });
  const box = new THREE.Box3().setFromObject(root);
  const size = box.getSize(new THREE.Vector3());
  const maxDim = Math.max(size.x, size.y, size.z, 0.0001);
  const k = target / maxDim;
  root.scale.multiplyScalar(k);
  root.updateMatrixWorld(true);
  const box2 = new THREE.Box3().setFromObject(root);
  const centre = box2.getCenter(new THREE.Vector3());
  root.position.x -= centre.x;
  root.position.z -= centre.z;
  root.position.y -= box2.min.y;
  return root;
}

export async function loadPhotoScan(url: string, opts: ScanOptions = {}): Promise<THREE.Object3D | null> {
  try {
    const res = await fetch(staticFile(url), { method: "GET" });
    if (!res.ok) return null;
    const buf = await res.arrayBuffer();
    const { GLTFLoader } = await import("three/examples/jsm/loaders/GLTFLoader.js");
    const gltf = await new Promise<{ scene: THREE.Group }>((resolve, reject) => {
      new GLTFLoader().parse(buf, "", resolve, reject);
    });
    const root = gltf.scene;
    if (opts.albedo) {
      const tex = new THREE.TextureLoader().load(staticFile(opts.albedo));
      tex.colorSpace = THREE.SRGBColorSpace;
      root.traverse((child) => {
        const mesh = child as THREE.Mesh;
        if (!mesh.isMesh) return;
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        for (const m of mats) {
          const std = m as THREE.MeshStandardMaterial;
          if (std && "map" in std) {
            std.map = tex;
            m.needsUpdate = true;
          }
        }
      });
    }
    return normalizeScan(root, opts);
  } catch {
    // Offline or missing asset: procedural fallback stays untouched.
    return null;
  }
}

export function usePhotoScan(url: string | undefined, opts: ScanOptions = {}, enabled = false): ScanResult {
  const [object, setObject] = useState<THREE.Object3D | null>(null);
  const [status, setStatus] = useState<ScanResult["status"]>("disabled");
  const envOn = (globalThis as unknown as { process?: { env?: Record<string, string> } }).process?.env?.REMOTION_ENABLE_SCANS === "true";
  useEffect(() => {
    if (!url || !(enabled || envOn)) {
      setStatus("disabled");
      setObject(null);
      return;
    }
    let alive = true;
    setStatus("loading");
    loadPhotoScan(url, opts).then((obj) => {
      if (!alive) return;
      setObject(obj);
      setStatus(obj ? "ready" : "missing");
    });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url, enabled, envOn, opts.size, opts.triangleBudget, opts.albedo]);
  return { object, status };
}

/** Renders an optional photo scan only when loaded; otherwise renders nothing. */
export function usePhotoScanObject(url: string | undefined, opts: ScanOptions = {}, enabled = false): THREE.Object3D | null {
  return usePhotoScan(url, opts, enabled).object;
}
