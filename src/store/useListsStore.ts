import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { guessCategory, normalize } from '../lib/categories';
import { makeId } from '../lib/listLogic';
import type { Item, NewItemInput, ShoppingList, SortMode } from '../types';

export const LIST_COLORS = ['#3B82F6', '#A855F7', '#F97316', '#EC4899', '#EAB308', '#06B6D4', '#EF4444', '#6366F1'];
export const LIST_EMOJIS = ['🛒', '🏠', '🎉', '🍖', '🥗', '🍼', '🧹', '🎄'];

interface ListsState {
  lists: ShoppingList[];
  createList: (name: string, opts?: { color?: string; emoji?: string }) => string;
  updateList: (id: string, patch: Partial<Pick<ShoppingList, 'name' | 'color' | 'emoji' | 'sortMode' | 'hideChecked'>>) => void;
  deleteList: (id: string) => void;
  duplicateList: (id: string) => string | undefined;
  moveList: (id: string, direction: -1 | 1) => void;

  addItem: (listId: string, input: NewItemInput) => void;
  updateItem: (listId: string, itemId: string, patch: Partial<Omit<Item, 'id' | 'createdAt'>>) => void;
  toggleItem: (listId: string, itemId: string) => void;
  removeItem: (listId: string, itemId: string) => void;
  clearChecked: (listId: string) => void;
  uncheckAll: (listId: string) => void;
  setSortMode: (listId: string, mode: SortMode) => void;
  /** Move um item pendente da posição `from` para `to` (índices entre os itens não comprados). */
  reorderItems: (listId: string, from: number, to: number) => void;
}

const now = () => Date.now();

function mapList(lists: ShoppingList[], id: string, fn: (l: ShoppingList) => ShoppingList): ShoppingList[] {
  return lists.map((l) => (l.id === id ? { ...fn(l), updatedAt: now() } : l));
}

export const useListsStore = create<ListsState>()(
  persist(
    (set, get) => ({
      lists: [],

      createList: (name, opts) => {
        const id = makeId();
        const count = get().lists.length;
        const list: ShoppingList = {
          id,
          name: name.trim() || 'Nova lista',
          color: opts?.color ?? LIST_COLORS[count % LIST_COLORS.length],
          emoji: opts?.emoji ?? LIST_EMOJIS[0],
          items: [],
          sortMode: 'manual',
          hideChecked: false,
          createdAt: now(),
          updatedAt: now(),
        };
        set((s) => ({ lists: [list, ...s.lists] }));
        return id;
      },

      updateList: (id, patch) =>
        set((s) => ({
          lists: mapList(s.lists, id, (l) => ({ ...l, ...patch, name: patch.name !== undefined ? patch.name.trim() || l.name : l.name })),
        })),

      deleteList: (id) => set((s) => ({ lists: s.lists.filter((l) => l.id !== id) })),

      duplicateList: (id) => {
        const src = get().lists.find((l) => l.id === id);
        if (!src) return undefined;
        const newId = makeId();
        const copy: ShoppingList = {
          ...src,
          id: newId,
          name: `${src.name} (cópia)`,
          items: src.items.map((i) => ({ ...i, id: makeId(), checked: false })),
          createdAt: now(),
          updatedAt: now(),
        };
        set((s) => {
          const idx = s.lists.findIndex((l) => l.id === id);
          const lists = [...s.lists];
          lists.splice(idx + 1, 0, copy);
          return { lists };
        });
        return newId;
      },

      moveList: (id, direction) =>
        set((s) => {
          const idx = s.lists.findIndex((l) => l.id === id);
          const target = idx + direction;
          if (idx < 0 || target < 0 || target >= s.lists.length) return s;
          const lists = [...s.lists];
          [lists[idx], lists[target]] = [lists[target], lists[idx]];
          return { lists };
        }),

      addItem: (listId, input) => {
        const name = input.name.trim();
        if (!name) return;
        set((s) => ({
          lists: mapList(s.lists, listId, (l) => {
            // Se o produto já existe e ainda não foi comprado, soma a quantidade em vez de duplicar.
            const existing = l.items.find(
              (i) => !i.checked && normalize(i.name) === normalize(name) && i.unit === (input.unit ?? 'un'),
            );
            if (existing) {
              return {
                ...l,
                items: l.items.map((i) =>
                  i.id === existing.id ? { ...i, quantity: i.quantity + (input.quantity ?? 1) } : i,
                ),
              };
            }
            const item: Item = {
              id: makeId(),
              name: name.charAt(0).toUpperCase() + name.slice(1),
              quantity: input.quantity && input.quantity > 0 ? input.quantity : 1,
              unit: input.unit ?? 'un',
              category: input.category ?? guessCategory(name),
              price: input.price,
              note: input.note,
              checked: false,
              createdAt: now(),
            };
            return { ...l, items: [...l.items, item] };
          }),
        }));
      },

      updateItem: (listId, itemId, patch) =>
        set((s) => ({
          lists: mapList(s.lists, listId, (l) => ({
            ...l,
            items: l.items.map((i) => (i.id === itemId ? { ...i, ...patch } : i)),
          })),
        })),

      toggleItem: (listId, itemId) =>
        set((s) => ({
          lists: mapList(s.lists, listId, (l) => ({
            ...l,
            items: l.items.map((i) => (i.id === itemId ? { ...i, checked: !i.checked } : i)),
          })),
        })),

      removeItem: (listId, itemId) =>
        set((s) => ({
          lists: mapList(s.lists, listId, (l) => ({ ...l, items: l.items.filter((i) => i.id !== itemId) })),
        })),

      clearChecked: (listId) =>
        set((s) => ({
          lists: mapList(s.lists, listId, (l) => ({ ...l, items: l.items.filter((i) => !i.checked) })),
        })),

      uncheckAll: (listId) =>
        set((s) => ({
          lists: mapList(s.lists, listId, (l) => ({ ...l, items: l.items.map((i) => ({ ...i, checked: false })) })),
        })),

      setSortMode: (listId, mode) => get().updateList(listId, { sortMode: mode }),

      reorderItems: (listId, from, to) =>
        set((s) => ({
          lists: mapList(s.lists, listId, (l) => {
            const pending = l.items.filter((i) => !i.checked);
            if (from === to || from < 0 || to < 0 || from >= pending.length || to >= pending.length) return l;
            const [moved] = pending.splice(from, 1);
            pending.splice(to, 0, moved);
            return { ...l, items: [...pending, ...l.items.filter((i) => i.checked)] };
          }),
        })),
    }),
    {
      name: 'appmercado-lists',
      version: 2,
      storage: createJSONStorage(() => AsyncStorage),
      // v1 → v2: ordenação manual (arrastar) passa a ser o padrão; modo "recentes" deixou de existir.
      migrate: (persisted, version) => {
        const state = persisted as { lists?: ShoppingList[] };
        if (version < 2 && state?.lists) {
          state.lists = state.lists.map((l) => ({ ...l, sortMode: 'manual' as SortMode }));
        }
        return state as ListsState;
      },
    },
  ),
);
