import 'react';

declare module 'react' {
  interface CSSProperties {
    /**
     * CSS Borders and Box Decorations Level 4 `corner-shape` property
     * (e.g. `'squircle'` for iOS-style continuous corners with `border-radius` fallback).
     */
    cornerShape?: 'round' | 'squircle' | 'bevel' | 'notch' | 'scoop' | 'square' | (string & {});
  }
}
