import { createPersistentStore } from './create-store';

/** Tag names the person created, in the order they were added */
const store = createPersistentStore<string[]>('tags', [], (raw) =>
  Array.isArray(raw) ? (raw as string[]) : [],
);

export const getTags = store.get;
export const subscribeTags = store.subscribe;
/** For sync: replaces every tag at once */
export const replaceTags = store.set;

export function useTags() {
  return store.useValue();
}

export function addTag(name: string) {
  const tag = name.trim().toLowerCase();
  if (tag && !store.get().includes(tag)) store.set([...store.get(), tag]);
}

export function renameTag(from: string, to: string) {
  const tag = to.trim().toLowerCase();
  if (!tag) return;
  store.set(store.get().map((t) => (t === from ? tag : t)).filter((t, i, all) => all.indexOf(t) === i));
}

export function deleteTag(name: string) {
  store.set(store.get().filter((t) => t !== name));
}
