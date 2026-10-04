# The Sentinel model

`main/models/sentinel.glb` is "Sentinel" by DuduOliveira (CC BY 4.0,
https://sketchfab.com/3d-models/sentinel-cce7deaefb0841ba9da042d328b3a90b), credited in the page footer.
The original is 179 MB and about 3 million triangles. For the web it is simplified and Draco-compressed to 1.7 MB:

    npx @gltf-transform/cli@4 optimize sentinel.glb main/models/sentinel.glb --compress draco \
      --texture-compress webp --texture-size 512 --simplify true --simplify-ratio 0.05 --simplify-error 0.01 --palette false

(`--palette false` keeps the material names; `main/sentinel.js` finds the eyes by `LED_Green` and recolours the
tentacles' `Metallic_Red` bands and `LED_Red`/`LED_Blue` strips dark gunmetal to match the film.)

`main/sentinel.js` draws it live with three.js (from jsdelivr, via the import map in `main/index.html`), loaded
a few seconds after the page settles. `render.html` and `look.py` here render still images of the model in
headless Chrome, useful for checking angles and lighting:

    python -m http.server 5199 --bind 127.0.0.1      (with sentinel.glb in this folder)
    python look.py '[{"w":1200,"h":640,"yaw":-55,"pitch":10,"dist":0.8}]' view
