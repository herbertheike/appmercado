# Lista de Mercado 🛒

![Ícone do app](icon-preview.png)

App Android/iOS de lista de compras com tema escuro, feito com **Expo SDK 58 + React Native 0.88 + TypeScript**.

## Funcionalidades

- **Várias listas** — criar, renomear, escolher ícone e cor, duplicar, reordenar e excluir (toque longo ou ⋯ no cartão).
- **Adição rápida** — digite `2 kg arroz`, `3x pão`, `1,5 l leite`; quantidade e unidade são lidas do texto.
- **Categoria automática** — o produto vai para o corredor certo (Hortifrúti, Açougue, Laticínios, Mercearia, Bebidas, Limpeza…). Dá para trocar antes de adicionar ou ao editar.
- **Organização** — "Minha ordem" (padrão): arraste os itens pela alça ≡ ou com toque longo; itens novos entram sempre no fim. Também dá para ver por corredor (agrupado) ou A–Z; itens comprados descem para "No carrinho"; ocultar comprados; busca; desmarcar todos; remover comprados.
- **Itens** — quantidade com +/−, unidade, preço unitário, observação; produto repetido soma a quantidade em vez de duplicar.
- **Totais** — progresso da lista e valor no carrinho / total estimado.
- Tudo salvo no aparelho (AsyncStorage).

## Stack

Expo Router (rotas em `src/app`), Zustand + persist, react-native-reorderable-list (Reanimated + Gesture Handler), expo-haptics, Jest (jest-expo) + React Native Testing Library 14.

```
src/
  app/            telas (index = listas, list/[id] = itens)
  components/     UI (ItemRow, sheets de edição, chips, barra de progresso)
  lib/            lógica pura: categorias, ordenação, seções, totais, parsing
  store/          estado global persistido
__tests__/        testes de lógica, store e telas
```

## Comandos

```bash
npm install
npm test               # 49 testes
npm run lint
npm run typecheck
npx expo start         # desenvolvimento
```

### Ícone

Os ícones em `assets/` são gerados por código (carrinho azul com ✓ sobre fundo escuro):

```bash
python scripts/make_icon.py assets   # requer Pillow
```

### Gerar APK localmente

Requer JDK 17 e Android SDK (platform 37, build-tools 37, NDK 27.1, CMake 3.31.6).

```bash
npx expo prebuild --platform android
cd android && ./gradlew assembleRelease
# APK: android/app/build/outputs/apk/release/app-release.apk
```

**No Windows:**
- Compile a partir de um caminho curto (ex.: copie o projeto para `C:\am`): os caminhos da compilação C++ passam de 260 caracteres.
- O plugin `plugins/withCmakeVersion.js` fixa o CMake 3.31.6 (`sdkmanager "cmake;3.31.6"`), cujo ninja suporta caminhos longos.
- `android/local.properties` deve usar barras normais: `sdk.dir=C:/Android/Sdk`.
- Se o Gradle der `Unable to establish loopback connection`, defina `TEMP`/`TMP` para uma pasta simples (ex.: `C:\gtmp`) e `JAVA_TOOL_OPTIONS=-Djdk.net.unixdomain.tmpdir=C:\gtmp`.

O APK release é assinado com a chave de debug do template — serve para instalar e testar. Para publicar na Play Store, configure uma keystore própria (ou use `eas build`).
