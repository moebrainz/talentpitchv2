// Packs the compiled API and its libraries into one ES module for Vercel, and leaves nothing else in dist.
//
// Some libraries are CommonJS and load others that are ES modules. Node allows that, but Vercel's loader stops with
// ERR_REQUIRE_ESM. Inside one file there is nothing left to load that way.
import { build } from 'esbuild';
import { renameSync, rmSync } from 'node:fs';

await build({
  entryPoints: ['dist/main.js'],
  outfile: 'bundle/main.js',
  bundle: true,
  platform: 'node',
  target: 'node22',
  format: 'esm',
  // Nest uses class names in its messages and to tell providers apart.
  keepNames: true,
  logLevel: 'warning',
  // CommonJS code inside the bundle still loads Node's own modules with require().
  banner: {
    js: [
      "import { createRequire as bundleRequire } from 'node:module';",
      "import { fileURLToPath as bundlePath } from 'node:url';",
      'const require = bundleRequire(import.meta.url);',
      'const __filename = bundlePath(import.meta.url);',
      "const __dirname = bundlePath(new URL('.', import.meta.url));",
    ].join('\n'),
  },
  external: [
    // Has a compiled part for each operating system.
    'sharp',
    // Parts of Nest that this API does not use or install.
    '@nestjs/microservices',
    '@nestjs/websockets',
    'class-transformer',
    'class-validator',
    '@fastify/static',
  ],
});
rmSync('dist', { recursive: true });
renameSync('bundle', 'dist');
