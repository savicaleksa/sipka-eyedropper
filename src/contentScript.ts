import { formatColor, getStoredFormat, hexToRgb, RGB } from './utils/color';

interface Message {
  type: string;
  payload?: unknown;
}

const MAGNIFIER_SIZE = 120;
const ZOOM = 8;
const GRID_SIZE = MAGNIFIER_SIZE / ZOOM;
const TOOLTIP_DURATION = 1500;

let magnifierElement: HTMLDivElement | null = null;
let canvas: HTMLCanvasElement | null = null;
let ctx: CanvasRenderingContext2D | null = null;
let screenshotCanvas: HTMLCanvasElement | null = null;
let screenshotCtx: CanvasRenderingContext2D | null = null;
let isPicking = false;
let mouseMoveHandler: ((e: MouseEvent) => void) | null = null;
let clickHandler: ((e: MouseEvent) => void) | null = null;
let keydownHandler: ((e: KeyboardEvent) => void) | null = null;

async function handleMessage(message: Message): Promise<void> {
  if (message.type === 'START_PICKING') {
    const payload = message.payload as { screenshot: string } | undefined;
    if (payload?.screenshot) {
      startPicking(payload.screenshot);
    } else {
      await pickWithEyeDropper();
    }
  }
}

chrome.runtime.onMessage.addListener(
  (message: Message, _sender: chrome.runtime.MessageSender, sendResponse: (response: boolean) => void) => {
    handleMessage(message);
    sendResponse(true);
    return true;
  }
);

async function pickWithEyeDropper(): Promise<void> {
  if (!('EyeDropper' in window)) {
    await pickWithFallback();
    return;
  }

  try {
    const format = await getStoredFormat();
    const eyeDropper = new window.EyeDropper();
    const result = await eyeDropper.open();
    const hexColor = result.sRGBHex.toUpperCase();

    const rgb = hexToRgb(hexColor);
    const formattedColor = rgb ? formatColor(rgb, format) : hexColor;

    await navigator.clipboard.writeText(formattedColor);
    showTooltip(formattedColor, hexColor, window.innerWidth / 2, window.innerHeight / 2);
  } catch {
    await pickWithFallback();
  }
}

async function pickWithFallback(): Promise<void> {
  try {
    const response = await chrome.runtime.sendMessage({ type: 'CAPTURE_SCREEN' });
    if (response?.screenshot) {
      startPicking(response.screenshot);
    }
  } catch (error) {
    console.error('Fallback picking failed:', error);
  }
}

function startPicking(screenshotDataUrl: string): void {
  if (isPicking) {
    return;
  }
  isPicking = true;

  const img = new Image();
  img.onload = () => {
    setupCanvas(img);
    createMagnifier();
    attachEventListeners();
  };
  img.src = screenshotDataUrl;
}

function setupCanvas(img: HTMLImageElement): void {
  const width = img.width;
  const height = img.height;

  screenshotCanvas = document.createElement('canvas');
  screenshotCanvas.width = width;
  screenshotCanvas.height = height;
  screenshotCanvas.style.position = 'absolute';
  screenshotCanvas.style.left = '-9999px';
  screenshotCanvas.style.top = '-9999px';
  screenshotCanvas.style.visibility = 'hidden';

  screenshotCtx = screenshotCanvas.getContext('2d', { willReadFrequently: true });
  if (!screenshotCtx) {
    return;
  }

  screenshotCtx.drawImage(img, 0, 0);
}

