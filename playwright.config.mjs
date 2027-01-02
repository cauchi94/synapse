import {defineConfig} from '@playwright/test';

// Uses the Chrome installed on this computer, at the phone size the app is designed for.
// Reduced motion, so the court settles at once; the walk through the app at the end of "screens" runs with motion on.
export default defineConfig({
  testDir: 'tests',
  fullyParallel: true,
  timeout: 30_000,
  use: {channel: 'chrome', launchOptions: {args: ['--enable-unsafe-swiftshader']}, viewport: {width: 375, height: 812}, isMobile: true, hasTouch: true, trace: 'off', contextOptions: {reducedMotion: 'reduce'}},
});
