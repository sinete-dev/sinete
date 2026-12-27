# @sinete/cli

## 0.2.5

### Patch Changes

- 362c743: **Mudança que pede atenção: evento que pode estar registrado sai `pendente`, e não `recusado`.** Vale para cancelamento da NF-e, da NFC-e, do MDF-e e da NFS-e, CC-e da NF-e e encerramento do MDF-e. A SEFAZ registrava o evento e respondia 999, ou o segundo pedido voltava com a duplicidade (573, 580 ou 631), e a consulta feita na hora ainda não mostrava o evento. O emissor dizia `recusado`. A nota ficava cancelada na SEFAZ e válida no seu sistema.
  
  | O pedido volta com | A consulta mostra | Antes | Agora |
  | --- | --- | --- | --- |
  | 999, 573, 580 (NF-e e NFC-e), 631 (MDF-e) | o documento autorizado sem o evento, ou ainda nem o documento (217) | `recusado` | `pendente`, com o código do pedido |
  | Sem resposta, 999 ou outra recusa do evento | não responde por falha de TLS ou de certificado (HTTP 403) | exceção do transporte | `pendente`, com a falha em `causa` |
  | Outra recusa do evento | o evento, registrado por um pedido anterior | `recusado` | `registrado`, com `recuperado: true` |
  | Qualquer recusa | recusada, com qualquer código | `recusado` | `pendente` |
  | Recusa do encerramento, fora o 999 | o MDF-e encerrado, sem o evento legível | `pendente` | `recusado`, com o 132: ele já está encerrado |
  | 108, 656, 678 e outras recusas do serviço | (não consulta) | `recusado` | `pendente` |
  | E0840 (NFS-e) | nem o cancelamento, nem outro evento que o impeça | `recusado` | `pendente` |
  | E0840 (NFS-e) | outro evento que impede o cancelamento, como a substituição | `recusado` | `recusado` |
  
  **O que fazer:**
  
  - **Chame de novo com os mesmos dados.** O evento não passa pelo store: a retomada não o procura, e nenhum alerta sai. Guarde o pedido e repita até vir `registrado` ou `recusado`. A repetição recupera o evento registrado (`recuperado: true`) ou o registra, se o primeiro pedido não valeu. Não há evento em dobro, e a CC-e usa o mesmo `nSeqEvento`.
  - **Se você trata esse `recusado` hoje:** o código 999 deixa de chegar por ali. Quem mostra erro ao usuário e libera a nota precisa tratar o `pendente` como cancelamento em andamento. Quem avança o `nSeqEvento` da CC-e depois do 999 deve parar de avançar.
  - **Cancelar sem `nProt` uma chave que não consta (217):** saía `recusado` e agora sai `pendente`, na NF-e, na NFC-e e no MDF-e. A consulta pode estar atrasada. Com o `nProt`, o pedido sai, e continua `pendente` se a consulta também não acha a chave.
  - **CC-e de nota autorizada na SVC.** A carta vai sempre à UF, e a consulta depois dela ia à SVC, que não a tem: a CC-e registrada voltava como recusa. `recuperarEventoRegistrado` agora pergunta à UF. No `consultar` do cliente, a opção é `naUf: true`.
  - **Um evento recusado faz uma consulta a mais.** O emissor não sabe se já houve um pedido antes, e procura o evento antes de dizer `recusado`. Se a consulta não responde ou é recusada, o desfecho é `pendente`.
  - **NFS-e:** antes de dizer `recusado`, o emissor confere se a Sefin acha a nota. A nota que ela não acha e a página de erro com 404 saem `pendente`. No `consultarEventos` e no `recuperarEventoRegistrado` do `@sinete/nfse`, a opção nova `ausenciaConfirmada` faz a página de erro com 404 lançar em vez de contar como "evento não registrado".
  - **Repetir nem sempre resolve.** O guia de cancelamento diz quando parar e levar o caso ao atendimento, e o caso que o emissor não distingue: a repetição recusada por outro motivo, com a consulta ainda atrasada.
  - **Cancelar um MDF-e encerrado, sem `nProt`:** saía `pendente` para sempre. O pedido agora sai, e a SEFAZ recusa (609).
  - **Confira os 999 antigos.** Um cancelamento, uma CC-e ou um encerramento que saiu `recusado` com 999 nas versões anteriores pode estar registrado. Consulte a chave.
- Updated dependencies [2aa87af]
- Updated dependencies [065f267]
- Updated dependencies [ed36047]
- Updated dependencies [4de919d]
- Updated dependencies [8e0d564]
- Updated dependencies [c87a9b7]
- Updated dependencies [290b6c0]
  - @sinete/core@0.4.0
  - @sinete/cert@0.3.1
  - @sinete/transport@0.5.0

