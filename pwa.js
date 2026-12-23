(() => {
  const button = document.getElementById("installPwa");
  const hint = document.getElementById("installHint");
  const standalone = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  let deferredPrompt = null;
  function update() {
    if (standalone()) { button.hidden = true; hint.hidden = true; return; }
    const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    button.hidden = !deferredPrompt;
    hint.hidden = !ios;
    if (ios) hint.textContent = "No Safari, toque em Compartilhar → Adicionar à Tela de Início e, se disponível, ative Abrir como App da Web.";
  }
  window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); deferredPrompt = e; update(); });
  button.addEventListener("click", async () => {
    if (!deferredPrompt) return;
    try { await deferredPrompt.prompt(); await deferredPrompt.userChoice; } finally { deferredPrompt = null; update(); }
  });
  window.addEventListener("appinstalled", () => { deferredPrompt = null; update(); });
  update();
  if ("serviceWorker" in navigator && window.isSecureContext) {
    navigator.serviceWorker.register("./sw.js", {scope:"./", updateViaCache:"none"}).catch(e => console.warn("PWA não registrado", e));
  }
})();
