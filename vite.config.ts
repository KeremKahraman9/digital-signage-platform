import { defineConfig } from 'vite';

export default defineConfig({
    base: './', // TV'lerin dosyaları bulabilmesi için kritik
    build: {
        outDir: 'dist',
        emptyOutDir: false
    }
});
