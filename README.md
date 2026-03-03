# Eyedropper Color Picker Extension

A production-ready Chrome extension (Manifest V3) with a fully functional eyedropper tool, magnifier support, and fallback when the EyeDropper API is not available.

## Features

- **Primary Method**: Uses the native EyeDropper API when available
- **Fallback Method**: Screen capture with canvas-based pixel reading when EyeDropper is not supported
- **Circular Magnifier**: 120px diameter with 8x zoom, crosshair lines, and pixel grid overlay
- **High DPI Support**: Correctly handles devicePixelRatio scaling
- **Clipboard Integration**: Copies HEX color value to clipboard on pick
- **Visual Feedback**: Toast notification showing copied color with swatch preview
- **Escape to Cancel**: Press Escape to exit pick mode
- **Clean Cleanup**: All event listeners, DOM elements, and styles properly removed after use

## Project Structure

```
eyedropper-extension/
├── src/
│   ├── manifest.json       # Chrome extension manifest (MV3)
│   ├── background.ts       # Service worker
│   ├── contentScript.ts    # Content script for fallback picking
│   └── utils/
│       ├── color.ts        # Color conversion utilities
│       └── dom.ts          # DOM manipulation utilities
├── dist/                   # Built extension files
├── package.json           # Dependencies and scripts
├── tsconfig.json          # TypeScript configuration
├── esbuild.config.js      # Build configuration
└── README.md              # This file
```

## Installation

### 1. Install Dependencies

```bash
npm install
```

### 2. Build the Extension

```bash
npm run build
```

### 3. Load in Chrome

1. Open Chrome and navigate to `chrome://extensions/`
2. Enable **Developer mode** (toggle in top-right corner)
3. Click **Load unpacked**
4. Select the `dist` folder from this project

## Usage

1. Click the extension icon in the Chrome toolbar
2. The page enters color pick mode with cursor as crosshair
3. Move your cursor to preview colors in the magnifier
4. Click to pick a color - HEX value is copied to clipboard
5. A toast notification confirms the copied color
6. Press Escape to cancel picking mode

## Technical Details

### Color Detection

- **Primary**: Uses `new EyeDropper().open()` when available
- **Fallback**: Captures visible tab, draws to hidden canvas, reads pixel data on mouse move

### Magnifier Specifications

- Diameter: 120px
- Zoom: 8x
- Crosshair: Centered horizontal and vertical lines
- Grid: 1px pixel grid overlay
- Position: Follows cursor with smart boundary detection

### Permissions

- `activeTab`: Access current tab for script injection
- `scripting`: Execute scripts in tabs
- `tabs`: Capture visible tab for fallback
- `<all_urls>`: Host permission for screen capture fallback

## Building for Development

```bash
npm run watch
```

This runs esbuild in watch mode for development.

## License

MIT
