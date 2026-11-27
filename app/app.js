import {
  STORAGE_KEY,
  addList,
  assignRepository,
  deleteList,
  getRepositoriesForView,
  reconcileState,
  serializeState,
  unassignRepository,
  updateList,
  writeToStorage,
} from './model.js';

const $ = (selector) => document.querySelector(selector);
const content = $('#content');
const libraryNav = $('#library-nav');
const listsNav = $('#lists-nav');
const pageTitle = $('#page-title');
const pageDescription = $('#page-description');
const breadcrumbCurrent = $('#breadcrumb-current');
const pageActions = $('#page-actions');
const resultsCount = $('#results-count');
const storageStatus = $('#storage-status');
const searchInput = $('#search-input');
const sortSelect = $('#sort-select');
const listDialog = $('#list-dialog');
const listForm = $('#list-form');
const dialogTitle = $('#dialog-title');
const dialogError = $('#dialog-error');
const mobileMenu = $('#mobile-menu');

let repositories = [];
let state = { version: 1, lists: [] };
let view = 'all';
let searchTerm = '';
let sort = 'updated';
let loadError = '';
let storageNotice = '';

const make = (tag, attributes = {}, children = []) => {
  const element = document.createElement(tag);
  Object.entries(attributes).forEach(([key, value]) => {
    if (value === undefined || value === null) return;
    if (key === 'className') element.className = value;
    else if (key === 'text') element.textContent = value;
    else if (key === 'on') Object.entries(value).forEach(([event, handler]) => element.addEventListener(event, handler));
    else element.setAttribute(key, value);
  });
  children.forEach((child) => element.append(child));
  return element;
};

const clear = (element) => {
  while (element.firstChild) element.removeChild(element.firstChild);
};

const getStorage = () => {
  try { return window.localStorage; } catch { return null; }
};

const repositoryNames = () => repositories.map((repository) => repository.full_name);

function persist() {
  const saved = writeToStorage(getStorage(), state);
  storageNotice = saved ? '' : 'Could not save changes in this browser.';
  storageStatus.textContent = storageNotice;
  return saved;
}

function setView(nextView) {
  view = nextView;
  closeMobileMenu();
  render();
}

function navButton(label, icon, count, active, onClick) {
  return make('button', {
    type: 'button',
    className: `nav-button${active ? ' active' : ''}`,
    'aria-current': active ? 'page' : null,
    on: { click: onClick },
  }, [
    make('span', { className: 'nav-icon', 'aria-hidden': 'true', text: icon }),
    make('span', { className: 'nav-label', text: label }),
    make('span', { className: 'count', text: String(count) }),
  ]);
}

function renderNavigation() {
  clear(libraryNav);
  libraryNav.append(
    navButton('All starred', '✦', repositories.length, view === 'all', () => setView('all')),
    navButton('Unlisted', '○', getRepositoriesForView(repositories, state, 'unlisted').length, view === 'unlisted', () => setView('unlisted')),
  );
  clear(listsNav);
  state.lists.forEach((list) => {
    const row = make('div', { className: 'nav-row' });
    row.append(navButton(list.name, '□', list.repositories.length, view === list.id, () => setView(list.id)));
    row.append(make('button', {
      type: 'button', className: 'nav-edit', 'aria-label': `Edit ${list.name}`, title: `Edit ${list.name}`, text: '⋯',
      on: { click: (event) => { event.stopPropagation(); openListDialog(list.id); } },
    }));
    listsNav.append(row);
  });
}

function currentList() {
  return state.lists.find((list) => list.id === view);
}

function renderPageHeading() {
  const list = currentList();
  const title = view === 'all' ? 'All starred repositories' : view === 'unlisted' ? 'Unlisted repositories' : list?.name || 'Repository list';
  const description = view === 'all'
    ? 'Your complete GitHub star history, ready to organize into useful paths.'
    : view === 'unlisted'
      ? 'Starred repositories that have not been assigned to a custom list yet.'
      : list?.description || 'A focused path through your starred repositories.';
  pageTitle.textContent = title;
  pageDescription.textContent = description;
  breadcrumbCurrent.textContent = title;
  clear(pageActions);
  if (list) {
    pageActions.append(
      make('button', { type: 'button', className: 'secondary-button', text: 'Edit list', on: { click: () => openListDialog(list.id) } }),
      make('button', { type: 'button', className: 'secondary-button', text: 'Delete list', on: { click: () => removeList(list.id) } }),
    );
  }
}

