interface Message {
  type: string;
  payload?: unknown;
}

interface TabCaptureResponse {
  dataUrl?: string;
  error?: string;
}

interface ScreenshotMessage {
  type: 'CAPTURE_RESPONSE';
  dataUrl?: string;
  error?: string;
}

chrome.action.onClicked.addListener(async (tab): Promise<void> => {
  if (!tab.id) {
    return;
  }

  try {
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: startColorPicking,
    });
  } catch (error) {
    console.error('Failed to start color picking:', error);
  }
});

function startColorPicking(): void {
  if (typeof window === 'undefined') {
    return;
  }

  const pickWithEyeDropper = async (): Promise<void> => {
    if (!('EyeDropper' in window)) {
      pickWithFallback();
      return;
    }

    try {
      const eyeDropper = new window.EyeDropper();
      const result = await eyeDropper.open();
      const hexColor = result.sRGBHex.toUpperCase();

      await navigator.clipboard.writeText(hexColor);
      showNotification(hexColor);
    } catch {
      pickWithFallback();
    }
  };

  const pickWithFallback = async (): Promise<void> => {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (!tab?.id) {
        return;
      }

      const captureResponse = await chrome.tabs.captureVisibleTab(tab.id, {
        format: 'png',
      });

      await chrome.tabs.sendMessage(tab.id, {
        type: 'START_PICKING',
        payload: { screenshot: captureResponse },
      });
    } catch (error) {
      console.error('Fallback picking failed:', error);
    }
  };

  const showNotification = (color: string): void => {
    const existingTooltip = document.getElementById('eyedropper-tooltip');
    if (existingTooltip) {
      existingTooltip.remove();
    }

    const tooltip = document.createElement('div');
    tooltip.id = 'eyedropper-tooltip';
    tooltip.textContent = `Copied ${color}`;
    tooltip.style.cssText = `
      position: fixed;
      top: 20px;
      left: 50%;
      transform: translateX(-50%);
      background: #1a1a1a;
      color: white;
      padding: 8px 16px;
      border-radius: 6px;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      font-size: 14px;
      z-index: 2147483647;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
      display: flex;
      align-items: center;
      gap: 8px;
      pointer-events: none;
      animation: fadeIn 0.2s ease;
    `;

    const colorSwatch = document.createElement('div');
    colorSwatch.style.cssText = `
      width: 16px;
      height: 16px;
      background: ${color};
      border-radius: 3px;
      border: 1px solid rgba(255, 255, 255, 0.2);
    `;
    tooltip.prepend(colorSwatch);

    const style = document.createElement('style');
    style.textContent = `
      @keyframes fadeIn {
        from { opacity: 0; transform: translateX(-50%) translateY(10px); }
        to { opacity: 1; transform: translateX(-50%) translateY(0); }
      }
    `;
    document.head.appendChild(style);
    document.body.appendChild(tooltip);

    setTimeout(() => {
      tooltip.style.transition = 'opacity 0.3s ease';
      tooltip.style.opacity = '0';
      setTimeout(() => {
        tooltip.remove();
        style.remove();
      }, 300);
    }, 1500);
  };

  pickWithEyeDropper();
}
