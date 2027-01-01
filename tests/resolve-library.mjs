import { registerHooks } from "node:module";

// The package has no "exports" map, so plain Node loads its CommonJS file, which has no named
// exports. Bundlers (and this site) use the ES module; do the same here.
registerHooks({
  resolve(specifier, context, next) {
    return next(specifier === "nepali-date-library" ? "nepali-date-library/dist/index.mjs" : specifier, context);
  },
});