function repositoryMatches(repository) {
  if (!searchTerm) return true;
  const haystack = [
    repository.full_name, repository.description, repository.language, repository.owner,
    ...(Array.isArray(repository.topics) ? repository.topics : []),
  ].filter(Boolean).join(' ').toLocaleLowerCase();
  return haystack.includes(searchTerm);
}

function sortRepositories(items) {
  return [...items].sort((left, right) => {
    if (sort === 'name') return left.full_name.localeCompare(right.full_name);
    if (sort === 'stars') return (right.stargazers_count || 0) - (left.stargazers_count || 0);
    return (Date.parse(right.updated_at) || 0) - (Date.parse(left.updated_at) || 0);
  });
}

function formatStars(value) {
  return new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(value || 0);
}

function formatDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.valueOf())) return 'Unknown update';
  return `Updated ${new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', year: 'numeric' }).format(date)}`;
}

function assignmentBadges(repository) {
  return state.lists
    .filter((list) => list.repositories.includes(repository.full_name))
    .map((list) => make('span', { className: 'assignment-badge', text: list.name }));
}

function assignmentMenu(repository) {
  const options = state.lists.length
    ? state.lists.map((list) => make('label', { className: 'assignment-option' }, [
      make('input', {
        type: 'checkbox',
        checked: list.repositories.includes(repository.full_name) ? 'checked' : null,
        on: { change: (event) => {
          state = event.target.checked
            ? assignRepository(state, list.id, repository.full_name, repositoryNames())
            : unassignRepository(state, list.id, repository.full_name);
          persist();
          render();
        } },
      }),
      document.createTextNode(list.name),
    ]))
    : [make('p', { className: 'empty-copy', text: 'Create a list to start organizing.' })];
  if (!state.lists.length) {
    options.push(make('button', { type: 'button', className: 'secondary-button', text: 'Create a list', on: { click: () => openListDialog() } }));
  }
  return make('details', { className: 'assignment-menu' }, [
    make('summary', { text: 'Manage lists' }),
    make('div', { className: 'assignment-options' }, options),
  ]);
}

function repositoryCard(repository) {
  const [owner, shortName] = repository.full_name.split('/');
  const topics = Array.isArray(repository.topics) ? repository.topics.slice(0, 4) : [];
  const card = make('article', { className: 'repo-card' });
  card.append(
    make('div', { className: 'repo-card-header' }, [make('div', {}, [
      make('span', { className: 'repo-owner', text: repository.owner || owner || 'GitHub' }),
      make('a', { className: 'repo-link', href: repository.html_url, target: '_blank', rel: 'noopener noreferrer', text: shortName || repository.full_name }),
    ])]),
    make('p', { className: 'repo-card-description', text: repository.description || 'No description provided.' }),
    make('div', { className: 'topic-list', 'aria-label': 'Topics' }, topics.map((topic) => make('span', { className: 'topic', text: `#${topic}` }))),
    make('div', { className: 'repo-meta' }, [
      make('span', { text: '★' }, [make('strong', { text: formatStars(repository.stargazers_count) })]),
      repository.language ? make('span', { text: '●' }, [make('strong', { text: repository.language })]) : make('span', { text: 'Language not specified' }),
      make('span', { text: formatDate(repository.updated_at) }),
    ]),
    make('div', { className: 'assignment-badges', 'aria-label': 'Lists' }, assignmentBadges(repository)),
    assignmentMenu(repository),
  );
  return card;
}

function renderContent() {
  if (loadError) {
    clear(content);
    content.append(make('div', { className: 'error-state' }, [
      make('div', { className: 'empty-icon', 'aria-hidden': 'true', text: '!' }),
      make('h2', { text: 'The repository catalog could not be loaded.' }),
      make('p', { text: loadError }),
      make('button', { type: 'button', className: 'primary-button', text: 'Try again', on: { click: loadRepositories } }),
    ]));
    resultsCount.textContent = 'Catalog unavailable';
    return;
  }
  const base = getRepositoriesForView(repositories, state, view);
  const filtered = sortRepositories(base.filter(repositoryMatches));
  resultsCount.textContent = searchTerm
    ? `${filtered.length} of ${base.length} repositories`
    : `${filtered.length} ${filtered.length === 1 ? 'repository' : 'repositories'}`;
  clear(content);
  if (!filtered.length) {
    const hasSearch = Boolean(searchTerm);
    content.append(make('div', { className: 'empty-state' }, [
      make('div', { className: 'empty-icon', 'aria-hidden': 'true', text: hasSearch ? '⌕' : '✦' }),
      make('h2', { text: hasSearch ? 'No repositories match that search.' : view === 'unlisted' ? 'Everything is organized.' : 'This list is empty.' }),
      make('p', { text: hasSearch ? 'Try a repository name, language, or topic.' : view === 'unlisted' ? 'Every starred repository belongs to at least one list.' : 'Use Manage lists on a repository card to add the first one.' }),
    ]));
    return;
  }
  const grid = make('div', { className: 'repo-grid' });
  filtered.forEach((repository) => grid.append(repositoryCard(repository)));
  content.append(grid);
}

