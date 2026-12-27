// Step 35: service-worker registration (external for CSP).
if ('serviceWorker' in navigator) {
  window.addEventListener('load', async () => {
    try {
      const registration = await navigator.serviceWorker.register('./service-worker.js', {
        scope: './',
        updateViaCache: 'none',
      });

      // Step 33: surface update-available honestly in app status.
      registration.addEventListener('updatefound', () => {
        const worker = registration.installing;
        if (!worker) return;
        worker.addEventListener('statechange', () => {
          if (worker.state === 'installed' && navigator.serviceWorker.controller) {
            window.dispatchEvent(new Event('invictus-update-available'));
          }
        });
      });
      if (registration.waiting && navigator.serviceWorker.controller) {
        window.dispatchEvent(new Event('invictus-update-available'));
      }
      // Check for an update without forcing it into the open page.
      // A waiting worker activates naturally after INVICTUS tabs close,
      // so unsaved typing is never lost to an automatic reload.
      await registration.update();
    } catch (error) {
      console.warn('INVICTUS offline setup could not start:', error);
    }
  });
}
