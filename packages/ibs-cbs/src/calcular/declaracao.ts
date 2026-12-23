/**
 * Declaração de Pagamento ao Fornecedor (`xDecPag`, NT 2025.002 v1.61, UB122a): a SEFAZ só aceita um destes dois textos,
 * com e sem acentuação. São os literais do leiauteNFe do PL_010i.
 */
export const DECLARACAO_DE_PAGAMENTO: { readonly comAcentos: string; readonly semAcentos: string } = {
  comAcentos:
    'Declaro, para fins de apropriação do crédito presumido solicitado, relativo à operação registrada no documento fiscal eletrônico: I - já ter efetuado o pagamento integral do valor da operação ao fornecedor, nos termos do art. 126, § 5º, II, da Lei Complementar nº 214, de 16 de janeiro de 2025; II - estar ciente de que a prestação de declaração falsa sujeita-me às penalidades administrativas e sanções penais previstas na legislação, sem prejuízo do estorno do crédito indevidamente apropriado com os acréscimos legais.',
  semAcentos:
    'Declaro, para fins de apropriacao do credito presumido solicitado, relativo a operacao registrada no documento fiscal eletronico: I - ja ter efetuado o pagamento integral do valor da operacao ao fornecedor, nos termos do art. 126, paragrafo 5o, II, da Lei Complementar no 214, de 16 de janeiro de 2025; II - estar ciente de que a prestacao de declaracao falsa sujeita-me as penalidades administrativas e sancoes penais previstas na legislacao, sem prejuizo do estorno do credito indevidamente apropriado com os acrescimos legais.',
};
