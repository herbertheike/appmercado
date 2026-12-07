import { useListsStore } from '../src/store/useListsStore';

const store = () => useListsStore.getState();

beforeEach(() => {
  useListsStore.setState({ lists: [] });
});

describe('listas', () => {
  it('cria várias listas, a mais nova primeiro', () => {
    const a = store().createList('Mês');
    const b = store().createList('Churrasco');
    expect(store().lists.map((l) => l.id)).toEqual([b, a]);
    expect(store().lists[0]).toMatchObject({ name: 'Churrasco', sortMode: 'manual', items: [] });
  });

  it('usa nome padrão quando vazio e renomeia ignorando nome em branco', () => {
    const id = store().createList('   ');
    expect(store().lists[0].name).toBe('Nova lista');
    store().updateList(id, { name: 'Feira' });
    expect(store().lists[0].name).toBe('Feira');
    store().updateList(id, { name: '  ' });
    expect(store().lists[0].name).toBe('Feira');
  });

  it('duplica com itens desmarcados e ids novos', () => {
    const id = store().createList('Mês');
    store().addItem(id, { name: 'Arroz' });
    store().toggleItem(id, store().lists[0].items[0].id);
    const copyId = store().duplicateList(id)!;
    const copy = store().lists.find((l) => l.id === copyId)!;
    expect(copy.name).toBe('Mês (cópia)');
    expect(copy.items[0].checked).toBe(false);
    expect(copy.items[0].id).not.toBe(store().lists[0].items[0].id);
  });

  it('reordena e exclui listas', () => {
    const a = store().createList('A');
    const b = store().createList('B');
    store().moveList(b, 1);
    expect(store().lists.map((l) => l.id)).toEqual([a, b]);
    store().moveList(b, 1); // já é a última: nada muda
    expect(store().lists.map((l) => l.id)).toEqual([a, b]);
    store().deleteList(a);
    expect(store().lists.map((l) => l.id)).toEqual([b]);
  });
});

describe('itens', () => {
  let id: string;
  beforeEach(() => {
    id = store().createList('Mês');
  });
  const items = () => store().lists.find((l) => l.id === id)!.items;

  it('adiciona item com categoria automática e nome capitalizado', () => {
    store().addItem(id, { name: 'detergente', quantity: 2 });
    expect(items()[0]).toMatchObject({ name: 'Detergente', quantity: 2, unit: 'un', category: 'limpeza', checked: false });
  });

  it('respeita categoria escolhida manualmente', () => {
    store().addItem(id, { name: 'Pilhas', category: 'outros' });
    store().addItem(id, { name: 'Leite', category: 'mercearia' });
    expect(items().map((i) => i.category)).toEqual(['outros', 'mercearia']);
  });

  it('ignora nome vazio', () => {
    store().addItem(id, { name: '   ' });
    expect(items()).toHaveLength(0);
  });

  it('soma quantidade ao adicionar produto repetido pendente', () => {
    store().addItem(id, { name: 'Leite', quantity: 2 });
    store().addItem(id, { name: 'leite', quantity: 3 });
    expect(items()).toHaveLength(1);
    expect(items()[0].quantity).toBe(5);
  });

  it('marca, edita, desmarca todos, remove comprados e remove item', () => {
    store().addItem(id, { name: 'Arroz' });
    store().addItem(id, { name: 'Feijão' });
    store().addItem(id, { name: 'Café' });
    const [arroz, feijao, cafe] = items();
    store().toggleItem(id, arroz.id);
    store().toggleItem(id, feijao.id);
    expect(items().filter((i) => i.checked)).toHaveLength(2);

    store().uncheckAll(id);
    expect(items().some((i) => i.checked)).toBe(false);

    store().toggleItem(id, arroz.id);
    store().clearChecked(id);
    expect(items().map((i) => i.name)).toEqual(['Feijão', 'Café']);

    store().updateItem(id, cafe.id, { price: 18.9, quantity: 2 });
    expect(items()[1]).toMatchObject({ price: 18.9, quantity: 2 });

    store().removeItem(id, feijao.id);
    expect(items().map((i) => i.name)).toEqual(['Café']);
  });

  it('itens novos entram sempre no fim da lista', () => {
    store().addItem(id, { name: 'Arroz' });
    store().addItem(id, { name: 'Banana' });
    store().addItem(id, { name: 'Café' });
    expect(items().map((i) => i.name)).toEqual(['Arroz', 'Banana', 'Café']);
  });

  it('reordena itens pendentes arrastando e mantém comprados no fim', () => {
    for (const name of ['A', 'B', 'C', 'D']) store().addItem(id, { name });
    store().toggleItem(id, items()[1].id); // B comprado → pendentes: A, C, D
    store().reorderItems(id, 2, 0); // D para o topo
    expect(items().map((i) => i.name)).toEqual(['D', 'A', 'C', 'B']);
    store().reorderItems(id, 0, 1);
    expect(items().map((i) => i.name)).toEqual(['A', 'D', 'C', 'B']);
    store().addItem(id, { name: 'E' });
    expect(items().filter((i) => !i.checked).map((i) => i.name)).toEqual(['A', 'D', 'C', 'E']);
  });

  it('ignora reordenação com índices inválidos', () => {
    store().addItem(id, { name: 'A' });
    store().addItem(id, { name: 'B' });
    store().reorderItems(id, 0, 5);
    store().reorderItems(id, -1, 0);
    expect(items().map((i) => i.name)).toEqual(['A', 'B']);
  });

  it('altera o modo de ordenação da lista', () => {
    store().setSortMode(id, 'name');
    expect(store().lists[0].sortMode).toBe('name');
  });
});

describe('migração', () => {
  it('listas salvas na versão 1 passam para "Minha ordem"', () => {
    const migrate = useListsStore.persist.getOptions().migrate!;
    const migrated = migrate({ lists: [{ id: '1', name: 'X', items: [], sortMode: 'recent' }] }, 1) as { lists: { sortMode: string }[] };
    expect(migrated.lists[0].sortMode).toBe('manual');
  });
});