## 0.2.4

### Patch Changes

- a593cbc: Raízes públicas complementares no conjunto de confiança TLS: a Root YR da geração Y da Let's Encrypt, que o Node 22 e o Ubuntu 22.04 ainda não embarcam. Desde dezembro de 2026 o `www.nfe.fazenda.gov.br` (recepção de eventos do Ambiente Nacional, onde vai a manifestação do destinatário) manda a cadeia YR2 sem a assinatura cruzada pela ISRG Root X1, e todo envio para ele falhava com `cadeia_servidor_nao_confiavel`. O `@sinete/cert` ganha `raizesPublicasComplementares()`, `pemTlsRaizesPublicas()` e `pemConfiancaTls()`, e o transporte de Node, Bun e Deno, o helper `sinete-signer` e o `doctor` passam a somar essas raízes.
- Updated dependencies [a593cbc]
  - @sinete/cert@0.3.0
  - @sinete/transport@0.4.1

## 0.2.3

### Patch Changes

- Updated dependencies [58a6c3d]
  - @sinete/transport@0.4.0

## 0.2.2

### Patch Changes

- Updated dependencies [4ba29b8]
- Updated dependencies [30d6381]
  - @sinete/cert@0.2.2
  - @sinete/transport@0.3.0

## 0.2.1

### Patch Changes

- 64b8d8a: **Atualize todos os `@sinete/*` juntos.** Nesta versão, parte dos pacotes sobe para 0.3.0 (`@sinete/core`, `@sinete/emissor`, `@sinete/mdfe`, `@sinete/nfe`, `@sinete/nfse`, `@sinete/rejeicoes` e o `sinete`) e o resto sobe em patch (0.2.1, e o `@sinete/ibs-cbs-dados` para a versão do mês), com faixas `^` entre si. Quem fixa versões exatas em `resolutions` (Yarn, Bun) ou `overrides` (npm, pnpm) precisa subir todos os `@sinete/*` na mesma mudança. Um pacote em 0.3.0 com outro preso numa versão anterior força uma combinação que nenhum deles declara: o `@sinete/nfe` 0.3.0 com o `@sinete/core` preso em 0.2.0 roda sem o que a 0.3.0 do core trouxe, ou o gerenciador instala duas cópias do core e o `instanceof` dos erros (`ErroDeValidacao`, `ErroSefaz`) falha entre elas. Quem usa só o `sinete` recebe as versões certas pelo guarda-chuva.
- Updated dependencies [5547ca1]
- Updated dependencies [64b8d8a]
  - @sinete/core@0.3.0
  - @sinete/cert@0.2.1
  - @sinete/transport@0.2.1

## 0.2.0

### Minor Changes