function createMagnifier(): void {
  magnifierElement = document.createElement('div');
  magnifierElement.id = 'eyedropper-magnifier';
  magnifierElement.style.cssText = `
    position: fixed;
    width: ${MAGNIFIER_SIZE}px;
    height: ${MAGNIFIER_SIZE}px;
    border-radius: 50%;
    border: 2px solid #fff;
    box-shadow: 0 4px 20px rgba(0, 0, 0, 0.4), inset 0 0 0 1px rgba(0, 0, 0, 0.1);
    pointer-events: none;
    z-index: 2147483647;
    overflow: hidden;
    background: #fff;
    display: none;
  `;

  const canvasEl = document.createElement('canvas');
  canvasEl.width = MAGNIFIER_SIZE;
  canvasEl.height = MAGNIFIER_SIZE;
  canvasEl.style.cssText = `
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    image-rendering: pixelated;
  `;

  canvas = canvasEl;
  ctx = canvas.getContext('2d', { willReadFrequently: true });
  magnifierElement.appendChild(canvasEl);

  const crosshairV = document.createElement('div');
  crosshairV.style.cssText = `
    position: absolute;
    left: 50%;
    top: 0;
    bottom: 0;
    width: 1px;
    background: rgba(0, 0, 0, 0.5);
    transform: translateX(-50%);
  `;

  const crosshairH = document.createElement('div');
  crosshairH.style.cssText = `
    position: absolute;
    top: 50%;
    left: 0;
    right: 0;
    height: 1px;
    background: rgba(0, 0, 0, 0.5);
    transform: translateY(-50%);
  `;

  const gridCanvas = document.createElement('canvas');
  gridCanvas.width = MAGNIFIER_SIZE;
  gridCanvas.height = MAGNIFIER_SIZE;
  gridCanvas.style.cssText = `
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
  `;

  const gridCtx = gridCanvas.getContext('2d');
  if (gridCtx) {
    gridCtx.strokeStyle = 'rgba(0, 0, 0, 0.1)';
    gridCtx.lineWidth = 1;
    for (let i = 0; i <= ZOOM; i++) {
      const pos = (i * MAGNIFIER_SIZE) / ZOOM;
      gridCtx.beginPath();
      gridCtx.moveTo(pos, 0);
      gridCtx.lineTo(pos, MAGNIFIER_SIZE);
      gridCtx.stroke();
      gridCtx.beginPath();
      gridCtx.moveTo(0, pos);
      gridCtx.lineTo(MAGNIFIER_SIZE, pos);
      gridCtx.stroke();
    }
  }

  magnifierElement.appendChild(crosshairV);
  magnifierElement.appendChild(crosshairH);
  magnifierElement.appendChild(gridCanvas);

  const borderOverlay = document.createElement('div');
  borderOverlay.style.cssText = `
    position: absolute;
    top: -2px;
    left: -2px;
    right: -2px;
    bottom: -2px;
    border-radius: 50%;
    border: 2px solid rgba(255, 255, 255, 0.8);
    pointer-events: none;
  `;
  magnifierElement.appendChild(borderOverlay);

  document.body.appendChild(magnifierElement);
}

function attachEventListeners(): void {
  mouseMoveHandler = (e: MouseEvent) => {
    updateMagnifier(e.clientX, e.clientY);
  };

  clickHandler = (e: MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    pickColor(e.clientX, e.clientY);
  };

  keydownHandler = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      cancelPicking();
    }
  };

  document.addEventListener('mousemove', mouseMoveHandler);
  document.addEventListener('click', clickHandler, true);
  document.addEventListener('keydown', keydownHandler);

  if (magnifierElement) {
    magnifierElement.style.display = 'block';
  }

  document.body.style.cursor = 'crosshair';
}

function updateMagnifier(screenX: number, screenY: number): void {
  if (!magnifierElement || !canvas || !ctx || !screenshotCanvas || !screenshotCtx) {
    return;
  }

  const offsetX = MAGNIFIER_SIZE / 2 + 20;
  const offsetY = MAGNIFIER_SIZE / 2 + 20;

  let magX = screenX + offsetX;
  let magY = screenY + offsetY;

  const windowWidth = window.innerWidth;
  const windowHeight = window.innerHeight;

  if (magX + MAGNIFIER_SIZE > windowWidth) {
    magX = screenX - offsetX - MAGNIFIER_SIZE;
  }
  if (magY + MAGNIFIER_SIZE > windowHeight) {
    magY = screenY - offsetY - MAGNIFIER_SIZE;
  }

  magX = Math.max(0, magX);
  magY = Math.max(0, magY);

  magnifierElement.style.left = `${magX}px`;
  magnifierElement.style.top = `${magY}px`;

  const dpr = window.devicePixelRatio || 1;
  const sourceX = (screenX - window.scrollX) * dpr - GRID_SIZE / 2;
  const sourceY = (screenY - window.scrollY) * dpr - GRID_SIZE / 2;

  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, MAGNIFIER_SIZE, MAGNIFIER_SIZE);
  ctx.drawImage(
    screenshotCanvas,
    sourceX,
    sourceY,
    GRID_SIZE,
    GRID_SIZE,
    0,
    0,
    MAGNIFIER_SIZE,
    MAGNIFIER_SIZE
  );
}