function render() {
  renderNavigation();
  renderPageHeading();
  renderContent();
}

function setFormError(message = '') {
  dialogError.textContent = message;
  dialogError.hidden = !message;
}

function openListDialog(id = '') {
  const list = state.lists.find((item) => item.id === id);
  listForm.reset();
  setFormError();
  $('#list-id').value = list?.id || '';
  $('#list-name').value = list?.name || '';
  $('#list-description').value = list?.description || '';
  $('#list-category').value = list?.category || '';
  $('#list-type').value = list?.type || '';
  $('#list-macro-topic').value = list?.macroTopic || '';
  dialogTitle.textContent = list ? 'Edit list' : 'Create a list';
  if (!listDialog.open) listDialog.showModal();
  $('#list-name').focus();
}

function removeList(id) {
  const list = state.lists.find((item) => item.id === id);
  if (!list || !window.confirm(`Delete “${list.name}”? Repositories will remain starred and unlisted.`)) return;
  state = deleteList(state, id);
  view = 'all';
  persist();
  render();
}

function saveList(event) {
  event.preventDefault();
  const values = {
    name: $('#list-name').value,
    description: $('#list-description').value,
    category: $('#list-category').value,
    type: $('#list-type').value,
    macroTopic: $('#list-macro-topic').value,
  };
  try {
    const id = $('#list-id').value;
    state = id ? updateList(state, id, values) : addList(state, values);
    persist();
    listDialog.close();
    if (id) view = id;
    render();
  } catch (error) {
    setFormError(error.message);
  }
}

async function loadRepositories() {
  loadError = '';
  content.innerHTML = '<div class="loading-state"><span class="spinner" aria-hidden="true"></span><p>Loading your starred repositories…</p></div>';
  try {
    const response = await fetch('../data/starred-repositories.json', { cache: 'no-store' });
    if (!response.ok) throw new Error(`The catalog responded with ${response.status}.`);
    const data = await response.json();
    if (!Array.isArray(data) || data.some((repository) => !repository || typeof repository.full_name !== 'string')) {
      throw new Error('The catalog format is invalid.');
    }
    repositories = data;
    const reconciled = reconcileState(getStorage()?.getItem(STORAGE_KEY), repositoryNames());
    state = reconciled.state;
    const saved = reconciled.removedRepositoryNames.length ? persist() : true;
    render();
    if (reconciled.removedRepositoryNames.length) {
      const count = reconciled.removedRepositoryNames.length;
      storageNotice = saved
        ? `${count} ${count === 1 ? 'repository was' : 'repositories were'} removed from your lists because GitHub no longer stars ${count === 1 ? 'it' : 'them'}.`
        : 'Could not save the updated lists in this browser.';
      storageStatus.textContent = storageNotice;
    }
  } catch (error) {
    loadError = error instanceof Error ? error.message : 'An unknown loading error occurred.';
    render();
  }
}

$('#header-add-list').addEventListener('click', () => openListDialog());
$('#sidebar-add-list').addEventListener('click', () => openListDialog());
$('#dialog-close').addEventListener('click', () => listDialog.close());
$('#dialog-cancel').addEventListener('click', () => listDialog.close());
listForm.addEventListener('submit', saveList);
searchInput.addEventListener('input', (event) => { searchTerm = event.target.value.trim().toLocaleLowerCase(); renderContent(); });
sortSelect.addEventListener('change', (event) => { sort = event.target.value; renderContent(); });
mobileMenu.addEventListener('click', () => {
  const open = $('.sidebar').classList.toggle('open');
  mobileMenu.setAttribute('aria-expanded', String(open));
});
document.addEventListener('keydown', (event) => {
  if (event.key === '/' && document.activeElement !== searchInput && !listDialog.open) {
    event.preventDefault(); searchInput.focus();
  }
  if (event.key === 'Escape') closeMobileMenu();
});

function closeMobileMenu() {
  $('.sidebar').classList.remove('open');
  mobileMenu.setAttribute('aria-expanded', 'false');
}

// Keep the persisted format discoverable for browser devtools without exposing repository data.
window.starredPortfolio = { storageKey: STORAGE_KEY, serializeState };
loadRepositories();
