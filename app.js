// Tilak Archa — kirish nuqtasi: ?mode=k → vizual o‘yinchoq konstruktori, aks holda 3D archa.
if (new URLSearchParams(location.search).get('mode') === 'k') { await import('./konstruktor.js'); } else { await import('./archa_app.js'); }