- 84080ad: Nomes da API pública em português (ADR 0015, fase 3). Sem aliases: quem usa a 0.1.x troca os nomes ao atualizar.
  
  Mudanças de comportamento:
  
  - Flags do `doctor`: `--allow-expired` → `--aceitar-vencido` e `--ca` → `--ac`. Os comandos `doctor` e `agents-md` ficam (nome próprio).
  - Saída JSON do `doctor`: `checks` → `verificacoes`, `status` → `situacao`, `message` → `mensagem`, `details` → `detalhes`, e as chaves dos detalhes em português (`diasRestantes`, `cadeia`, `situacao`, `vencidos`, `desvioSegundos`, `fonte`, `protocolo`, `cifra`, `certificadoDoCliente`, `statusHttp`). `notBefore` e `notAfter` ficam, como na RFC 5280.
  
  Nomes exportados:
  
  | Antigo | Novo |
  |---|---|
  | `upsertBloco` | `aplicarBloco` |
  | `upsertSkill` | `aplicarSkill` |
  | `CheckStatus` | `SituacaoDaVerificacao` |
  | `DoctorCheck` | `VerificacaoDoDoctor` |
  | `DoctorOptions` | `DoctorOpcoes` |
  | `DoctorReport` | `RelatorioDoDoctor` |
  | `formatCnpj` | `formatarCnpj` |
  | `maskCpf` | `mascararCpf` |
  | `maskCpfs` | `mascararCpfs` |
  | `parseHttpDate` | `lerDataHttp` |
  | `runDoctor` | `rodarDoctor` |
  | `openKeyStore` | `abrirCertificado` |
  | `CliIo` | `EntradaSaidaCli` |
  | `formatReport` | `formatarRelatorio` |
  
  Membros e parâmetros com nome:
  
  | Tipo | Antigo | Novo |
  |---|---|---|
  | `EntradaSaidaCli` | `out.line` | `saida.linha` |
  | `EntradaSaidaCli` | `err.line` | `erro.linha` |
  | `EntradaSaidaCli` | `promptPassword.question` | `pedirSenha.pergunta` |
  | `EntradaSaidaCli` | `readFile.path` | `lerArquivo.caminho` |
  | `EntradaSaidaCli` | `writeFile.path` | `gravarArquivo.caminho` |
  | `EntradaSaidaCli` | `writeFile.text` | `gravarArquivo.texto` |
  | `EntradaSaidaCli` | `doctor.options` | `doctor.opcoes` |
  | `VerificacaoDoDoctor` | `status` | `situacao` |
  | `VerificacaoDoDoctor` | `message` | `mensagem` |
  | `VerificacaoDoDoctor` | `details` | `detalhes` |
  | `DoctorOpcoes` | `password` | `senha` |
  | `DoctorOpcoes` | `extraChainPem` | `cadeiaAdicionalPem` |
  | `DoctorOpcoes` | `extraCaPem` | `acsAdicionaisPem` |
  | `DoctorOpcoes` | `allowExpired` | `aceitarVencido` |
  | `DoctorOpcoes` | `status` | `consultarStatus` |
  | `DoctorOpcoes` | `clockUrl` | `urlDoRelogio` |
  | `DoctorOpcoes` | `clock` | `relogio` |
  | `RelatorioDoDoctor` | `checks` | `verificacoes` |
  | `mascararCpfs` | `text` | `texto` |
  | `lerDataHttp` | `value` | `valor` |
  | `rodarDoctor` | `options` | `opcoes` |
  | `EntradaSaidaCli` | `out` | `saida` |
  | `EntradaSaidaCli` | `err` | `erro` |
  | `EntradaSaidaCli` | `promptPassword` | `pedirSenha` |
  | `EntradaSaidaCli` | `readFile` | `lerArquivo` |
  | `EntradaSaidaCli` | `writeFile` | `gravarArquivo` |
  | `formatarRelatorio` | `report` | `relatorio` |
- 2a46db6: Acompanham a fase 2 do ADR 0015 (`@sinete/cert`, `@sinete/transport`, runtime do `@sinete/schemas`, `@sinete/ibs-cbs-dados` e `@sinete/ibs-cbs` com nomes em português). Os tipos desses pacotes que estes recebem e devolvem mudam, e o código de quem os usa muda junto; a tabela completa está nos changesets de cada pacote da fase. Nomes destes pacotes que também mudam:
  
  | Onde aparece | Antigo | Novo |
  |---|---|---|
  | `CertificadoAberto` (`@sinete/emissor`) | `signer` | `assinador` |
  | `syntheticCertificate(...).tlsIdentity` (`@sinete/sefaz-sim`) | `{ kind: 'pem', certChain, key }` | `{ tipo: 'pem', cadeia, chave }`, a forma da `IdentidadeTls` |
  | `simTransport` (`@sinete/sefaz-sim`) | `runtime: 'custom'` | `runtime: 'personalizada'` |
- ae8ab90: Acompanham a fase 1 do ADR 0015 (`@sinete/core`, `@sinete/validators` e `@sinete/rejeicoes` com nomes em português). Nenhum nome próprio destes pacotes muda nesta fase, mas os tipos do core que eles recebem e devolvem mudam, e o código de quem os usa muda junto. Os mais visíveis:
  
  | Onde aparece | Antigo | Novo |
  |---|---|---|
  | desfecho dos clientes (`ResultadoSefaz`, antes `SefazOutcome`) | `status: 'authorized' \| 'rejected' \| 'denied' \| 'pending'` | `tipo: 'autorizado' \| 'recusado' \| 'denegado' \| 'pendente'` |
  | desfecho autorizado ou denegado | `value` | `valor` |
  | desfecho recusado | `hint` (`probableCause`, `suggestedFix`, `source`) | `dica` (`causaProvavel`, `comoCorrigir`, `fonte`) |
  | desfecho pendente | `ref`, `retryAfterMs` | `referencia`, `aguardarMs` |
  | erros (`ErroSinete`, antes `SineteError`) | `details`, `docs` | `detalhes`, `pagina` |
  | ocorrências (`Ocorrencia`, antes `ValidationIssue`) | `path`, `message` | `caminho`, `mensagem` |
  | `ErroDeValidacao` (antes `ValidationError`) | `issues` | `ocorrencias` |
  | assinador (`Assinador`, antes `Signer`) | `kind: 'data' \| 'digest'`, `sign`, `signDigestInfo`, `certificateDer` | `tipo: 'dados' \| 'digest'`, `assinar`, `assinarDigestInfo`, `certificadoDer` |
  | relógio (`Relogio`, antes `Clock`) | `now()` | `agora()` |
  | resultado local (`Resultado`, antes `Result`) | `value`, `error` | `valor`, `erro` |
  
  A tabela completa de cada pacote da fase está nos changesets do `@sinete/core`, do `@sinete/validators` e do `@sinete/rejeicoes`.

