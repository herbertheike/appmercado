import { guessCategory, normalize } from '../src/lib/categories';
import { buildSections, formatMoney, formatQuantity, getStats, parseNumber, parseQuickAdd, sortItems } from '../src/lib/listLogic';
import type { Item } from '../src/types';

const item = (over: Partial<Item>): Item => ({
  id: Math.random().toString(),
  name: 'X',
  quantity: 1,
  unit: 'un',
  category: 'outros',
  checked: false,
  createdAt: 0,
  ...over,
});

describe('guessCategory', () => {
  it.each([
    ['Arroz', 'mercearia'],
    ['Feijão preto', 'mercearia'],
    ['Leite', 'laticinios'],
    ['Leite condensado', 'mercearia'],
    ['Creme de leite', 'laticinios'],
    ['Peito de frango', 'acougue'],
    ['Peito de peru', 'laticinios'],
    ['Bananas', 'hortifruti'],
    ['Pão francês', 'padaria'],
    ['Pão de queijo', 'congelados'],
    ['Suco de laranja', 'bebidas'],
    ['Molho de tomate', 'mercearia'],
    ['Água sanitária', 'limpeza'],
    ['Água com gás', 'bebidas'],
    ['Papel higiênico', 'higiene'],
    ['Ração', 'pet'],
    ['Pilhas AA', 'outros'],
  ])('%s → %s', (name, expected) => {
    expect(guessCategory(name)).toBe(expected);
  });

  it('não confunde palavras parciais ("salsicha" não é "sal")', () => {
    expect(guessCategory('Salsicha')).not.toBe('mercearia');
  });

  it('normaliza acentos e espaços', () => {
    expect(normalize('  Açúcar   Refinado ')).toBe('acucar refinado');
  });
});

describe('ordenação e seções', () => {
  const items = [
    item({ name: 'Detergente', category: 'limpeza', createdAt: 3 }),
    item({ name: 'Banana', category: 'hortifruti', createdAt: 1 }),
    item({ name: 'Alface', category: 'hortifruti', createdAt: 2 }),
    item({ name: 'Arroz', category: 'mercearia', createdAt: 4, checked: true }),
  ];

  it('ordena por nome, manual e corredor', () => {
    expect(sortItems(items, 'name').map((i) => i.name)).toEqual(['Alface', 'Arroz', 'Banana', 'Detergente']);
    // manual: mantém a ordem da lista
    expect(sortItems(items, 'manual').map((i) => i.name)).toEqual(['Detergente', 'Banana', 'Alface', 'Arroz']);
    // corredor: agrupa, mas dentro do corredor mantém a ordem da lista (novos no fim)
    expect(sortItems(items, 'category').map((i) => i.name)).toEqual(['Banana', 'Alface', 'Arroz', 'Detergente']);
  });

  it('modo manual: uma seção "Para comprar" na ordem da lista + "No carrinho"', () => {
    const sections = buildSections({ items, sortMode: 'manual', hideChecked: false });
    expect(sections.map((s) => s.key)).toEqual(['pending', 'checked']);
    expect(sections[0].data.map((i) => i.name)).toEqual(['Detergente', 'Banana', 'Alface']);
  });

  it('agrupa pendentes por categoria e coloca comprados no fim', () => {
    const sections = buildSections({ items, sortMode: 'category', hideChecked: false });
    expect(sections.map((s) => s.key)).toEqual(['hortifruti', 'limpeza', 'checked']);
    expect(sections[0].data.map((i) => i.name)).toEqual(['Banana', 'Alface']);
    expect(sections[2].data.map((i) => i.name)).toEqual(['Arroz']);
  });

  it('oculta comprados quando hideChecked', () => {
    const sections = buildSections({ items, sortMode: 'name', hideChecked: true });
    expect(sections).toHaveLength(1);
    expect(sections[0].data.every((i) => !i.checked)).toBe(true);
  });

  it('filtra pela busca ignorando acentos', () => {
    const sections = buildSections({ items: [...items, item({ name: 'Maçã' })], sortMode: 'name', hideChecked: false }, 'maca');
    expect(sections.flatMap((s) => s.data).map((i) => i.name)).toEqual(['Maçã']);
  });
});

describe('estatísticas e formatação', () => {
  it('calcula progresso e totais', () => {
    const stats = getStats([
      item({ price: 5.5, quantity: 2, checked: true }),
      item({ price: 10, quantity: 1.5 }),
      item({}),
    ]);
    expect(stats).toEqual({ total: 3, checked: 1, progress: 1 / 3, estimatedTotal: 26, cartTotal: 11 });
  });

  it('lista vazia tem progresso 0', () => {
    expect(getStats([]).progress).toBe(0);
  });

  it('formata dinheiro e quantidade no padrão brasileiro', () => {
    expect(formatMoney(1234.5)).toBe('R$ 1.234,50');
    expect(formatQuantity(1.5)).toBe('1,5');
    expect(formatQuantity(2)).toBe('2');
  });

  it('interpreta números digitados', () => {
    expect(parseNumber('3,50')).toBe(3.5);
    expect(parseNumber('R$ 12.90')).toBe(12.9);
    expect(parseNumber('')).toBeUndefined();
    expect(parseNumber('abc')).toBeUndefined();
  });

  it('interpreta adição rápida "2 kg arroz"', () => {
    expect(parseQuickAdd('2 kg arroz')).toEqual({ name: 'arroz', quantity: 2, unit: 'kg' });
    expect(parseQuickAdd('3x pão')).toEqual({ name: 'pão', quantity: 3, unit: undefined });
    expect(parseQuickAdd('1,5 l leite')).toEqual({ name: 'leite', quantity: 1.5, unit: 'L' });
    expect(parseQuickAdd('Café')).toEqual({ name: 'Café' });
    expect(parseQuickAdd('7 grãos')).toEqual({ name: 'grãos', quantity: 7, unit: undefined });
  });
});