function pickColor(screenX: number, screenY: number): void {
  if (!screenshotCanvas || !screenshotCtx) {
    cancelPicking();
    return;
  }

  const dpr = window.devicePixelRatio || 1;
  const x = (screenX - window.scrollX) * dpr;
  const y = (screenY - window.scrollY) * dpr;

  const imageData = screenshotCtx.getImageData(x, y, 1, 1);
  const [r, g, b] = imageData.data;

  const rgb: RGB = { r, g, b };
  const hex = rgbToHex(rgb);
  copyToClipboard(rgb, hex, screenX, screenY);
}

function rgbToHex(rgb: { r: number; g: number; b: number }): string {
  const toHex = (n: number): string => {
    const hex = Math.round(Math.max(0, Math.min(255, n))).toString(16);
    return hex.length === 1 ? '0' + hex : hex;
  };
  return `#${toHex(rgb.r)}${toHex(rgb.g)}${toHex(rgb.b)}`.toUpperCase();
}

async function copyToClipboard(rgb: RGB, hex: string, x: number, y: number): Promise<void> {
  try {
    const format = await getStoredFormat();
    const formattedColor = formatColor(rgb, format);
    await navigator.clipboard.writeText(formattedColor);
    showTooltip(formattedColor, hex, x, y);
  } catch (error) {
    console.error('Failed to copy to clipboard:', error);
  }
  cleanup();
}

function showTooltip(formattedColor: string, hexColor: string, x: number, y: number): void {
  const existingTooltip = document.getElementById('eyedropper-pick-tooltip');
  if (existingTooltip) {
    existingTooltip.remove();
  }

  const tooltip = document.createElement('div');
  tooltip.id = 'eyedropper-pick-tooltip';
  tooltip.style.cssText = `
    position: fixed;
    left: ${x}px;
    top: ${y + 20}px;
    transform: translateX(-50%);
    background: #1a1a1a;
    color: white;
    padding: 8px 14px;
    border-radius: 6px;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    font-size: 13px;
    font-weight: 500;
    z-index: 2147483647;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
    display: flex;
    align-items: center;
    gap: 8px;
    pointer-events: none;
    animation: eyedropperPop 0.2s ease;
  `;

  const colorSwatch = document.createElement('div');
  colorSwatch.style.cssText = `
    width: 14px;
    height: 14px;
    background: ${hexColor};
    border-radius: 3px;
    border: 1px solid rgba(255, 255, 255, 0.2);
  `;

  const text = document.createElement('span');
  text.textContent = `Copied ${formattedColor}`;

  tooltip.appendChild(colorSwatch);
  tooltip.appendChild(text);

  const style = document.createElement('style');
  style.textContent = `
    @keyframes eyedropperPop {
      from { opacity: 0; transform: translateX(-50%) scale(0.9); }
      to { opacity: 1; transform: translateX(-50%) scale(1); }
    }
  `;

  document.head.appendChild(style);
  document.body.appendChild(tooltip);

  setTimeout(() => {
    tooltip.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
    tooltip.style.opacity = '0';
    tooltip.style.transform = 'translateX(-50%) translateY(5px)';
    setTimeout(() => {
      tooltip.remove();
      style.remove();
    }, 300);
  }, TOOLTIP_DURATION);
}

function cancelPicking(): void {
  cleanup();
}

function cleanup(): void {
  isPicking = false;
  document.body.style.cursor = '';

  if (mouseMoveHandler) {
    document.removeEventListener('mousemove', mouseMoveHandler);
    mouseMoveHandler = null;
  }

  if (clickHandler) {
    document.removeEventListener('click', clickHandler, true);
    clickHandler = null;
  }

  if (keydownHandler) {
    document.removeEventListener('keydown', keydownHandler);
    keydownHandler = null;
  }

  if (magnifierElement) {
    magnifierElement.remove();
    magnifierElement = null;
  }

  canvas = null;
  ctx = null;
  screenshotCanvas = null;
  screenshotCtx = null;
}
