# Gestão 2ª Cia — 18º BPM/I | PWA independente — usuário e senha

Cópia baseada no arquivo de 17/12/2026, 2CIA-novembro-atualizado.zip. Não altera nenhum
arquivo, domínio, usuário, regra, planilha, projeto ou registro do portal original.

## IMPORTANTE — não publique o ZIP completo

- **public/**: único diretório a publicar, em um repositório NOVO (por exemplo, `2cia-pwa`).
- **private-import/portal2cia/**: conteúdo interno, links, imagens e destaques. Enviar
  somente ao Cloud Storage protegido, nunca ao GitHub Pages.
- **firebase/**: modelos de regras para um projeto novo, e exemplo de CORS.
- **tools/**: prévia local e ferramentas administrativas. Nunca publicar no GitHub Pages.

O código original tinha usuários e senhas em texto claro no JavaScript, e auditoria
com envio sem autenticação para Google Sheets. A cópia remove esses mecanismos.
Dos 108 cadastros originais, 106 utilizam o próprio usuário como senha. Recomenda-se trocar essas senhas previsíveis, obrigatoriamente definir novas senhas fortes para administradores e corrigir o portal original
em uma etapa separada, autorizada pelo administrador. Não foi feita essa alteração.

## Prévia visual no computador (sem dados reais)

Instale Python 3, extraia o ZIP e execute na pasta extraída:

    python tools/preview.py

Abra **http://127.0.0.1:8765/?preview=1**. O botão de prévia exibe a cópia do
layout, galeria, destaques, cartões dos módulos e painel de auditoria vazio.
Os módulos não navegam na prévia, e não são feitos lançamentos externos.
O servidor só escuta o próprio computador. Não o exponha à rede.

## Preparação do Firebase — produção

1. Escolha um projeto Firebase autorizado. Recomenda-se um projeto separado para
   o PWA piloto, para não mudar nenhum dos sistemas existentes.
2. Registre um aplicativo Web e copie sua configuração pública para
   `public/firebase-config.js` (API key, authDomain, projectId, databaseURL,
   storageBucket, appId). Não inclua chaves de conta de serviço ou segredos.
3. Habilite Authentication > Email/password (somente senha, não login por link).
   Em Authentication > Settings > Authorized domains, autorize o hostname do
   novo endereço (ex.: SEU-USUARIO.github.io). Habilite proteção contra enumeração
   de e-mails e defina uma política de senhas compatível com o risco institucional.
   O policial digita somente o usuário conhecido e a senha. Internamente o
   Firebase recebe um identificador técnico usuario@portal2cia.invalid; o
   sufixo reservado não é uma caixa de e-mail. Recuperação de senha pelo
   administrador, não por envio de e-mail. Não há popup nem Google no PWA.
   O QAP permanece no endereço original, com seu login Google independente.
   Verifique o login real no Firebase antes de publicar.
4. Provisione Realtime Database e Cloud Storage. Confira exigências de
   faturamento, custos e aprovação institucional antes de ativar. Aplique os
   modelos de regras da pasta firebase **somente a um projeto novo**. Se
   reutilizar um projeto, incorpore os caminhos às regras existentes após
   revisão, sem substituir regras de outros sistemas. Verifique regras
   permissivas herdadas e permissões IAM; uma regra ampla pode anular a
   proteção esperada. Use o simulador/emulador para validar membros, admins,
   não autorizados e públicos.
5. No bucket privado, configure CORS para a origem HTTPS exata da publicação,
   ajustando `firebase/cors.example.json`. Em uma estação autorizada com gcloud:
   
       gcloud storage buckets update gs://SEU-BUCKET --cors-file=firebase/cors.example.json

6. Envie o conteúdo interno em `private-import/portal2cia` ao caminho
   `portal2cia/` do bucket privado — sem ACL pública e sem link público
   com token. O utilitário abaixo envia arquivos com Cache-Control privado/no-store.
   Nenhum arquivo protegido deve estar em public/. Os administradores podem
   manter os destaques, fotos e links atualizando apenas os arquivos privados.
7. Cadastre os usuários no Firebase Authentication, com os identificadores
   técnicos, e atribua `portal2ciaRole` pelo SDK Admin. O utilitário abaixo
   automatiza a criação de contas a partir de um arquivo privado preparado
   pelo administrador. A entrada permanece usuário e senha, sem Google no
   portal. O administrador pode escolher as senhas, mas não recomendamos
   reutilizar aquelas que já estavam expostas no código. O papel admin
   permite ler/exportar a auditoria; member não. Não há cadastro público
   nem lista de usuários/senhas no HTML.

### Ferramenta administrativa opcional

Em máquina de confiança, com Node.js e autorização do projeto, instale
`firebase-admin` a partir do npm na pasta tools (sem publicar as dependências).

    cd tools
    npm install firebase-admin
    gcloud auth application-default login --project SEU-PROJETO
    node admin.mjs upload SEU-PROJETO SEU-BUCKET
    node admin.mjs provision SEU-PROJETO CAMINHO/contas.private.json
    node admin.mjs reset-password SEU-PROJETO CAMINHO/redefinicoes.private.json
    node admin.mjs role SEU-PROJETO UID_DO_POLICIAL member
    node admin.mjs role SEU-PROJETO UID_DO_ADMIN admin
    node admin.mjs role SEU-PROJETO UID_DO_POLICIAL remove

Para preparar o arquivo de contas sem copiar as senhas antigas, execute na
pasta do projeto (ou ajuste os caminhos ao utilizar a pasta tools):

    python tools/listar-usuarios.py CAMINHO/2CIA-novembro-atualizado.zip CAMINHO/contas.private.json

Revise os perfis, defina novas senhas (ou selecione individualmente a transição),
e guarde o arquivo somente em máquina privada, fora do repositório. Consulte
tools/contas.exemplo.json para o formato. O comando provision cria os usuários
e as roles; não altera contas já existentes. Para nova senha de uma conta
já cadastrada, reset-password permite redefinição administrativa. Passe o
caminho do arquivo, nunca a senha na linha de comando. O script exige, para
conta admin nova ou redefinida, senha com 12 ou mais caracteres, diferente
do usuário. As contas comuns aceitam senhas que passem na política Firebase.
Não envie o arquivo de senhas ao GitHub nem ao chat; após uso, guarde-o ou
elimine-o conforme a política institucional.

A ferramenta preserva outras custom claims. Revogue a sessão/refresh tokens
ao remover acesso e considere a validade residual dos tokens já emitidos.
A configuração Firebase Web não substitui as regras. As permissões dos
sistemas apontados pelos links (planilhas, Drive, QAP etc.) continuam sendo
gerenciadas nos próprios serviços e **precisam ser verificadas separadamente**.

## Publicar em paralelo (GitHub Pages)

Crie um repositório diferente do atual; publique somente o conteúdo de public/
na raiz da branch escolhida (inclusive .nojekyll), ative Pages e mantenha HTTPS.
O manifest e o service worker usam caminhos relativos, de modo que o escopo
é a pasta do novo portal. O PWA não intercepta a navegação nem redirecionamentos.
Em nenhum momento é necessário editar ou sobrescrever o repositório original.

No iPhone, abra o novo endereço no Safari > Compartilhar > Adicionar à Tela
de Início. No Android, use a opção Instalar aplicativo do navegador quando
disponível. O teste real de login e instalação nos aparelhos ainda é necessário.

## Segurança e auditoria

- Apenas o brasão público, o ícone e o shell de login são publicados.
- A marcação do painel, fotos, nomes nos destaques e endereços dos módulos
  são baixados só após login por usuário e senha e verificação da autorização.
- O Firebase Storage é acessado por SDK com token de sessão (não URLs de
  download públicas/compartilháveis); fotos são mostradas via blob URLs
  revogados no logout.
- O service worker só armazena os três ícones. HTML, navegação, Firebase,
  conteúdo privado e auditoria não passam pelo cache do service worker.
  A sessão é em memória e o portal bloqueia acesso offline.
- Auditoria remota nova: registra login bem-sucedido e logout autenticados
  com UID, e-mail, papel e horário do servidor, sem migrar ou apagar o histórico
  do sistema antigo. O administrador vê os 1.000 registros mais recentes;
  exportação CSV/JSON; a remoção de registros foi desabilitada no cliente.
  Eventos de falha antes da autenticação não são enviados pelo cliente;
  uma trilha de segurança abrangente exige monitoramento no backend/serviço.
  Eventos enviados pelo cliente não garantem auditoria completa (ex.: navegador
  fechado abruptamente, conexão perdida ou cliente alterado); se for necessário
  registro forte, implemente também auditoria de servidor.
- O portal em GitHub Pages é apenas uma interface. As regras e autenticação
  do Firebase devem ser verificadas antes de dar acesso institucional.
- A configuração do Firebase não está preenchida; por padrão o acesso real
  fica desativado. Não use o modo prévia como ambiente de produção.

Referências técnicas:
- https://firebase.google.com/docs/auth/web/password-auth
- https://firebase.google.com/docs/auth/admin/manage-users
- https://firebase.google.com/docs/auth/admin/custom-claims
- https://firebase.google.com/docs/storage/web/download-files

## Validação desta entrega

Passaram os testes estáticos (manifesto e dimensões, separação dos arquivos,
contagem de módulos e fotos), a simulação do Service Worker e o teste HTTP do
servidor local. Os testes podem ser repetidos com `python tests/validate.py`
e `node tests/service-worker.cjs`. O navegador gráfico do ambiente de
preparação não estava disponível; a inspeção visual, login de usuário e senha real, as
regras no projeto Firebase escolhido e a instalação física em iPhone/Android
ainda precisam ser validados antes da publicação institucional.
