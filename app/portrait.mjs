const modelURL = new URL('./vendor/face', import.meta.url).href;
let runtime;

async function loadModel() {
  if (!runtime) runtime = (async () => {
    const api = await import('./vendor/face-api.mjs');
    try {
      if (!await api.tf.setBackend('webgl')) await api.tf.setBackend('cpu');
    } catch {
      await api.tf.setBackend('cpu');
    }
    await api.tf.ready();
    await Promise.all([
      api.nets.tinyFaceDetector.loadFromUri(modelURL),
      api.nets.faceLandmark68TinyNet.loadFromUri(modelURL)
    ]);
    return api;
  })().catch(error => { runtime = undefined; throw error; });
  return runtime;
}

function ellipse(points, width, height, padding = 1) {
  const xs = points.map(point => point.x);
  const ys = points.map(point => point.y);
  const lowX = Math.min(...xs), highX = Math.max(...xs);
  const lowY = Math.min(...ys), highY = Math.max(...ys);
  return [(lowX + highX) / (2 * width), (lowY + highY) / (2 * height),
    Math.max(.001, (highX - lowX) * padding / (2 * width)),
    Math.max(.001, (highY - lowY) * padding / (2 * height))];
}

function cheekLight(data, width, height, oval) {
  let sum = 0, count = 0;
  for (const offset of [-.45, .45]) {
    const x = (oval[0] + offset * oval[2]) * width, y = (oval[1] + .25 * oval[3]) * height;
    const rx = Math.max(1, Math.round(oval[2] * width * .22)), ry = Math.max(1, Math.round(oval[3] * height * .16));
    for (let row = Math.max(0, Math.round(y) - ry); row < Math.min(height, Math.round(y) + ry); row += 2) {
      for (let col = Math.max(0, Math.round(x) - rx); col < Math.min(width, Math.round(x) + rx); col += 2) {
        const p = (row * width + col) * 4;
        if (data[p + 3] < 200) continue;
        sum += (.2126 * data[p] + .7152 * data[p + 1] + .0722 * data[p + 2]) / 255;
        count++;
      }
    }
  }
  // Lift underexposed midtones gently without driving skin toward a fixed brightness.
  return count ? Math.max(0, Math.min(.19, (.47 - sum / count) * .6)) : 0;
}

export async function analyzePortrait(decoded) {
  const api = await loadModel();
  const canvas = document.createElement('canvas');
  const scale = Math.min(1, 640 / Math.max(decoded.width, decoded.height));
  const width = canvas.width = Math.max(1, Math.round(decoded.width * scale));
  const height = canvas.height = Math.max(1, Math.round(decoded.height * scale));
  const context = canvas.getContext('2d', {willReadFrequently: true});
  context.drawImage(decoded.image, 0, 0, width, height);
  try {
    const detect = () => api.detectAllFaces(canvas, new api.TinyFaceDetectorOptions({inputSize: 320, scoreThreshold: .55}))
      .withFaceLandmarks(true);
    let faces;
    try {
      faces = await detect();
    } catch (error) {
      if (api.tf.getBackend() !== 'webgl') throw error;
      await api.tf.setBackend('cpu');
      faces = await detect();
    }
    if (!faces.length) return [];
    const {data} = context.getImageData(0, 0, width, height);
    return faces.sort((a, b) => b.detection.box.area - a.detection.box.area).slice(0, 3).map(({landmarks}) => {
      const jaw = landmarks.getJawOutline();
      const brows = [...landmarks.getLeftEyeBrow(), ...landmarks.getRightEyeBrow()];
      const forehead = brows.map(point => ({x: point.x, y: point.y - (jaw[8].y - point.y) * .25}));
      const oval = ellipse([...jaw, ...forehead], width, height, 1.06);
      return {
        oval,
        features: [ellipse([...landmarks.getLeftEye(), ...landmarks.getLeftEyeBrow()], width, height, 1.65),
          ellipse([...landmarks.getRightEye(), ...landmarks.getRightEyeBrow()], width, height, 1.65),
          ellipse(landmarks.getMouth(), width, height, 1.6)],
        lift: cheekLight(data, width, height, oval)
      };
    });
  } finally {
    canvas.width = canvas.height = 1;
  }
}
