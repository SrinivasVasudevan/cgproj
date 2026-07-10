# Galaxian WebGL Game

A Galaxian-style arcade game built with raw WebGL for the final project of NC State's Computer Graphics class (2020).

## Running it

```
npm install
npx live-server
```

Open the served page in a browser — controls, scoring, levels, and power-ups are all handled in `rasterize.js`.

## Graphics pipeline

- Two stacked canvases: a 2D canvas (`myImageCanvas`) draws the scrolling background image, a WebGL canvas (`myWebGLCanvas`) renders the 3D scene on top.
- Scene geometry (ships, aliens, bullets) is loaded from `triangles.json` at startup — vertices, normals, and UVs are pushed into `ARRAY_BUFFER`s and index lists into `ELEMENT_ARRAY_BUFFER`s, one buffer set per model.
- A single shader program (compiled from inline ESSL strings) handles all objects: the vertex shader transforms positions/normals by model and model-view-projection matrices (built with `gl-matrix`), the fragment shader does per-fragment Blinn-Phong lighting (ambient + diffuse + specular) combined with a sampled texture and an alpha/blend-mode uniform for transparency effects.
- Textures are loaded per model via `Image()` + `gl.texImage2D`.
- Triangle sets are depth-sorted back-to-front by world-space center before drawing to get basic transparency ordering.

