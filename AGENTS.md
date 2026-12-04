# AGENTS.md

## Setup
- Environment: Node.js, Expo (SDK 54).
- Dependencies: React Navigation, Axios, Zustand, SecureStore.
- API Base: `https://api.hrms.com/v1`.

## Commands
- Run: `npx expo start`
- Test/Verify: Manual check via Expo Go.

## Architecture Notes
- Folder structure:
  - `/src/api`: Axios instance (`client.ts`) with `SecureStore` interceptor.
  - `/src/components`: UI (`AbsensiMap`, `CameraCapture`, `WatermarkView`, `InfoCard`, `LoadingOverlay`).
  - `/src/hooks`: Data/logic (`useAuth`, `useAbsensi`, `useLocation`, `useServerTime`).
  - `/src/navigation`: Navigation stack (`MainTabs`).
  - `/src/screens`: 1-ke-1 menu Web screens.
  - `/src/store`: Zustand stores (`authStore.ts`).
  - `/src/utils`: Shared logic (`distance.ts`).
- Mirroring: Keep API structure consistent with `pages-web/`.

## Conventions
- Use `SecureStore` for all tokens/ids.
- Use `useLocation` for all distance calculations (Haversine).
- Use `axios` interceptors for Authorization headers.
- Always check component props and return `<></>` instead of `null` for screens in navigation to avoid `java.lang.String cannot be cast to java.lang.Boolean` error.
