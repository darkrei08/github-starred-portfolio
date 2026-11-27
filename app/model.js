export const STORAGE_KEY = 'github-starred-portfolio.lists.v1';
export const STORAGE_VERSION = 1;

const text = (value, fallback = '') => typeof value === 'string' ? value.trim() : fallback;

const metadata = (source = {}) => ({
  name: text(source.name),
  description: text(source.description),
  category: text(source.category),
  type: text(source.type),
  macroTopic: text(source.macroTopic),
});

const repositorySet = (repositoryNames) => new Set(
  Array.isArray(repositoryNames)
    ? repositoryNames.filter((name) => typeof name === 'string' && name)
    : [],
);

const generatedId = () => `list-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

export const emptyState = () => ({ version: STORAGE_VERSION, lists: [] });

export function loadState(raw, repositoryNames = []) {
  if (!raw) return emptyState();

  let parsed;
  try {
    parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
  } catch {
    return emptyState();
  }
  if (!parsed || parsed.version !== STORAGE_VERSION || !Array.isArray(parsed.lists)) {
    return emptyState();
  }

  const validRepositories = repositorySet(repositoryNames);
  const ids = new Set();
  const names = new Set();
  const lists = [];
  let malformed = false;
  parsed.lists.forEach((source, index) => {
    if (!source || typeof source !== 'object') {
      malformed = true;
      return;
    }
    const details = metadata(source);
    const id = text(source.id) || `imported-${index}`;
    const nameKey = details.name.toLocaleLowerCase();
    if (!details.name || ids.has(id) || names.has(nameKey)) {
      malformed = true;
      return;
    }
    ids.add(id);
    names.add(nameKey);
    const repositories = Array.isArray(source.repositories)
      ? [...new Set(source.repositories.filter((repo) => validRepositories.has(repo)))]
      : [];
    lists.push({ id, ...details, repositories });
  });
  return malformed ? emptyState() : { version: STORAGE_VERSION, lists };
}

export function reconcileState(raw, repositoryNames = []) {
  const state = loadState(raw, repositoryNames);
  let parsed;
  try {
    parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
  } catch {
    return { state, removedRepositoryNames: [] };
  }
  if (!parsed || parsed.version !== STORAGE_VERSION || !Array.isArray(parsed.lists)) {
    return { state, removedRepositoryNames: [] };
  }
  const validRepositories = repositorySet(repositoryNames);
  const removedRepositoryNames = [...new Set(parsed.lists.flatMap((source) => (
    source && Array.isArray(source.repositories)
      ? source.repositories.filter((name) => typeof name === 'string' && !validRepositories.has(name))
      : []
  )))].sort();
  return { state, removedRepositoryNames };
}

export const serializeState = (state) => JSON.stringify({
  version: STORAGE_VERSION,
  lists: state.lists.map((list) => ({ ...list, repositories: [...list.repositories] })),
});

export function readFromStorage(storage, repositoryNames = []) {
  try {
    return loadState(storage?.getItem(STORAGE_KEY), repositoryNames);
  } catch {
    return emptyState();
  }
}

export function writeToStorage(storage, state) {
  try {
    storage?.setItem(STORAGE_KEY, serializeState(state));
    return true;
  } catch {
    return false;
  }
}

export function addList(state, values, idFactory = generatedId) {
  const details = metadata(values);
  if (!details.name) throw new Error('A list name is required.');
  const nameKey = details.name.toLocaleLowerCase();
  if (state.lists.some((list) => list.name.toLocaleLowerCase() === nameKey)) {
    throw new Error('A list with that name already exists.');
  }
  let id = text(idFactory());
  if (!id || state.lists.some((list) => list.id === id)) id = generatedId();
  return { ...state, lists: [...state.lists, { id, ...details, repositories: [] }] };
}

export function updateList(state, id, values) {
  const existing = state.lists.find((list) => list.id === id);
  if (!existing) return state;
  const details = metadata({ ...existing, ...values });
  if (!details.name) throw new Error('A list name is required.');
  const nameKey = details.name.toLocaleLowerCase();
  if (state.lists.some((list) => list.id !== id && list.name.toLocaleLowerCase() === nameKey)) {
    throw new Error('A list with that name already exists.');
  }
  return {
    ...state,
    lists: state.lists.map((list) => list.id === id ? { ...list, ...details } : list),
  };
}

export function deleteList(state, id) {
  return { ...state, lists: state.lists.filter((list) => list.id !== id) };
}

export function assignRepository(state, listId, fullName, repositoryNames = []) {
  if (!repositorySet(repositoryNames).has(fullName)) return state;
  return {
    ...state,
    lists: state.lists.map((list) => list.id === listId && !list.repositories.includes(fullName)
      ? { ...list, repositories: [...list.repositories, fullName] }
      : list),
  };
}

export function unassignRepository(state, listId, fullName) {
  return {
    ...state,
    lists: state.lists.map((list) => list.id === listId
      ? { ...list, repositories: list.repositories.filter((name) => name !== fullName) }
      : list),
  };
}

export function getRepositoriesForView(repositories, state, view = 'all') {
  if (view === 'all') return [...repositories];
  if (view === 'unlisted') {
    const assigned = new Set(state.lists.flatMap((list) => list.repositories));
    return repositories.filter((repository) => !assigned.has(repository.full_name));
  }
  const list = state.lists.find((item) => item.id === view);
  if (!list) return [];
  const included = new Set(list.repositories);
  return repositories.filter((repository) => included.has(repository.full_name));
}
