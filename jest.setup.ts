import 'react-native-gesture-handler/jestSetup';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

jest.mock('expo-haptics', () => ({
  selectionAsync: jest.fn(() => Promise.resolve()),
  impactAsync: jest.fn(() => Promise.resolve()),
  ImpactFeedbackStyle: { Light: 'light', Medium: 'medium', Heavy: 'heavy' },
}));

// O arrasto real depende de gestos nativos (Reanimated/Gesture Handler), que não rodam no Jest.
// Aqui a lista vira uma FlatList comum com a mesma API; a reordenação é testada no store.
jest.mock('react-native-reorderable-list', () => {
  const React = require('react');
  const { FlatList } = require('react-native');
  const ReorderableList = ({ onReorder: _onReorder, ...props }: Record<string, unknown>) =>
    React.createElement(FlatList, { ...props, testID: 'reorderable-list' });
  return {
    __esModule: true,
    default: ReorderableList,
    useReorderableDrag: () => () => {},
    useIsActive: () => false,
    reorderItems: <T,>(data: T[], from: number, to: number) => {
      const copy = [...data];
      copy.splice(to, 0, copy.splice(from, 1)[0]);
      return copy;
    },
  };
});
