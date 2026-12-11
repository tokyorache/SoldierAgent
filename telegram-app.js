(() => {
  const tg = window.Telegram?.WebApp;
  const root = document.documentElement;
  const normalizeBase = () => String(window.RG_ANALYTICS_API_BASE || '').trim().replace(/\/$/, '');
  const localData = () => ({
    sessions: JSON.parse(localStorage.getItem('rg-analytics-demo-sessions') || '[]'),
    finance: JSON.parse(localStorage.getItem('rg-analytics-demo-finance') || '[]'),
    importLog: JSON.parse(localStorage.getItem('rg-analytics-import-log') || '[]')
  });

  const bridge = {
    insideTelegram: Boolean(tg),
    platform: tg?.platform || 'browser',
    get initData() { return tg?.initData || ''; },
    // Для отображения имени допустимо использовать user; для входа доверяйте только проверке initData на сервере.
    get displayUser() { return tg?.initDataUnsafe?.user || null; },
    async authenticate() {
      if (!tg?.initData) throw new Error('Откройте приложение через Telegram.');
      const base = normalizeBase();
      if (!base) throw new Error('Сначала укажите адрес API в config.js.');
      const response = await fetch(`${base}/api/auth/telegram`, {
        method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ initData: tg.initData })
      });
      if (!response.ok) throw new Error(`Не удалось войти: HTTP ${response.status}`);
      return response.json();
    },
    async sync() {
      const base = normalizeBase();
      if (!base) throw new Error('Сначала укажите адрес API в config.js.');
      const response = await fetch(`${base}/api/data/sync`, {
        method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(localData())
      });
      if (!response.ok) throw new Error(`Не удалось синхронизировать данные: HTTP ${response.status}`);
      return response.json();
    }
  };
  window.RGAnalyticsTelegram = bridge;

  if (!tg) return;

  root.classList.add('telegram-mini-app');
  tg.ready();
  tg.expand();

  const applyTheme = () => {
    root.dataset.theme = tg.colorScheme === 'dark' ? 'dark' : 'light';
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = tg.themeParams?.bg_color || (tg.colorScheme === 'dark' ? '#111a16' : '#f3f6f3');
    const button = document.getElementById('theme');
    if (button) {
      button.textContent = tg.colorScheme === 'dark' ? '☀' : '☾';
      button.setAttribute('aria-label', tg.colorScheme === 'dark' ? 'Включить светлую тему' : 'Включить тёмную тему');
    }
  };
  const updateViewport = () => {
    const height = tg.viewportStableHeight || tg.viewportHeight;
    if (height) root.style.setProperty('--tg-viewport-stable-height', `${height}px`);
  };
  applyTheme();
  updateViewport();
  tg.onEvent('themeChanged', applyTheme);
  tg.onEvent('viewportChanged', updateViewport);

  const nav = document.getElementById('nav');
  const sidebar = document.getElementById('sidebar');
  const syncBackButton = () => {
    const activePage = nav?.querySelector('button.active')?.dataset.page || 'dashboard';
    if (sidebar?.classList.contains('open') || activePage !== 'dashboard') tg.BackButton.show();
    else tg.BackButton.hide();
  };
  tg.BackButton.onClick(() => {
    if (sidebar?.classList.contains('open')) window.setMobileMenu(false);
    else if (nav?.querySelector('button.active')?.dataset.page !== 'dashboard') window.navigateTo('dashboard');
    syncBackButton();
  });
  const observer = new MutationObserver(syncBackButton);
  if (sidebar) observer.observe(sidebar, { attributes: true, attributeFilter: ['class'] });
  if (nav) observer.observe(nav, { subtree: true, attributes: true, attributeFilter: ['class'] });
  document.getElementById('menuToggle')?.addEventListener('click', syncBackButton);
  document.getElementById('sidebarBackdrop')?.addEventListener('click', syncBackButton);
  nav?.querySelectorAll('button[data-page]').forEach(button => button.addEventListener('click', () => {
    tg.HapticFeedback?.selectionChanged?.();
    syncBackButton();
  }));
  syncBackButton();
})();
