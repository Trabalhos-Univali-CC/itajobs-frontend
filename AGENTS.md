# Convenções do projeto

## Terminal

Antes de executar comandos, leia `C:/Users/Titus/.agents/skills/rtk/SKILL.md`. Encaminhe cada comando explicitamente pelo RTK: use o subcomando especializado quando existir e `rtk proxy <programa> <argumentos>` nos demais casos.

## Padrão visual

- Use o editor de currículo como referência para telas semelhantes de edição. Reaproveite os componentes existentes antes de criar outro layout ou variante visual.
- Os editores de perfil usam `ProfileEditorLayout`. No currículo, o formulário fica à esquerda, a prévia à direita e o botão **Salvar dados** acima da prévia no desktop e fixo na parte inferior no mobile. Em **Minha empresa**, a pedido do usuário, não há prévia: o formulário ocupa a largura disponível e o botão fica no topo em todos os tamanhos de tela. Erros e confirmação de salvamento ficam nesse mesmo componente.
- Nos formulários de vaga, as ações **Salvar alterações/Publicar vaga** e **Voltar ao painel** ficam logo acima da prévia. O botão de envio deve continuar associado ao formulário para preservar a validação dos campos.
- Cards de edição usam `EditorSection`, com os mesmos espaçamentos, título, descrição e ícone. Pré-visualizações usam `EditorPreview`, com a tipografia e os títulos de seção compartilhados.
- Fotos, logos, banners e galerias usam `ImagePicker`. O enquadramento usa `ImageCropDialog`. Diferenças de proporção pertencem ao tipo de imagem; não crie outro fluxo de seleção, recorte ou botões para cada funcionalidade.
- Use `Input`, `TextareaField`, `Button`, `SubmitButton` e os componentes de `src/components/ui`. Evite repetir estilos de controles e cabeçalhos nos componentes das funcionalidades.
- Ações de exclusão e limpeza usam `DangerZone` e `ConfirmationDialog`, seguindo a mesma zona vermelha no perfil, currículo e vagas.
- Alterações nos perfis permanecem no rascunho até salvar. Preserve a recuperação de textos e imagens, o tratamento de falhas e a limpeza do rascunho após o salvamento.
- Quando um padrão compartilhado precisar mudar, atualize o componente comum e confira os editores que o utilizam, em vez de acrescentar uma versão visual diferente em uma página.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
