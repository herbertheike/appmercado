import type { Item, ShoppingList, SortMode, Unit } from '../types';
import { getCategory, normalize } from './categories';

export interface ItemSection {
  key: string;
  title: string;
  emoji: string;
  color: string;
  data: Item[];
}

const collator = (a: string, b: string) => a.localeCompare(b, 'pt-BR', { sensitivity: 'base' });

export function sortItems(items: Item[], mode: SortMode): Item[] {
  const copy = [...items];
  switch (mode) {
    case 'name':
      return copy.sort((a, b) => collator(a.name, b.name));
    case 'category':
      // sort estável: dentro do corredor mantém a ordem da lista (novos no fim)
      return copy.sort((a, b) => getCategory(a.category).order - getCategory(b.category).order);
    case 'manual':
    default:
      return copy;
  }
}

/**
 * Monta as seções exibidas na tela da lista.
 * Itens pendentes ficam em cima (agrupados por categoria, se for o modo);
 * itens marcados vão para a seção "No carrinho" no fim (ou somem se hideChecked).
 */
export function buildSections(list: Pick<ShoppingList, 'items' | 'sortMode' | 'hideChecked'>, query = ''): ItemSection[] {
  const q = normalize(query);
  const visible = q ? list.items.filter((i) => normalize(i.name).includes(q)) : list.items;
  const pending = sortItems(visible.filter((i) => !i.checked), list.sortMode);
  const done = sortItems(visible.filter((i) => i.checked), list.sortMode);

  const sections: ItemSection[] = [];
  if (list.sortMode === 'category') {
    for (const item of pending) {
      const cat = getCategory(item.category);
      let section = sections[sections.length - 1];
      if (!section || section.key !== cat.id) {
        section = { key: cat.id, title: cat.label, emoji: cat.emoji, color: cat.color, data: [] };
        sections.push(section);
      }
      section.data.push(item);
    }
  } else if (pending.length) {
    sections.push({ key: 'pending', title: 'Para comprar', emoji: '📝', color: '#94A3B8', data: pending });
  }

  if (done.length && !list.hideChecked) {
    sections.push({ key: 'checked', title: 'No carrinho', emoji: '✅', color: '#60A5FA', data: done });
  }
  return sections;
}

export interface ListStats {
  total: number;
  checked: number;
  progress: number;
  estimatedTotal: number;
  cartTotal: number;
}

export function itemTotal(item: Item): number {
  if (!item.price) return 0;
  // Para unidades de peso/volume fracionadas, o preço é por kg/L e a quantidade já está nessa unidade.
  return Math.round(item.price * item.quantity * 100) / 100;
}

export function getStats(items: Item[]): ListStats {
  const total = items.length;
  const checked = items.filter((i) => i.checked).length;
  const estimatedTotal = items.reduce((s, i) => s + itemTotal(i), 0);
  const cartTotal = items.filter((i) => i.checked).reduce((s, i) => s + itemTotal(i), 0);
  return {
    total,
    checked,
    progress: total ? checked / total : 0,
    estimatedTotal: Math.round(estimatedTotal * 100) / 100,
    cartTotal: Math.round(cartTotal * 100) / 100,
  };
}

export function formatMoney(value: number): string {
  return `R$ ${value.toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`;
}

/** Aceita "3,50", "3.50", "R$ 3,50"; retorna undefined se vazio/inválido. */
export function parseNumber(text: string): number | undefined {
  const cleaned = text.replace(/[^\d,.-]/g, '').replace(',', '.');
  if (!cleaned) return undefined;
  const n = Number(cleaned);
  return Number.isFinite(n) && n >= 0 ? n : undefined;
}

export function formatQuantity(q: number): string {
  return Number.isInteger(q) ? String(q) : q.toFixed(2).replace(/\.?0+$/, '').replace('.', ',');
}

export function makeId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

/** Interpreta "2 leite", "3x pão", "1,5 kg carne". */
export function parseQuickAdd(text: string): { name: string; quantity?: number; unit?: Unit } {
  const m = text.trim().match(/^(\d+(?:[.,]\d+)?)\s*(x|un|kg|g|l|ml|pct|cx|dz)?\s+(.+)$/i);
  if (!m) return { name: text.trim() };
  const unitRaw = m[2]?.toLowerCase();
  const unit = unitRaw && unitRaw !== 'x' ? ((unitRaw === 'l' ? 'L' : unitRaw) as Unit) : undefined;
  return { name: m[3].trim(), quantity: Number(m[1].replace(',', '.')), unit };
}
