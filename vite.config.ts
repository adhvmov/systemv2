import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import electron from "vite-plugin-electron";
import renderer from "vite-plugin-electron-renderer";
import path from "path";

// https://vitejs.dev/config/
export default defineConfig({
  base: process.env.NODE_ENV === 'development' ? '/' : './',
  server: {
    host: "localhost",
    port: 4000,
    strictPort: true,
  },
  plugins: [
    react(),
    electron([
      {
        entry: 'electron/main.ts',
        vite: {
          build: {
            outDir: 'dist-electron',
            sourcemap: true,
            minify: false,
            rollupOptions: {
              external: ['better-sqlite3', 'electron'],
              output: {
                format: 'cjs',
                entryFileNames: '[name].js',
              }
            },
          },
        },
      },
      {
        entry: 'electron/preload.ts',
        vite: {
          build: {
            outDir: 'dist-electron',
            sourcemap: true,
            minify: false,
            rollupOptions: {
              external: ['electron'],
              output: {
                format: 'cjs',
                entryFileNames: '[name].js',
                inlineDynamicImports: true
              }
            },
          },
        },
        onstart(options) {
          options.reload();
        },
      },
      {
        entry: 'electron/database.ts',
        onstart(options) {
          options.reload();
        },
      },
    ]),
    renderer({
      nodeIntegration: true,
    }),
  ],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    emptyOutDir: true,
    sourcemap: true,
    rollupOptions: {
      input: {
        index: path.resolve(__dirname, 'index.html'),
      },
      external: ['better-sqlite3', 'electron'],
    },
  },
  optimizeDeps: {
    exclude: ['better-sqlite3'],
  },
  clearScreen: false,
  test: {
    globals: true,
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
