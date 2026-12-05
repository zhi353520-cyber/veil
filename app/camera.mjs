import {encodeCanvas} from './image.mjs';

export function setupCamera(onCapture) {
  const byId = id => document.getElementById(id);
  const dialog = byId('camera-dialog'), video = byId('camera-video');
  const status = byId('camera-status'), shutter = byId('camera-shutter');
  const mirror = byId('camera-flip'), guide = byId('camera-guide'), grid = byId('camera-grid');
  let facing = 'user', mirrored = true, guides = true, stream, session = 0, actualFacing;

  function stop() {
    session++;
    stream?.getTracks().forEach(track => track.stop());
    stream = undefined;
    actualFacing = undefined;
    video.srcObject = null;
    shutter.disabled = true;
  }

  function refresh() {
    video.style.transform = mirrored ? 'scaleX(-1)' : '';
    mirror.setAttribute('aria-pressed', String(mirrored));
    guide.setAttribute('aria-pressed', String(guides));
    grid.hidden = !guides;
    if (!video.videoWidth || !video.videoHeight) return;
    const scale = Math.min(video.clientWidth / video.videoWidth, video.clientHeight / video.videoHeight);
    grid.style.width = video.videoWidth * scale + 'px';
    grid.style.height = video.videoHeight * scale + 'px';
  }

  async function start() {
    stop();
    const current = session;
    status.textContent = '正在启动相机…';
    if (!navigator.mediaDevices?.getUserMedia) {
      status.textContent = '相机需要支持相机访问的浏览器及 HTTPS（本机 localhost 也可）。';
      return;
    }
    try {
      const dimensions = {width: {ideal: 1920}, height: {ideal: 1440}};
      let next, matched = true;
      try {
        next = await navigator.mediaDevices.getUserMedia({
          audio: false, video: {...dimensions, facingMode: {exact: facing}}
        });
      } catch (error) {
        if (current !== session || facing !== 'user' || !['OverconstrainedError','NotFoundError'].includes(error.name)) throw error;
        matched = false;
        next = await navigator.mediaDevices.getUserMedia({audio: false, video: dimensions});
      }
      if (!dialog.open || current !== session) {
        next.getTracks().forEach(track => track.stop());
        return;
      }
      stream = next;
      actualFacing = stream.getVideoTracks()[0].getSettings().facingMode ?? (matched ? facing : undefined);
      video.srcObject = next;
      await video.play();
      if (current !== session) return;
      refresh();
      shutter.disabled = false;
      status.textContent = (actualFacing ? (actualFacing==='user'?'前置相机':'后置相机') : '默认相机') +
        ' · ' + video.videoWidth + ' × ' + video.videoHeight + ' · 光学校正状态未知';
    } catch (error) {
      if (current !== session) return;
      stop();
      status.textContent = error.name === 'NotAllowedError' ? '相机访问未获许可。可在 Safari 设置中允许后重试。' :
        '此摄像头无法打开。可尝试切换前后摄像头，或导入已有照片。';
    }
  }

  byId('camera-facing').onclick = () => {
    facing = facing === 'user' ? 'environment' : 'user';
    mirrored = facing === 'user';
    refresh();
    void start();
  };
  mirror.onclick = () => { mirrored = !mirrored; refresh(); };
  guide.onclick = () => { guides = !guides; refresh(); };
  byId('camera-close').onclick = () => dialog.close();
  dialog.addEventListener('close', stop);
  new ResizeObserver(refresh).observe(video);
  window.addEventListener('pagehide', stop);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && dialog.open) {
      stop();
      status.textContent = '相机已暂停。关闭后可重新打开。';
    }
  });
  shutter.onclick = async () => {
    if (!stream || !video.videoWidth) return;
    shutter.disabled = true;
    const current = session, flip = mirrored;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    try {
      canvas.getContext('2d').drawImage(video, 0, 0);
      const blob = await encodeCanvas(canvas, 'image/jpeg', .96);
      if (current !== session || !dialog.open) return;
      const capturedFacing = actualFacing;
      dialog.close();
      stop();
      const stamp = new Date().toISOString().replace(/[:.]/g, '-');
      await onCapture(new File([blob], 'VEIL-CAMERA-' + stamp + '.jpg', {type: blob.type}), flip, capturedFacing);
    } catch {
      if (dialog.open) {
        status.textContent = '当前帧无法保存，请再试一次。';
        shutter.disabled = false;
      }
    } finally {
      canvas.width = canvas.height = 1;
    }
  };
  return () => { dialog.showModal(); refresh(); void start(); };
}
