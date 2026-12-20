const tablist = document.querySelector('[role="tablist"]');
const tabs = [...tablist.querySelectorAll('[role="tab"]')];
const panel = document.querySelector('#collection');
const count = document.querySelector('#collection-count');
const empty = document.querySelector('#empty-state');
const searchToggle = document.querySelector('#search-toggle');
const search = document.querySelector('#search');
const searchInput = document.querySelector('#search-input');

function normalize(text) {
  return text.toLowerCase().replace(/['’]/g, '').replace(/[-/]/g, ' ').trim();
}

const catalog = [...panel.querySelectorAll('.game-card')].map(card => ({
  card,
  name: normalize(card.textContent + ' ' + card.pathname),
  description: normalize(card.getAttribute('aria-description'))
}));

function updateResults() {
  const filter = panel.dataset.filter;
  const query = search.hidden ? '' : normalize(searchInput.value);
  const terms = query ? query.split(/\s+/) : [];
  panel.classList.toggle('searching', Boolean(query));
  let visible = 0;
  for (const {card, name, description} of catalog) {
    const inCategory = filter === 'all' || card.dataset.type === filter;
    const matches = terms.every(term => {
      if (term === 'game' || term === 'games') return card.dataset.type === 'game';
      if (term === 'app' || term === 'apps') return card.dataset.type === 'project';
      return name.includes(term) || (term.length >= 3 && description.includes(term));
    });
    card.hidden = !inCategory || !matches;
    if (!card.hidden) visible++;
  }
  count.textContent = `${visible} item${visible === 1 ? '' : 's'}`;
  empty.hidden = visible !== 0;
  if (!query) empty.textContent = 'No items in this category yet.';
  else if (filter === 'all') empty.textContent = 'No matches. Try another name or keyword.';
  else empty.textContent = 'No matches in this category. Try All or change your search.';
}

function selectTab(tab) {
  for (const button of tabs) {
    button.setAttribute('aria-selected', String(button === tab));
    button.tabIndex = button === tab ? 0 : -1;
  }
  panel.setAttribute('aria-labelledby', tab.id);
  panel.dataset.filter = tab.dataset.filter;
  updateResults();
}

function setSearchOpen(open) {
  search.hidden = !open;
  searchToggle.setAttribute('aria-expanded', String(open));
  if (open) {
    searchInput.focus();
  } else {
    searchInput.value = '';
    updateResults();
    searchToggle.focus();
  }
}

searchToggle.addEventListener('click', () => setSearchOpen(search.hidden));
document.querySelector('#close-search').addEventListener('click', () => setSearchOpen(false));
searchInput.addEventListener('input', updateResults);
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !event.isComposing && !search.hidden) {
    event.preventDefault();
    setSearchOpen(false);
  }
});
searchToggle.hidden = false;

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
