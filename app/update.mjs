const trigger = document.getElementById('refresh-cache');
const status = document.getElementById('refresh-status');
const openApp = document.getElementById('refresh-open');

trigger.onclick = async () => {
  trigger.disabled = true;
  try {
    if (!('serviceWorker' in navigator) || !navigator.onLine) {
      throw new Error('请在支持离线安装的浏览器中联网重试。');
    }
    const scope = new URL('./', location.href).href;
    const registration = await navigator.serviceWorker.getRegistration(scope);
    if (registration?.scope === scope) await registration.unregister();
    status.textContent = '已准备重新注册。请关闭此页和其他 VÉIL. 窗口，再从同一地址打开应用。';
    openApp.hidden = false;
  } catch {
    status.textContent = '暂时无法更新离线资源。请联网后重试。';
    trigger.disabled = false;
  }
};
