# `cadeia_servidor_nao_confiavel`: o certificado do servidor não fecha numa raiz confiável

O transporte não conseguiu validar a cadeia de certificados do servidor com o conjunto de confiança configurado. Por padrão, esse conjunto reúne as raízes confiáveis da runtime, os certificados da ICP-Brasil (Infraestrutura de Chaves Públicas Brasileira) incluídos no sinete e as raízes públicas complementares, que cobrem ACs públicas novas demais para estar na loja da runtime. A falha gera um `ErroTransporte` (`@sinete/transport`), que herda de `ErroSinete`, com `code: 'cadeia_servidor_nao_confiavel'`. Trate o erro pelo `code`, usando `ehErroSinete(e, 'cadeia_servidor_nao_confiavel')` de `@sinete/core`, nunca pela mensagem.

## Causa

O servidor da SEFAZ (Secretaria da Fazenda) pode ter trocado de autoridade certificadora (AC), e o conjunto de certificados ICP-Brasil da versão instalada de `@sinete/cert` pode estar desatualizado. O mesmo vale para uma AC pública com raiz de geração nova, que chega ao servidor antes de chegar à runtime: em dezembro de 2026 o `www.nfe.fazenda.gov.br` passou a usar a Root YR da Let's Encrypt, que o Node 22 não embarca. Outra possibilidade é um proxy corporativo interceptar a conexão TLS, o protocolo que protege a comunicação, usando uma AC ausente do conjunto de confiança do transporte. O código também abrange falhas como certificado do servidor expirado ou cadeia incompleta.

## Correção

Atualize os pacotes `@sinete/*`: o conjunto de certificados ICP-Brasil e as raízes públicas complementares são distribuídos e versionados no `@sinete/cert`. Com proxy corporativo, passe os certificados da AC dele em formato PEM, como uma lista de strings em `acsAdicionais` do transporte. No emissor, configure essa opção ao criar o transporte na função passada à opção `transporte`. No comando `doctor`, use `--ac <arquivo.pem>`. Com o `sinete-signer` (A3 ou identidade remota), as raízes vêm compiladas no binário: atualize o helper junto com os pacotes, ou passe a AC em `acsAdicionais` ao abrir a identidade (`abrirPkcs11` ou `abrirRemoto`), porque o `acsAdicionais` do `criarTransporte` não chega ao helper. Se o certificado do servidor estiver expirado ou a cadeia enviada estiver incompleta, a configuração precisa ser corrigida pelo responsável pelo servidor.

## Armadilha

Nunca desligue a verificação do certificado do servidor com `rejectUnauthorized: false`: o transporte do sinete não oferece essa opção. Sem essa verificação, um intermediário poderia se passar pelo servidor e receber o documento assinado e o certificado de cliente.
