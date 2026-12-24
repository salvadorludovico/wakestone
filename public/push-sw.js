// Avisos push, carregado pelo service worker do app (vite.config.ts, workbox.importScripts).
self.addEventListener("push", e => {
  let d = {};
  try { d = e.data.json(); } catch { /* aviso sem corpo: mostra o nome do app */ }
  // Todo push precisa virar notificação (o iPhone cancela a inscrição de quem recebe e não mostra).
  e.waitUntil(self.registration.showNotification(d.titulo || "Wakestone", { body: d.corpo, icon: "/icon-192.png", data: { url: d.url || "/" } }));
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const url = e.notification.data?.url || "/";
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(async abertas => {
    if (!abertas.length) return self.clients.openWindow(url);
    await abertas[0].focus();
    return abertas[0].navigate(url).catch(() => {});
  }));
});