### Patch Changes

- Updated dependencies [2a46db6]
- Updated dependencies [ae8ab90]
- Updated dependencies [ae8ab90]
- Updated dependencies [2a46db6]
  - @sinete/cert@0.2.0
  - @sinete/core@0.2.0
  - @sinete/transport@0.2.0

## 0.1.0

### Minor Changes

- 515861a: `sinete agents-md`: faz upsert do bloco do sinete no `AGENTS.md` do projeto, entre `<!-- BEGIN:sinete-agent-rules -->` e `<!-- END:sinete-agent-rules -->`, sem tocar no resto, e cria o `CLAUDE.md` com `@AGENTS.md` se não existir. O bloco manda o agente de código ler a documentação embarcada da versão instalada, dá as regras que evitam nota duplicada e um índice curto dos pacotes. `CliIo` ganha `writeFile` opcional (sem ela, o `agents-md` sai com código 2); `upsertBloco` e `BLOCO_AGENTS` estão exportados.
- 515861a: Primeira versão do @sinete/cli com `sinete doctor`: abre o PFX (senha por variável de ambiente ou prompt sem eco), confere identidade, validade e cadeia ICP-Brasil, mede o relógio contra o `Date` do servidor e faz só o handshake TLS com o endpoint, com a consulta de status apenas sob `--status`. Nunca mostra material de chave.
- 515861a: `sinete agents-md` também instala a skill `sinete` (`SKILL.md` no formato Agent Skills) em `.claude/skills/sinete/` (Claude Code) e `.agents/skills/sinete/` (Codex e outras ferramentas do padrão), como complemento do bloco do `AGENTS.md`: a skill manda o agente ler a documentação embarcada da versão instalada, sem duplicá-la. O comando a atualiza a cada execução enquanto ela traz a linha `<!-- sinete-skill: ... -->`; um `SKILL.md` que já existe sem a linha é do projeto e é mantido. `--sem-skill` não instala nem atualiza; `--imprimir` segue só mostrando o bloco. `upsertSkill`, `SKILL_SINETE`, `DIRETORIOS_SKILL` e `MARCADOR_SKILL` estão exportados.

### Patch Changes

- 515861a: Documentação embarcada: a contingência automática no guia de contingência, na NFC-e, na retomada e no store SQL (tabela e métodos para o PostgreSQL), e uma regra nova no bloco do `AGENTS.md`. A NF-e só vai à SVC ativada pela SEFAZ de origem (107 no status da SVC), e a NFC-e off-line não depende de ativação.
- 515861a: A documentação embarcada acompanha a API nova do emissor: guia de como emitir por vários emitentes no mesmo servidor (certificado aberto, pool com `chave`, `aoDecidir` e `jaGuardado` por chamada, entrada preparada), os desfechos `ja-guardado`, `anterior` e `situacaoPosterior` na retomada e na explicação dos bytes, e o bloco do `AGENTS.md` com a entrada preparada e o `abrirCertificado`.
- 515861a: Documentação embarcada: guia "Como emitir NFC-e" (regras do modelo 65, QR Code versões 2 e 3, contingência off-line), a contingência com a NFC-e off-line e o bloco do `AGENTS.md` com a NFC-e e os nomes novos do `sinete/nfe`.
- Updated dependencies [515861a]
- Updated dependencies [515861a]
- Updated dependencies [515861a]
- Updated dependencies [515861a]
- Updated dependencies [515861a]
- Updated dependencies [515861a]
- Updated dependencies [515861a]
- Updated dependencies [515861a]
- Updated dependencies [515861a]
- Updated dependencies [515861a]
- Updated dependencies [515861a]
- Updated dependencies [515861a]
- Updated dependencies [515861a]
- Updated dependencies [515861a]
- Updated dependencies [515861a]
  - @sinete/cert@0.1.0
  - @sinete/transport@0.1.0
  - @sinete/core@0.1.0
