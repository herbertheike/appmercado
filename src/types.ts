export type CategoryId =
  | 'hortifruti'
  | 'acougue'
  | 'laticinios'
  | 'padaria'
  | 'mercearia'
  | 'bebidas'
  | 'congelados'
  | 'limpeza'
  | 'higiene'
  | 'pet'
  | 'outros';

export type Unit = 'un' | 'kg' | 'g' | 'L' | 'ml' | 'pct' | 'cx' | 'dz';

/** manual = ordem definida arrastando os itens (novos entram no fim). */
export type SortMode = 'manual' | 'category' | 'name';

export interface Item {
  id: string;
  name: string;
  quantity: number;
  unit: Unit;
  category: CategoryId;
  /** Preço unitário estimado (opcional). */
  price?: number;
  note?: string;
  checked: boolean;
  createdAt: number;
}

export interface ShoppingList {
  id: string;
  name: string;
  color: string;
  emoji: string;
  items: Item[];
  sortMode: SortMode;
  hideChecked: boolean;
  createdAt: number;
  updatedAt: number;
}

export type NewItemInput = Pick<Item, 'name'> &
  Partial<Pick<Item, 'quantity' | 'unit' | 'category' | 'price' | 'note'>>;
