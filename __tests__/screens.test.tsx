import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import ListScreen from '../src/app/list/[id]';
import ListsScreen from '../src/app/index';
import Layout from '../src/app/_layout';
import { useListsStore } from '../src/store/useListsStore';

const routes = {
  _layout: Layout,
  index: ListsScreen,
  'list/[id]': ListScreen,
};

beforeEach(() => {
  useListsStore.setState({ lists: [] });
});

describe('tela de listas', () => {
  it('mostra estado vazio e cria uma lista', async () => {
    await renderRouter(routes, { initialUrl: '/' });
    expect(await screen.findByText('Nenhuma lista ainda')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('new-list-fab'));
    await fireEvent.changeText(screen.getByTestId('list-name-input'), 'Compras do mês');
    await act(async () => {
      await fireEvent.press(screen.getByTestId('list-submit'));
    });

    expect(useListsStore.getState().lists).toHaveLength(1);
    expect(useListsStore.getState().lists[0].name).toBe('Compras do mês');
    expect(screen).toHavePathname(`/list/${useListsStore.getState().lists[0].id}`);
  });

  it('exibe várias listas com progresso', async () => {
    const s = useListsStore.getState();
    const a = s.createList('Feira');
    s.createList('Churrasco');
    s.addItem(a, { name: 'Banana' });
    s.addItem(a, { name: 'Alface' });
    s.toggleItem(a, useListsStore.getState().lists.find((l) => l.id === a)!.items[0].id);

    await renderRouter(routes, { initialUrl: '/' });
    expect(await screen.findByText('Feira')).toBeTruthy();
    expect(screen.getByText('Churrasco')).toBeTruthy();
    expect(screen.getByText(/1 de 2 itens/)).toBeTruthy();
  });
});

describe('tela da lista', () => {
  it('modo "Minha ordem": novos itens entram no fim e têm alça de arrastar', async () => {
    const id = useListsStore.getState().createList('Mês');
    await renderRouter(routes, { initialUrl: `/list/${id}` });

    const input = await screen.findByTestId('add-input');
    for (const text of ['2 kg arroz', 'Banana', 'Detergente']) {
      await fireEvent.changeText(input, text);
      await fireEvent(input, 'submitEditing');
    }

    expect(screen.getByText(/Para comprar/)).toBeTruthy();
    expect(screen.getByText(/2 kg/)).toBeTruthy();
    const names = screen.getAllByTestId(/^edit-/).map((el) => el.props.testID);
    expect(names).toEqual(['edit-Arroz', 'edit-Banana', 'edit-Detergente']);
    expect(screen.getByTestId('drag-Banana')).toBeTruthy();

    // reordenar (o que o arrasto dispara) reflete na tela
    await act(async () => useListsStore.getState().reorderItems(id, 2, 0));
    expect(screen.getAllByTestId(/^edit-/).map((el) => el.props.testID)).toEqual(['edit-Detergente', 'edit-Arroz', 'edit-Banana']);

    await fireEvent.press(screen.getByTestId('toggle-Banana'));
    expect(screen.getByText(/No carrinho/)).toBeTruthy();
    expect(screen.queryByTestId('drag-Banana')).toBeNull();
    expect(screen.getByTestId('progress-text')).toHaveTextContent('1/3 no carrinho');
  });

  it('modo "Por corredor": agrupa por categoria e não mostra alça', async () => {
    const s = useListsStore.getState();
    const id = s.createList('Mês');
    s.addItem(id, { name: 'Arroz' });
    s.addItem(id, { name: 'Banana' });
    await renderRouter(routes, { initialUrl: `/list/${id}` });

    await fireEvent.press(await screen.findByText(/Por corredor/));
    expect(useListsStore.getState().lists[0].sortMode).toBe('category');
    expect(screen.getByText(/Hortifrúti/)).toBeTruthy();
    expect(screen.getByText(/Mercearia/)).toBeTruthy();
    expect(screen.queryByTestId('drag-Arroz')).toBeNull();
  });

  it('edita item: preço aparece no total', async () => {
    const s = useListsStore.getState();
    const id = s.createList('Mês');
    s.addItem(id, { name: 'Café', quantity: 2 });
    await renderRouter(routes, { initialUrl: `/list/${id}` });

    await fireEvent.press(await screen.findByTestId('edit-Café'));
    await fireEvent.changeText(screen.getByTestId('edit-price'), '18,90');
    await fireEvent.press(screen.getByTestId('edit-save'));

    expect(useListsStore.getState().lists[0].items[0].price).toBe(18.9);
    expect(screen.getAllByText(/R\$ 37,80/).length).toBeGreaterThan(0);
  });

  it('mostra mensagem para lista inexistente', async () => {
    await renderRouter(routes, { initialUrl: '/list/nao-existe' });
    expect(await screen.findByText('Lista não encontrada.')).toBeTruthy();
  });
});
