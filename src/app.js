const tablist = document.querySelector('[role="tablist"]');
const tabs = [...tablist.querySelectorAll('[role="tab"]')];
const panel = document.querySelector('#collection');
const cards = [...panel.querySelectorAll('.game-card')];
const count = document.querySelector('#collection-count');
const empty = document.querySelector('#empty-state');

function selectTab(tab) {
  const filter = tab.dataset.filter;
  for (const button of tabs) {
    button.setAttribute('aria-selected', String(button === tab));
    button.tabIndex = button === tab ? 0 : -1;
  }
  panel.setAttribute('aria-labelledby', tab.id);
  panel.dataset.filter = filter;
  let visible = 0;
  for (const card of cards) {
    card.hidden = filter !== 'all' && card.dataset.type !== filter;
    if (!card.hidden) visible++;
  }
  count.textContent = `${visible} item${visible === 1 ? '' : 's'}`;
  empty.hidden = visible !== 0;
}

tabs.forEach((tab, index) => {
  tab.addEventListener('click', () => selectTab(tab));
  tab.addEventListener('keydown', event => {
    let next;
    switch (event.key) {
      case 'ArrowRight': next = (index + 1) % tabs.length; break;
      case 'ArrowLeft': next = (index - 1 + tabs.length) % tabs.length; break;
      case 'Home': next = 0; break;
      case 'End': next = tabs.length - 1; break;
      default: return;
    }
    event.preventDefault();
    selectTab(tabs[next]);
    tabs[next].focus();
  });
});

panel.setAttribute('role', 'tabpanel');
selectTab(tabs[0]);
tablist.hidden = false;

const themeToggle = document.querySelector('#theme-toggle');
const root = document.documentElement;

function updateThemeButton() {
  const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
  themeToggle.title = `Switch to ${next} mode`;
  themeToggle.setAttribute('aria-label', themeToggle.title);
  document.querySelector('meta[name="theme-color"]').content =
    getComputedStyle(root).getPropertyValue('--backdrop').trim();
}

themeToggle.addEventListener('click', () => {
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  updateThemeButton();
  try {
    localStorage.setItem('dfp-theme', root.dataset.theme);
  } catch { /* Keep the selected theme for this page when storage is blocked. */ }
});
updateThemeButton();
themeToggle.hidden = false;
