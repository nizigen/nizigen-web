const MAX_AVATAR_SIZE = 320;
const OUTPUT_QUALITY = 0.86;

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : "");
    reader.onerror = () => reject(new Error("READ_FILE_FAILED"));
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("LOAD_IMAGE_FAILED"));
    image.src = src;
  });
}

function canvasToDataUrl(canvas: HTMLCanvasElement, fallbackDataUrl: string): string {
  try {
    return canvas.toDataURL("image/jpeg", OUTPUT_QUALITY);
  } catch {
    return fallbackDataUrl;
  }
}

export async function fileToAvatarDataUrl(file: File): Promise<string> {
  const original = await readFileAsDataUrl(file);

  try {
    const image = await loadImage(original);
    const scale = Math.min(1, MAX_AVATAR_SIZE / Math.max(image.width, image.height));
    const width = Math.max(1, Math.round(image.width * scale));
    const height = Math.max(1, Math.round(image.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;

    const context = canvas.getContext("2d");
    if (!context) {
      return original;
    }

    context.drawImage(image, 0, 0, width, height);
    return canvasToDataUrl(canvas, original);
  } catch {
    return original;
  }
}
