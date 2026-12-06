import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import basicSsl from '@vitejs/plugin-basic-ssl';

export default defineConfig({
  plugins: [
    react(),
    basicSsl(),
    VitePWA({
      registerType: 'autoUpdate',
      // 서비스 워커가 즉시 새 버전으로 교체되도록 강제
      workbox: {
        skipWaiting: true,
        clientsClaim: true,
        maximumFileSizeToCacheInBytes: 25 * 1024 * 1024, // 1만 단어 PWA 캐싱용 25MB 확장
        // JS/CSS 파일은 항상 네트워크 우선으로 가져옴 (캐시 지연 방지)
        runtimeCaching: [
          {
            urlPattern: /\.(?:js|css)$/,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'app-assets',
              expiration: { maxEntries: 50, maxAgeSeconds: 86400 }
            }
          }
        ]
      },
      includeAssets: ['favicon.ico', 'apple-touch-icon.png', 'mask-icon.svg'],
      manifest: {
        name: 'Malo — 맞춤형 언어 학습',
        short_name: 'Malo',
        description: 'Malo 강아지·토끼와 함께하는 오프라인 지원 언어 단어장 및 학습 앱',
        theme_color: '#ffffff',
        background_color: '#ffffff',
        display: 'standalone',
        icons: [
          {
            src: 'pwa-192x192.png?v=malo2',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any maskable'
          },
          {
            src: 'pwa-512x512.png?v=malo2',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable'
          }
        ]
      }
    })
  ],
  server: {
    host: true, // 외부 IP 접속 허용
    port: 5443, 
    https: false, // 터널링 서비스(Cloudflare 등)와 충돌 방지를 위해 일단 꺼둡니다.
    allowedHosts: true 
  }
});
