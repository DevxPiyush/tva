# TVA Tempad CRT

## Build

Requires Node.js and npm.

```sh
npm ci
npm run build
```

The deployable static site is written to `dist/`. To preview that exact build locally:

```sh
npm run preview
```

## Deploy

For Netlify, use the included `netlify.toml`. It runs `npm run build` and publishes `dist/`.

For another static host, run the same build command and publish the contents of `dist/`. The build uses relative asset paths, so it can be hosted at a domain root or in a subfolder. Keep `Doom_Multiverse_CRT.html` and the generated `assets/` files together with `index.html`.
# tva
