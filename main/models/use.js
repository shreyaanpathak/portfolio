/* Models fetched from Sketchfab (tools/fetch_models.py) are listed in manifest.json next to this file. model(key)
   resolves to the loaded glTF scene if that model has been fetched, or null, so each caller can fall back to the one
   it builds itself. The manifest is read once; a model is loaded once and cloned for each use. */
let manifest = null;
const cache = new Map();
const here = new URL("./", import.meta.url).href;

export async function has(key) {
  manifest ??= fetch(here + "manifest.json")
    .then((r) => (r.ok ? r.json() : {}))
    .catch(() => ({}));
  const m = await manifest;
  return !!m[key];
}
export async function model(key) {
  if (!(await has(key))) return null;
  if (!cache.has(key)) {
    cache.set(
      key,
      (async () => {
        // the models are compressed (tools/fetch_models.py, then gltf-transform with meshopt): the decoder unpacks them
        const [{ GLTFLoader }, { MeshoptDecoder }, m] = await Promise.all([
          import("three/addons/loaders/GLTFLoader.js"),
          import("three/addons/libs/meshopt_decoder.module.js"),
          manifest,
        ]);
        const gltf = await new GLTFLoader()
          .setMeshoptDecoder(MeshoptDecoder)
          .loadAsync(here + m[key].file);
        return gltf;
      })().catch((e) => {
        console.error("model " + key + " failed to load", e);
        return null;
      }),
    );
  }
  return cache.get(key);
}
// who made what (for the credits)
export async function credits() {
  return Object.values(
    await (manifest ??= fetch(here + "manifest.json")
      .then((r) => r.json())
      .catch(() => ({}))),
  );
}
