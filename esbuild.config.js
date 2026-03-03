const esbuild = require('esbuild');
const fs = require('fs');
const path = require('path');

const isWatch = process.argv.includes('--watch');

const distDir = 'dist';
if (!fs.existsSync(distDir)) {
  fs.mkdirSync(distDir, { recursive: true });
}

fs.copyFileSync('src/manifest.json', path.join(distDir, 'manifest.json'));
fs.copyFileSync('src/options.html', path.join(distDir, 'options.html'));

const buildOptions = {
  entryPoints: ['src/background.ts', 'src/contentScript.ts', 'src/options.ts'],
  bundle: true,
  outdir: 'dist',
  format: 'iife',
  platform: 'browser',
  target: ['chrome120'],
  sourcemap: true,
  minify: !isWatch,
  define: {
    'process.env.NODE_ENV': isWatch ? '"development"' : '"production"'
  }
};

if (isWatch) {
  esbuild.context(buildOptions).then(ctx => {
    ctx.watch();
    console.log('Watching for changes...');
  });
} else {
  esbuild.build(buildOptions).then(() => {
    console.log('Build complete!');
  }).catch(() => process.exit(1));
}
