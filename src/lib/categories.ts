import type { CategoryId } from '../types';

export interface Category {
  id: CategoryId;
  label: string;
  emoji: string;
  color: string;
  /** Ordem do corredor no mercado (menor = aparece antes). */
  order: number;
  keywords: string[];
}

export const CATEGORIES: Category[] = [
  {
    id: 'hortifruti',
    label: 'Hortifrúti',
    emoji: '🥬',
    color: '#4ADE80',
    order: 1,
    keywords: [
      'alface', 'tomate', 'cebola', 'alho', 'batata', 'cenoura', 'banana', 'maca', 'laranja',
      'limao', 'uva', 'mamao', 'melancia', 'abacaxi', 'manga', 'pera', 'morango', 'couve',
      'brocolis', 'pepino', 'pimentao', 'abobrinha', 'abobora', 'mandioca', 'aipim', 'beterraba',
      'cheiro verde', 'salsa', 'cebolinha', 'rucula', 'repolho', 'chuchu', 'fruta', 'verdura',
      'legume', 'abacate', 'kiwi', 'goiaba', 'maracuja', 'coentro', 'espinafre', 'ovo', 'ovos',
    ],
  },
  {
    id: 'acougue',
    label: 'Açougue e Peixaria',
    emoji: '🥩',
    color: '#F87171',
    order: 2,
    keywords: [
      'carne', 'frango', 'peito', 'coxa', 'sobrecoxa', 'file', 'picanha', 'alcatra', 'patinho',
      'acem', 'costela', 'linguica', 'bacon', 'peixe', 'tilapia', 'salmao', 'camarao', 'porco',
      'lombo', 'bisteca', 'moida', 'musculo', 'cupim', 'maminha', 'fraldinha', 'calabresa',
    ],
  },
  {
    id: 'laticinios',
    label: 'Frios e Laticínios',
    emoji: '🧀',
    color: '#FDE047',
    order: 3,
    keywords: [
      'leite', 'queijo', 'mussarela', 'presunto', 'iogurte', 'manteiga', 'margarina', 'requeijao',
      'creme de leite', 'nata', 'peito de peru', 'salame', 'mortadela', 'ricota', 'parmesao',
      'coalhada', 'cream cheese',
    ],
  },
  {
    id: 'padaria',
    label: 'Padaria',
    emoji: '🥖',
    color: '#FBBF24',
    order: 4,
    keywords: ['pao', 'bisnaguinha', 'bolo', 'torrada', 'croissant', 'rosca', 'sonho', 'baguete'],
  },
  {
    id: 'mercearia',
    label: 'Mercearia',
    emoji: '🥫',
    color: '#FB923C',
    order: 5,
    keywords: [
      'arroz', 'feijao', 'macarrao', 'acucar', 'sal', 'oleo', 'azeite', 'farinha', 'cafe', 'molho',
      'extrato', 'milho', 'ervilha', 'atum', 'sardinha', 'biscoito', 'bolacha', 'chocolate',
      'achocolatado', 'aveia', 'granola', 'cereal', 'tempero', 'vinagre', 'maionese', 'ketchup',
      'mostarda', 'fuba', 'lentilha', 'grao de bico', 'gelatina', 'leite condensado', 'pipoca',
      'salgadinho', 'mel', 'geleia', 'farofa', 'cha',
    ],
  },
  {
    id: 'bebidas',
    label: 'Bebidas',
    emoji: '🥤',
    color: '#60A5FA',
    order: 6,
    keywords: [
      'agua', 'refrigerante', 'suco', 'cerveja', 'vinho', 'refri', 'coca', 'guarana', 'energetico',
      'isotonico', 'cachaca', 'vodka', 'whisky', 'agua de coco', 'kombucha',
    ],
  },
  {
    id: 'congelados',
    label: 'Congelados',
    emoji: '🧊',
    color: '#67E8F9',
    order: 7,
    keywords: ['sorvete', 'pizza', 'lasanha', 'nuggets', 'hamburguer', 'congelado', 'gelo', 'polpa', 'batata frita', 'pao de queijo'],
  },
  {
    id: 'limpeza',
    label: 'Limpeza',
    emoji: '🧽',
    color: '#A78BFA',
    order: 8,
    keywords: [
      'detergente', 'sabao', 'amaciante', 'agua sanitaria', 'desinfetante', 'esponja', 'alcool',
      'multiuso', 'saco de lixo', 'vassoura', 'rodo', 'pano', 'lustra moveis', 'limpador', 'cloro',
      'papel toalha', 'guardanapo', 'papel aluminio', 'filme plastico',
    ],
  },
  {
    id: 'higiene',
    label: 'Higiene e Beleza',
    emoji: '🧴',
    color: '#F472B6',
    order: 9,
    keywords: [
      'shampoo', 'condicionador', 'sabonete', 'pasta de dente', 'creme dental', 'escova', 'fio dental',
      'desodorante', 'papel higienico', 'absorvente', 'fralda', 'barbeador', 'algodao', 'cotonete',
      'hidratante', 'protetor solar', 'enxaguante',
    ],
  },
  {
    id: 'pet',
    label: 'Pet',
    emoji: '🐾',
    color: '#2DD4BF',
    order: 10,
    keywords: ['racao', 'areia', 'petisco', 'sache'],
  },
  {
    id: 'outros',
    label: 'Outros',
    emoji: '🛒',
    color: '#94A3B8',
    order: 11,
    keywords: [],
  },
];

const BY_ID = new Map(CATEGORIES.map((c) => [c.id, c]));

export function getCategory(id: CategoryId): Category {
  return BY_ID.get(id) ?? BY_ID.get('outros')!;
}

/** Remove acentos e normaliza para comparação. */
export function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Sugere uma categoria a partir do nome do produto.
 * A palavra que aparece primeiro no nome vence ("suco de laranja" → bebidas);
 * em empate, a mais longa ("leite condensado" vence "leite").
 */
export function guessCategory(name: string): CategoryId {
  const text = ` ${normalize(name)} `;
  let best: { id: CategoryId; pos: number; len: number } | null = null;
  for (const cat of CATEGORIES) {
    for (const kw of cat.keywords) {
      const re = new RegExp(`[^a-z]${kw.replace(/ /g, '\\s')}s?(?=[^a-z])`);
      const m = re.exec(text);
      if (!m) continue;
      const pos = m.index;
      if (!best || pos < best.pos || (pos === best.pos && kw.length > best.len)) {
        best = { id: cat.id, pos, len: kw.length };
      }
    }
  }
  return best?.id ?? 'outros';
}
