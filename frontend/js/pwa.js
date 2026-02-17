// frontend/js/pwa.js - PWA Registration and Update Handler
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js')
      .then(registration => {
        console.log('✅ Service Worker registered successfully:', registration.scope);
        
        // Check for updates
        registration.addEventListener('updatefound', () => {
          const newWorker = registration.installing;
          console.log('📦 New service worker installing...');
          
          newWorker.addEventListener('statechange', () => {
            if (newWorker.state === 'installed') {
              if (navigator.serviceWorker.controller) {
                // New version available
                showUpdateNotification(registration);
              }
            }
          });
        });
      })
      .catch(error => {
        console.error('❌ Service Worker registration failed:', error);
      });

    // Handle controller change (new version activated)
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      console.log('🔄 New service worker activated');
      window.location.reload();
    });
  });
}

// Show update notification to user
function showUpdateNotification(registration) {
  const toast = document.getElementById('updateToast');
  if (toast) {
    const updateBtn = document.getElementById('updateBtn');
    if (updateBtn) {
      updateBtn.onclick = () => {
        if (registration.waiting) {
          registration.waiting.postMessage({ type: 'SKIP_WAITING' });
        }
      };
    }
    const bsToast = new bootstrap.Toast(toast);
    bsToast.show();
  }
}

// Check if app is installed
function isAppInstalled() {
  return window.matchMedia('(display-mode: standalone)').matches ||
         window.navigator.standalone === true ||
         window.matchMedia('(display-mode: fullscreen)').matches ||
         window.matchMedia('(display-mode: minimal-ui)').matches;
}

// Track install prompt
let deferredPrompt;
window.addEventListener('beforeinstallprompt', (e) => {
  // Prevent Chrome 67 and earlier from automatically showing the prompt
  e.preventDefault();
  // Stash the event so it can be triggered later
  deferredPrompt = e;
  
  // Show install button if not installed
  if (!isAppInstalled()) {
    showInstallButton();
  }
  
  console.log('📱 App install prompt available');
});

function showInstallButton() {
  const installBtn = document.getElementById('installBtn');
  if (installBtn) {
    installBtn.classList.remove('d-none');
    installBtn.addEventListener('click', async () => {
      if (!deferredPrompt) return;
      
      // Show the install prompt
      deferredPrompt.prompt();
      
      // Wait for the user to respond to the prompt
      const { outcome } = await deferredPrompt.userChoice;
      console.log('📱 Install outcome:', outcome);
      
      // We've used the prompt, can't use it again
      deferredPrompt = null;
      installBtn.classList.add('d-none');
    });
  }
}

// Handle app installed
window.addEventListener('appinstalled', (e) => {
  console.log('✅ App installed successfully');
  const installBtn = document.getElementById('installBtn');
  if (installBtn) installBtn.classList.add('d-none');
  
  // Track install analytics
  if (typeof gtag !== 'undefined') {
    gtag('event', 'app_install', {
      'event_category': 'PWA',
      'event_label': 'installed'
    });
  }
});

// Detect when app is launched from homescreen
if (isAppInstalled()) {
  console.log('🚀 App launched from homescreen');
  document.body.classList.add('app-mode');
}

// Network status monitoring
window.addEventListener('online', () => {
  console.log('🌐 Network connected');
  showNotification('You are back online!', 'success');
});

window.addEventListener('offline', () => {
  console.log('📴 Network disconnected');
  showNotification('You are offline. Some features may be limited.', 'warning');
});

// Background sync for offline actions
async function registerBackgroundSync() {
  if ('serviceWorker' in navigator && 'SyncManager' in window) {
    const registration = await navigator.serviceWorker.ready;
    try {
      await registration.sync.register('sync-notes');
      console.log('📤 Background sync registered');
    } catch (error) {
      console.error('Background sync registration failed:', error);
    }
  }
}

// Request notification permission (optional)
function requestNotificationPermission() {
  if ('Notification' in window && Notification.permission === 'default') {
    Notification.requestPermission().then(permission => {
      if (permission === 'granted') {
        console.log('🔔 Notification permission granted');
      }
    });
  }
}

// Call these if you want background sync and notifications
// registerBackgroundSync();
// requestNotificationPermission();