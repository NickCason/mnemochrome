import { defineConfig } from 'vite'
export default defineConfig({ base: '/mnemochrome/', build: { target: 'es2022', modulePreload: { polyfill: false } } })
