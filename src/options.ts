import { getStoredFormat, setStoredFormat, formatColor, ColorFormat, RGB } from './utils/color';

const sampleColor: RGB = { r: 100, g: 150, b: 200 };

async function init(): Promise<void> {
  const select = document.getElementById('colorFormat') as HTMLSelectElement;
  const preview = document.getElementById('preview') as HTMLElement;
  
  const format = await getStoredFormat();
  select.value = format;
  updatePreview(format, preview);
  
  select.addEventListener('change', async () => {
    const newFormat = select.value as ColorFormat;
    await setStoredFormat(newFormat);
    updatePreview(newFormat, preview);
  });
}

function updatePreview(format: ColorFormat, preview: HTMLElement): void {
  preview.textContent = formatColor(sampleColor, format);
}

document.addEventListener('DOMContentLoaded', init);
