import react from '@vitejs/plugin-react';
import { resolve } from 'path';
import { defineConfig } from 'vite';

export default defineConfig(async () => {
  // Dynamic import for ESM-only TailwindCSS v4
  const tailwindcss = await import('@tailwindcss/vite');

  return {
    plugins: [react(), tailwindcss.default()],
    root: 'src/webview',
    base: './',
    build: {
      outDir: '../../dist/webview',
      emptyOutDir: true,
      rollupOptions: {
        input: {
          main: resolve(__dirname, 'src/webview/index.html'),
        },
        output: {
          entryFileNames: 'assets/[name].js',
          chunkFileNames: 'assets/[name].js',
          assetFileNames: 'assets/[name].[ext]',
        },
      },
      sourcemap: true,
      minify: 'esbuild',
      target: 'es2020',
    },
    resolve: {
      alias: {
        '@': resolve(__dirname, 'src'),
        '@/webview': resolve(__dirname, 'src/webview'),
        '@/shared': resolve(__dirname, 'src/shared'),
      },
    },
    define: {
      'process.env.NODE_ENV': JSON.stringify(process.env.NODE_ENV || 'development'),
    },
    server: {
      port: 3000,
      hmr: {
        port: 3001,
      },
    },
  };
});
