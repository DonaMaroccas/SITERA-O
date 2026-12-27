# Mercado 2 Pets

Loja em React e TypeScript. O cliente escolhe itens, informa os dados, revisa o pedido e abre o WhatsApp. A venda é combinada na conversa. O pagamento e o envio da mensagem são manuais. A loja confirma o estoque diretamente no WhatsApp.

## Prévia e cadastro

A demonstração usa dados ilustrativos e começa sem número de WhatsApp. Em **Área do administrador → Entrar na demonstração**, edite os produtos locais. **Configurações** permite cadastrar o WhatsApp brasileiro com DDD, definir as promoções de sachês, exportar o catálogo em JSON e importar uma cópia. Sem telefone definido, o link permite escolher a conversa. A mensagem da prévia é marcada como teste.

Cada navegador tem seus próprios dados. Limpar o armazenamento ou abrir uma sessão privada pode fazer os cadastros sumirem. Exporte uma cópia antes de fechar uma sessão privada ou trocar de dispositivo. A importação solicita confirmação e substitui o catálogo e o telefone atuais.

O site monta o pedido e envia os itens para o WhatsApp. A equipe confirma a disponibilidade, os preços finais, o frete e o pagamento na conversa. O estoque permanece sob controle da equipe.

## Executar e testar

Use Node 22.14 ou mais recente, com npm. Execute na pasta que contém package.json.

```sh
npm ci
npm test
npm run dev
```

O servidor de desenvolvimento abre o modo de demonstração. Use o endereço indicado pelo Vite e acrescente `#admin` para entrar no painel. O comando `npm run build:demo` gera em `dist-demo` a versão estática para o caminho `/racoes/`. Essa versão roda sem senha e guarda o catálogo localmente.

## Publicar na Netlify

1. Descompacte o projeto e conecte a pasta do código a um projeto Netlify separado da Enfoque. Use o fluxo de build com Functions. O arquivo `netlify.toml` define o comando `npm run build`, a pasta `dist` e as funções em `netlify/functions`. Enviar só a pasta estática não instala o servidor.
2. Configure **ADMIN_USERNAME**, **ADMIN_PASSWORD** e **SESSION_SECRET** nas variáveis privadas das Functions. O usuário precisa ter pelo menos 3 caracteres, a senha pelo menos 8 e o segredo aleatório pelo menos 32. Não use o prefixo VITE_ nem salve esses valores no código. Sem configuração, a edição do catálogo compartilhado fica bloqueada.
3. Faça o deploy e abra `/#admin`. O login usa usuário e senha. O cookie de sessão expira em quatro horas. Confira o limite de tentativas na publicação da função de login. Trocar os segredos e publicar de novo invalida as sessões anteriores.
4. O catálogo compartilhado no Netlify Blobs começa vazio. Cadastre os produtos reais ou importe o JSON da prévia depois de revisar os dados. Configure o WhatsApp. Verifique a loja em outro navegador e teste uma mensagem antes de divulgar.
5. Substitua as imagens e valores ilustrativos. Revise a identidade provisória e a marcação `noindex,nofollow` em `index.html` caso queira aparecer em buscadores.

As fotos adicionadas pelo painel são convertidas em WebP no navegador. Na publicação Netlify, as imagens são armazenadas separadamente no Netlify Blobs e o catálogo guarda apenas a chave de cada foto. O upload e a remoção exigem sessão de administrador; a loja busca cada imagem quando necessário. O catálogo aceita até 5.000 itens e 5 MB, sem contar as imagens guardadas no store separado. Na demonstração local, as fotos continuam incorporadas no catálogo do navegador e entram no limite de 3 MB. Ao abrir o link, o WhatsApp recebe o texto e o navegador pode registrar a URL no histórico. Na demonstração, use dados fictícios.

## Componentes e validação

- `src/main.tsx` segue a estrutura da página inicial enviada, com busca, categorias, destaques, entrega e rodapé. Os componentes ausentes foram recriados.
- `src/Cart.tsx` controla o carrinho e a revisão. `src/catalog.ts` valida produtos, calcula promoções de sachês e monta a mensagem.
- `src/Admin.tsx` e `src/Editor.tsx` implementam o painel. `src/api.ts` separa os dados locais da API compartilhada.
- `tests/store.test.ts` verifica totais, retirada, entrega, login e persistência com o servidor local do Netlify Blobs. O teste usa credenciais aleatórias e armazenamento temporário.
- As fontes DM Sans e Nunito são servidas localmente. As licenças das fontes estão em `licenses`.


## Operação da loja

- **Produtos → Importar e exportar Excel** lê a primeira aba de arquivos XLSX de até 5 MB. Exporte o catálogo para atualizar por ID. Uma linha sem ID cria um item novo. Confira a simulação antes de confirmar. Uma coluna ausente mantém o valor anterior, enquanto uma célula vazia em coluna opcional pode limpar o valor. Preços são em reais. O arquivo não contém fotos, contas ou pedidos.
- **Configurações → Central de recursos** controla a vitrine, os destaques e os horários em Brasília. Marque os dias que abrem e informe um intervalo por dia. A loja aceita pedidos fora do horário. Fidelidade permanece inativa.
- **Minha conta** é opcional. A entrada rápida usa o telefone e o navegador reconhecido. Quem usa um aparelho compartilhado deve esquecer o acesso ao sair. Na demonstração os registros ficam no navegador. Na Netlify os clientes ficam em `clients`, separados do catálogo. Novas listas de recompra ficam apenas no navegador.
- **Instalar** funciona em navegadores compatíveis via HTTPS. O cache do aplicativo guarda recursos estáticos com nome versionado. A loja precisa de internet para conferir preços e enviar pedidos. O catálogo público salvo no navegador é revalidado por versão.

### Produtos e divulgação

- Em Produtos, escolha Artes promocionais para baixar o PNG do produto com a oferta ativa, se houver. O arquivo é gerado no navegador. Banners da loja usa o horário de Brasília.
- Interesse e avaliações reúne contagens acumuladas de interações e termos de busca, incluindo os sem resultado no catálogo. Os registros não medem vendas nem visitantes únicos. O painel exibe os 20 primeiros de cada lista. O armazenamento comporta 5 mil chaves de contagem e mil avaliações. Comentários só aparecem depois da aprovação.
- Em Medicamento, cadastre o tipo para habilitar o filtro da farmácia e anexe a bula pública do fabricante em PDF de até 4 MB. Desvincular remove a referência do produto e mantém o arquivo no armazenamento. A economia compara a caixa com a quantidade equivalente de unidades, incluindo promoções vigentes antes de cupons.
- O comparador usa o peso em g ou kg, o consumo diário informado e os campos Composição e Benefícios. Espécie e fase de vida são opcionais no perfil.
