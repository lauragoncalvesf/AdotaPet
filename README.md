# AdotaPet 🐾

Sistema acadêmico de adoção de animais — APS / UFERSA. Implementação baseada no protótipo visual, com perfis de adotante e administrador.

## Executar localmente

Requisitos: Node.js 24 e npm. No terminal, dentro da pasta AdotaPet:

```sh
npm ci
npm run build
npm run demo
```

Abra http://localhost:3001. O modo demo cria animais fictícios se o cadastro estiver vazio.

Administrador de demonstração: admin@adotapet.local / DemoAdmin123.
O adotante pode criar sua conta pela tela inicial.

Para desenvolvimento com recarregamento da interface: `npm run dev` (abra o endereço informado pelo Vite).
Para iniciar sem animais fictícios: `npm start`.
O SQLite é criado automaticamente em adotapet.sqlite. Não publique esse arquivo, nem use a senha de demonstração em produção. ADMIN_PASSWORD permite definir a senha inicial antes da primeira execução; DB_PATH permite escolher o banco.

## Funcionalidades

- Cadastro de adotantes e autenticação por perfil.
- Cadastro, consulta, atualização e exclusão de animais (administrador).
- Consulta de animais disponíveis e solicitação de adoção (adotante).
- Acompanhamento e cancelamento de solicitações.
- Avaliação, aprovação, rejeição e conclusão (administrador).
- Validação de disponibilidade, duplicidade, permissões e histórico.

## Arquitetura

- frontend/: React, TypeScript, Tailwind CSS.
- backend/src/domain.ts: entidades e estados.
- backend/src/repositories.ts: acesso e persistência SQLite.
- backend/src/services.ts: regras de negócio.
- backend/src/server.ts: API Express, controllers e autenticação.
- tests/: testes automatizados.

## Testes

```sh
npm test
```

Sete testes automatizados: criação, duplicidade, aprovação, conclusão, cancelamento, proteção de histórico e autenticação.

## Repositório

O projeto pode ser enviado ao GitHub após extrair o ZIP. Não inclua node_modules, banco local ou segredos. Adicione o relatório e diagramas Astah do trabalho, se necessário.
