// Makes main/models/sentinel-far.glb, the Sentinel the dock siege uses (main/events/siege/game.js), from
// main/models/sentinel.glb. Seen from twenty metres and more, it doesn't need a third of a million triangles: the
// normals, tangents and UVs are dropped (the page recomputes the normals; the dock's Sentinels are untextured), the
// vertices welded and the whole simplified, then Draco-compressed (the page's loader already decodes Draco).
//   npm i @gltf-transform/core@4.5.1 @gltf-transform/functions@4.5.1 @gltf-transform/extensions@4.5.1 meshoptimizer draco3dgltf
//   node tools/sentinel_far.mjs main/models/sentinel.glb main/models/sentinel-far.glb 0.12 0.01
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { weld, simplify, dedup, prune, draco } from "@gltf-transform/functions";
import { MeshoptSimplifier } from "meshoptimizer";
import draco3d from "draco3dgltf";
const [inp, out, ratio, err] = process.argv.slice(2);
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({
    "draco3d.decoder": await draco3d.createDecoderModule(),
    "draco3d.encoder": await draco3d.createEncoderModule(),
  });
const doc = await io.read(inp);
let tris = 0;
const count = () => {
  let t = 0;
  doc
    .getRoot()
    .listMeshes()
    .forEach((m) =>
      m.listPrimitives().forEach((p) => {
        const i = p.getIndices();
        t += (i ? i.getCount() : p.getAttribute("POSITION").getCount()) / 3;
      }),
    );
  return t;
};
console.log("before", count());
doc
  .getRoot()
  .listMeshes()
  .forEach((m) =>
    m.listPrimitives().forEach((p) => {
      ["NORMAL", "TANGENT", "TEXCOORD_0", "TEXCOORD_1", "COLOR_0"].forEach(
        (a) => {
          const x = p.getAttribute(a);
          if (x) p.setAttribute(a, null);
        },
      );
    }),
  );
await MeshoptSimplifier.ready;
await doc.transform(
  dedup(),
  weld(),
  simplify({
    simplifier: MeshoptSimplifier,
    ratio: +ratio,
    error: +err,
    lockBorder: false,
  }),
  prune(),
  draco(),
);
console.log("after", count());
await io.write(out, doc);
