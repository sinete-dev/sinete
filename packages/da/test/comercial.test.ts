/**
 * Valores comerciais do DANFE, com IBS, CBS e IS incluídos (NT 2026.010 v1.10, 4.8 a 4.13; Manual do DANFE NFC-e 6.1), e
 * monofasia e Imposto Seletivo por unidade de medida no item (4.4 e 4.5).
 */
import { describe, expect, test } from 'bun:test';
import { valoresComerciais } from '../src/comercial.ts';
import { readNota } from '../src/input/nfe.ts';
import type { Documento } from '../src/model.ts';
import { danfe } from '../src/nfe.ts';
import { nfeXml } from './fixtures.ts';

const texts = (doc: Documento): string =>
  doc.paginas
    .flatMap((p) => p.ops.flatMap((o) => (o.t === 'texto' ? [o.s] : [])))
    .join(' ')
    .replaceAll('\u00a0', ' ');

/** Valor impresso ao lado do rótulo na bobina, onde os dois são textos separados. */
const valorDe = (doc: Documento, rotulo: string): string | undefined => {
  const s = doc.paginas.flatMap((p) => p.ops.flatMap((o) => (o.t === 'texto' ? [o.s] : [])));
  return s[s.indexOf(rotulo) + 1];
};

/** Produto com frete, seguro e outras despesas e sem o desconto, que é a base do tributo. */
const liquido = (it: ItemTeste): string => {
  const v = (tag: string): number => Number(new RegExp(`<${tag}>([^<]*)`).exec(it.extras ?? '')?.[1] ?? 0);
  return (Number(it.vProd) + v('vFrete') + v('vSeg') + v('vOutro') - v('vDesc')).toFixed(2);
};

interface ItemTeste {
  readonly qCom?: string;
  readonly vUnCom?: string;
  readonly vProd: string;
  readonly extras?: string;
  /** Padrão: o valor líquido do item, com frete, seguro e outras despesas e sem o desconto. */
  readonly vBC?: string;
  readonly vIBS?: string;
  readonly vCBS?: string;
  readonly vIS?: string;
  readonly pIS?: string;
  readonly adRemIS?: string;
  readonly qTrib?: string;
  readonly mono?: string;
}

/** Nota sintética de `itens`, com o `vNF` e o `vNFTot` dados; os totais do ICMSTot são os do teste. */
function xmlDe(
  itens: readonly ItemTeste[],
  tot: Readonly<Record<string, string>>,
  vNFTot: string | undefined,
  mod: '55' | '65' = '55',
): string {
  const partes = nfeXml({ name: 'c', items: itens.length, ibscbs: true, mod }).split('<det ');
  const xml = partes
    .map((p, i) => {
      const it = itens[i - 1];
      if (it === undefined) return p;
      const g = it.mono
        ? it.mono
        : `<gIBSCBS><vBC>${it.vBC ?? liquido(it)}</vBC><gIBSUF><pIBSUF>0.05</pIBSUF><vIBSUF>${it.vIBS ?? '0.00'}</vIBSUF></gIBSUF><gIBSMun><pIBSMun>0.05</pIBSMun><vIBSMun>0.00</vIBSMun></gIBSMun><vIBS>${it.vIBS ?? '0.00'}</vIBS><gCBS><pCBS>10.40</pCBS><vCBS>${it.vCBS ?? '0.00'}</vCBS></gCBS></gIBSCBS>`;
      const is = it.vIS
        ? `<IS><CSTIS>000</CSTIS><cClassTribIS>000001</cClassTribIS><vBCIS>${it.vBC ?? liquido(it)}</vBCIS><pIS>${it.pIS ?? '2.5000'}</pIS><adRemIS>${it.adRemIS ?? '0.1500'}</adRemIS><uTrib>LT</uTrib><qTrib>${it.qTrib ?? '10.0000'}</qTrib><vIS>${it.vIS}</vIS></IS>`
        : '';
      return p
        .replace(/<qCom>[^<]*/, `<qCom>${it.qCom ?? '1.0000'}`)
        .replace(/<vUnCom>[^<]*/, (x) => (it.vUnCom ? `<vUnCom>${it.vUnCom}` : x))
        .replace(/<vProd>[^<]*/, `<vProd>${it.vProd}`)
        .replace('<indTot>', `${it.extras ?? ''}<indTot>`)
        .replace(/<IBSCBS>.*?<\/IBSCBS>/, `${is}<IBSCBS><CST>000</CST><cClassTrib>000001</cClassTrib>${g}</IBSCBS>`);
    })
    .join('<det ');
  return Object.entries(tot)
    .reduce((x, [k, v]) => {
      const i = x.indexOf('<ICMSTot>');
      return x.slice(0, i) + x.slice(i).replace(new RegExp(`<${k}>[^<]*`), `<${k}>${v}`);
    }, xml)
    .replace(/<vNFTot>.*?<\/vNFTot>/, vNFTot === undefined ? '' : `<vNFTot>${vNFTot}</vNFTot>`);
}

const de = (xml: string) => valoresComerciais(readNota(xml));

describe('valores comerciais', () => {
  test('internação da Zona Franca (nDPI): o II fora do total da nota não impede de derivar os valores', () => {
    const comII = (vIITotal: string, vNF: string, vNFTot: string, tributo = { vIBS: '1.00', vCBS: '104.00' }) =>
      de(
        xmlDe(
          [{ vProd: '1000.00', vUnCom: '1000.00', ...tributo }],
          { vProd: '1000.00', vII: vIITotal, vNF },
          vNFTot,
        ).replace(
          '<IBSCBS>',
          '<II><vBC>1000.00</vBC><vDespAdu>0.00</vDespAdu><vII>30.00</vII><vIOF>0.00</vIOF></II><IBSCBS>',
        ),
      );
    // vII total zero (W11-10): o vNFTot leva o II do item, e o vNF não.
    expect(comII('0.00', '1000.00', '1135.00')).toMatchObject({
      itens: [{ vProd: '1105.00', vUnCom: '1105.00' }],
      tot: { vProd: '1105.00' },
      total: '1135.00',
      tributosNoTotal: 'todos',
    });
    // Importação comum: o II está nos dois totais, e nada muda.
    expect(comII('30.00', '1030.00', '1135.00').tot.vProd).toBe('1105.00');
    // Sem tributo no total, a diferença é só o II, e os valores saem como no XML.
    const semSoma = comII('0.00', '1000.00', '1030.00');
    expect([semSoma.tot.vProd, semSoma.tributosNoTotal]).toEqual(['1000.00', undefined]);
  });

  test('tributo sobre o valor cheio de um item quase gratuito vai todo no produto, e o desconto fica como no XML', () => {
    const v = de(
      xmlDe(
        [{ vProd: '100.00', extras: '<vDesc>99.99</vDesc>', vBC: '100.00', vIBS: '0.05', vCBS: '10.40' }],
        { vProd: '100.00', vDesc: '99.99', vNF: '0.01' },
        '10.46',
      ),
    );
    expect(v.itens[0]).toMatchObject({ vProd: '110.45', vDesc: '99.99' });
    expect(v.tot).toMatchObject({ vProd: '110.45', vDesc: '99.99' });
    expect(v.total).toBe('10.46');
  });

  test('monofásico ad valorem sobre o valor cheio: o desconto também fica como no XML', () => {
    const mono =
      '<gIBSCBSMono><gIBSMonoAdValorem><gMonoPadrao><vBCMono>100.00</vBCMono><pAliqMonoUF>1.0000</pAliqMonoUF><vIBSMonoUF>1.00</vIBSMonoUF><pAliqMonoMun>0.5000</pAliqMonoMun><vIBSMonoMun>0.50</vIBSMonoMun><vIBSMono>1.50</vIBSMono></gMonoPadrao></gIBSMonoAdValorem>' +
      '<vTotIBSMonoItem>1.50</vTotIBSMonoItem></gIBSCBSMono>';
    const v = de(
      xmlDe(
        [{ vProd: '100.00', extras: '<vDesc>99.99</vDesc>', mono }],
        { vProd: '100.00', vDesc: '99.99', vNF: '0.01' },
        '1.51',
      ),
    );
    expect(v.itens[0]).toMatchObject({ vProd: '101.50', vDesc: '99.99' });
  });

  test('tributo sobre o valor cheio: o desconto não leva tributo, qualquer que seja o tamanho dele', () => {
    // 100,00 tributados sem abater o desconto: 0,05 de IBS e 10,40 de CBS.
    for (const [vDesc, vNF, vNFTot] of [
      ['99.99', '0.01', '10.46'],
      ['89.00', '11.00', '21.45'],
      ['10.00', '90.00', '100.45'],
    ] as const) {
      const item = {
        vUnCom: '100.00',
        vProd: '100.00',
        vBC: '100.00',
        extras: `<vDesc>${vDesc}</vDesc>`,
        vIBS: '0.05',
        vCBS: '10.40',
      };
      const c = de(xmlDe([item], { vProd: '100.00', vDesc, vNF }, vNFTot));
      expect(c.itens[0]).toMatchObject({ vUnCom: '110.45', vProd: '110.45', vDesc });
    }
  });

  test('base sem o ICMS e com o II: o desconto abatido ou não se reconhece nos dois casos', () => {
    // 100,00 com 10,00 de desconto e 18,00 de ICMS. Base 82,00: cheio menos o ICMS. Base 72,00: abateu também o desconto.
    const icms = (xml: string) => xml.replace(/<vICMS>[^<]*/, '<vICMS>18.00');
    const item = { vUnCom: '100.00', vProd: '100.00', extras: '<vDesc>10.00</vDesc>' };
    const tot = { vProd: '100.00', vDesc: '10.00', vNF: '90.00' };
    const cheio = de(icms(xmlDe([{ ...item, vBC: '82.00', vCBS: '8.53' }], tot, '98.53')));
    expect(cheio.itens[0]).toMatchObject({ vProd: '108.53', vDesc: '10.00' });
    const abatido = de(icms(xmlDe([{ ...item, vBC: '72.00', vCBS: '7.49' }], tot, '97.49')));
    expect(abatido.itens[0]).toMatchObject({ vProd: '108.32', vDesc: '10.83' });
    // Importação: 1.000,00 com 100,00 de desconto e 144,00 de II, base 1.044,00.
    const imp = {
      vUnCom: '1000.00',
      vProd: '1000.00',
      extras: '<vDesc>100.00</vDesc>',
      vBC: '1044.00',
      vCBS: '108.58',
    };
    const xml = xmlDe([imp], { vProd: '1000.00', vDesc: '100.00', vII: '144.00', vNF: '1044.00' }, '1152.58');
    const ii = '<II><vBC>1000.00</vBC><vDespAdu>0.00</vDespAdu><vII>144.00</vII><vIOF>0.00</vIOF></II>';
    const importado = de(xml.replace('</ICMS>', `</ICMS>${ii}`));
    expect(importado.itens[0]).toMatchObject({ vProd: '1120.64', vDesc: '112.06' });
  });

  test('IS por unidade com o pIS zerado: a base dele não diz se o desconto foi abatido', () => {
    const item = { vProd: '100.00', vBC: '81.50', extras: '<vDesc>20.00</vDesc>', vCBS: '8.52', vIS: '1.50' };
    const xml = xmlDe([item], { vProd: '100.00', vDesc: '20.00', vNF: '80.00' }, '90.02').replace(
      '<vBCIS>81.50</vBCIS><pIS>2.5000</pIS>',
      '<vBCIS>100.00</vBCIS><pIS>0.0000</pIS>',
    );
    expect(de(xml).itens[0]).toMatchObject({ vProd: '112.15', vDesc: '22.13' });
  });

  test('alíquota alta sobre o próprio valor líquido continua proporcional', () => {
    // IS de 150% sobre 110,00 de produto e frete, com 10,00 de desconto já abatidos.
    const item = {
      vUnCom: '110.00',
      vProd: '110.00',
      extras: '<vFrete>10.00</vFrete><vDesc>10.00</vDesc>',
      vIS: '165.00',
    };
    const xml = xmlDe([item], { vProd: '110.00', vFrete: '10.00', vDesc: '10.00', vNF: '110.00' }, '275.00').replace(
      /<vBCIS>[^<]*<\/vBCIS><pIS>2.5000<\/pIS><adRemIS>.*?<\/qTrib>/,
      '<vBCIS>110.00</vBCIS><pIS>150.0000</pIS>',
    );
    expect(de(xml).itens[0]).toMatchObject({ vProd: '275.00', vFrete: '25.00', vDesc: '25.00' });
  });

  test('FCP, partilha do destino e ISS fora da base: o desconto não abatido se reconhece', () => {
    // 100,00 com 10,00 de desconto, 18,00 de ICMS e 2,00 de FCP: base de 80,00 sobre o cheio, de 70,00 sobre o líquido.
    const tot = { vProd: '100.00', vDesc: '10.00', vNF: '90.00' };
    const item = { vUnCom: '100.00', vProd: '100.00', extras: '<vDesc>10.00</vDesc>' };
    const casos = [
      (x: string) => x.replace(/<vICMS>[^<]*<\/vICMS>/, '<vICMS>18.00</vICMS><pFCP>2.00</pFCP><vFCP>2.00</vFCP>'),
      (x: string) =>
        x
          .replace(/<vICMS>[^<]*/, '<vICMS>12.00')
          .replace(
            '</ICMS>',
            '</ICMS><ICMSUFDest><vFCPUFDest>2.00</vFCPUFDest><vICMSUFDest>6.00</vICMSUFDest></ICMSUFDest>',
          ),
      (x: string) => x.replace(/<ICMS>.*?<\/ICMS>/, '<ISSQN><vISSQN>20.00</vISSQN></ISSQN>'),
    ];
    for (const muda of casos) {
      const cheio = de(muda(xmlDe([{ ...item, vBC: '80.00', vCBS: '8.32' }], tot, '98.32')));
      expect(cheio.itens[0]).toMatchObject({ vProd: '108.32', vDesc: '10.00' });
      const abatido = de(muda(xmlDe([{ ...item, vBC: '70.00', vCBS: '7.28' }], tot, '97.28')));
      expect(abatido.itens[0]).toMatchObject({ vProd: '108.09', vDesc: '10.81' });
    }
  });

  test('quantidade fracionada quase gratuita: o unitário sai do vUnCom', () => {
    // 0,150 a 36,2064 (39,99 com os tributos), com quase tudo de desconto e a base no valor cheio.
    const item = {
      qCom: '0.1500',
      vUnCom: '36.2064',
      vProd: '5.43',
      extras: '<vDesc>5.42</vDesc>',
      vBC: '5.43',
      vCBS: '0.57',
    };
    const xml = xmlDe([item], { vProd: '5.43', vDesc: '5.42', vNF: '0.01' }, '0.58')
      .replace('<pIBSUF>0.05', '<pIBSUF>0.00')
      .replace('<pIBSMun>0.05', '<pIBSMun>0.00')
      .replace('<pCBS>10.40', '<pCBS>10.45');
    expect(de(xml).itens[0]).toMatchObject({ vUnCom: '39.99', vProd: '6.00', vDesc: '5.42' });
  });

  test('base no valor cheio e quantidade fracionada: o centavo do tributo não infla o unitário', () => {
    // 100,00 a unidade com 10,50% de tributos: 110,50. Cada parcela do IBS arredonda 0,0075 para 0,01.
    const item = { qCom: '0.1500', vUnCom: '100.00', vProd: '15.00', extras: '<vDesc>9.00</vDesc>', vBC: '15.00' };
    const xml = xmlDe([{ ...item, vIBS: '0.02', vCBS: '1.56' }], { vProd: '15.00', vDesc: '9.00', vNF: '6.00' }, '7.58')
      .replace('<vIBSUF>0.02', '<vIBSUF>0.01')
      .replace('<vIBSMun>0.00', '<vIBSMun>0.01');
    expect(de(xml).itens[0]).toMatchObject({ vUnCom: '110.50', vProd: '16.58', vDesc: '9.00' });
  });

  test('um tributo sobre o cheio e outro sobre o líquido: o desconto leva a parte dele', () => {
    // IS de 1% sobre 100,00 e CBS sobre 91,00: 90,00 com o desconto abatido mais o IS.
    const item = {
      vUnCom: '100.00',
      vProd: '100.00',
      extras: '<vDesc>10.00</vDesc>',
      vBC: '91.00',
      vCBS: '9.46',
      vIS: '1.00',
    };
    const tot = { vProd: '100.00', vDesc: '10.00', vNF: '90.00' };
    const is = '<vBCIS>100.00</vBCIS><pIS>1.0000</pIS>';
    const troca = (x: string) => x.replace(/<vBCIS>.*?<\/pIS>/, is).replace(/<adRemIS>.*?<\/qTrib>/, '');
    expect(de(troca(xmlDe([item], tot, '100.46'))).itens[0]).toMatchObject({ vProd: '111.62', vDesc: '11.16' });
    // Base cheia de IBS e CBS com os dois zerados não conta: só o IS, sobre o líquido, foi cobrado.
    const soIs = xmlDe([{ ...item, vBC: '100.90', vCBS: '0.00', vIS: '0.90' }], tot, '90.90');
    const c = de(troca(soIs).replace('<vBCIS>100.00', '<vBCIS>90.00'));
    expect(c.itens[0]).toMatchObject({ vProd: '101.00', vDesc: '10.10' });
  });

  test('um dos tributos muito acima do valor líquido: nada se multiplica, com ou sem desconto', () => {
    // IS de 1% sobre o líquido de 1,00 e CBS sobre os 100,00 cheios.
    const tot = { vProd: '100.00', vDesc: '99.00', vNF: '1.00' };
    const item = { vUnCom: '100.00', vProd: '100.00', extras: '<vDesc>99.00</vDesc>', vIS: '0.01' };
    const misto = xmlDe([{ ...item, vBC: '100.01', vCBS: '10.40' }], tot, '11.41')
      .replace(/<vBCIS>.*?<\/pIS>/, '<vBCIS>1.00</vBCIS><pIS>1.0000</pIS>')
      .replace(/<adRemIS>.*?<\/qTrib>/, '');
    expect(de(misto).itens[0]).toMatchObject({ vProd: '110.41', vDesc: '99.00' });
    // Produto por 1,00 simbólico e frete de 10,00, com a base no valor de mercado: o frete fica como no XML.
    const simbolico = { vUnCom: '1.00', vProd: '1.00', extras: '<vFrete>10.00</vFrete>', vBC: '110.00', vCBS: '11.44' };
    const s = de(xmlDe([simbolico], { vProd: '1.00', vFrete: '10.00', vNF: '11.00' }, '22.44'));
    expect(s.itens[0]).toMatchObject({ vProd: '12.44', vFrete: '10.00' });
  });

  test('importação ou só retenção com quase tudo de desconto: nada se multiplica', () => {
    const item = { vUnCom: '1000.00', vProd: '1000.00', extras: '<vDesc>990.00</vDesc>', vBC: '154.00', vCBS: '16.02' };
    const imp = xmlDe([item], { vProd: '1000.00', vDesc: '990.00', vII: '144.00', vNF: '154.00' }, '170.02');
    const ii = '<II><vBC>1000.00</vBC><vDespAdu>0.00</vDespAdu><vII>144.00</vII><vIOF>0.00</vIOF></II>';
    expect(de(imp.replace('</ICMS>', `</ICMS>${ii}`)).itens[0]).toMatchObject({ vProd: '1016.02', vDesc: '990.00' });
    const mono =
      '<gIBSCBSMono><gIBSMonoAdValorem><gMonoReten><vBCMonoReten>100.00</vBCMonoReten><pAliqMonoReten>1.5000</pAliqMonoReten><vIBSMonoReten>1.50</vIBSMonoReten></gMonoReten></gIBSMonoAdValorem><vTotIBSMonoItem>1.50</vTotIBSMonoItem></gIBSCBSMono>';
    const so = { vUnCom: '100.00', vProd: '100.00', extras: '<vDesc>99.99</vDesc>', mono };
    const r = de(xmlDe([so], { vProd: '100.00', vDesc: '99.99', vNF: '0.01' }, '1.51'));
    expect(r.itens[0]).toMatchObject({ vProd: '101.50', vDesc: '99.99' });
  });

  test('combustível: a base da retenção não decide, e o ICMS monofásico pode estar fora da base', () => {
    const mono = (base: string, uf: string, total: string, reten = '') =>
      `<gIBSCBSMono><gIBSMonoAdValorem><gMonoPadrao><vBCMono>${base}</vBCMono><pAliqMonoUF>0.1000</pAliqMonoUF><vIBSMonoUF>${uf}</vIBSMonoUF><pAliqMonoMun>0.0000</pAliqMonoMun><vIBSMonoMun>0.00</vIBSMonoMun><vIBSMono>${uf}</vIBSMono></gMonoPadrao>${reten}</gIBSMonoAdValorem><vTotIBSMonoItem>${total}</vTotIBSMonoItem></gIBSCBSMono>`;
    const reten =
      '<gMonoReten><vBCMonoReten>900.00</vBCMonoReten><pAliqMonoReten>0.1000</pAliqMonoReten><vIBSMonoReten>0.90</vIBSMonoReten></gMonoReten>';
    const item = { vUnCom: '6000.00', vProd: '6000.00' };
    const a = xmlDe(
      [{ ...item, extras: '<vDesc>5500.00</vDesc>', mono: mono('6000.00', '6.00', '6.90', reten) }],
      { vProd: '6000.00', vDesc: '5500.00', vNF: '500.00' },
      '506.90',
    );
    expect(de(a).itens[0]).toMatchObject({ vProd: '6006.90', vDesc: '5500.00' });
    const b = xmlDe(
      [{ ...item, extras: '<vDesc>600.00</vDesc>', mono: mono('5000.00', '5.00', '5.00') }],
      { vProd: '6000.00', vDesc: '600.00', vNF: '5400.00' },
      '5405.00',
    ).replace(
      /<ICMS>.*?<\/ICMS>/,
      '<ICMS><ICMS02><orig>0</orig><CST>02</CST><vICMSMono>1000.00</vICMSMono></ICMS02></ICMS>',
    );
    expect(de(b).itens[0]).toMatchObject({ vProd: '6005.00', vDesc: '600.00' });
  });

  test('só parte das parcelas fora da base: reconhece o cheio, e na coincidência fica a proporção', () => {
    // 12,00 de ICMS e 6,00 de partilha fora, 1,00 de FCP do destino dentro.
    const uf = (fcp: string, fcpUf: string) => (x: string) =>
      x
        .replace(/<vICMS>[^<]*<\/vICMS>/, `<vICMS>12.00</vICMS>${fcp}`)
        .replace('</ICMS>', `</ICMS><ICMSUFDest>${fcpUf}<vICMSUFDest>6.00</vICMSUFDest></ICMSUFDest>`);
    const item = { vUnCom: '100.00', vProd: '100.00' };
    const cheio = xmlDe(
      [{ ...item, extras: '<vDesc>10.00</vDesc>', vBC: '82.00', vCBS: '8.53' }],
      { vProd: '100.00', vDesc: '10.00', vNF: '90.00' },
      '98.53',
    );
    const c = de(uf('', '<vFCPUFDest>1.00</vFCPUFDest>')(cheio));
    expect(c.itens[0]).toMatchObject({ vProd: '108.53', vDesc: '10.00' });
    // Desconto de 6,00 abatido, com ICMS e FCP fora, dá os mesmos 80,00 do cheio sem as três parcelas.
    const duvida = xmlDe(
      [{ ...item, extras: '<vDesc>6.00</vDesc>', vBC: '80.00', vCBS: '8.32' }],
      { vProd: '100.00', vDesc: '6.00', vNF: '94.00' },
      '102.32',
    );
    expect(de(uf('<vFCP>2.00</vFCP>', '')(duvida)).itens[0]).toMatchObject({ vProd: '108.85', vDesc: '6.53' });
  });

  test('IS dentro da base da CBS: o desconto comum leva a parte dele', () => {
    // Líquido de 80,00, IS de 2,00 e CBS de 10,40% sobre 82,00.
    const xml = xmlDe(
      [
        {
          vProd: '100.00',
          extras: '<vDesc>20.00</vDesc>',
          vBC: '82.00',
          vCBS: '8.53',
          vIS: '2.00',
          adRemIS: '0.0000',
        },
      ],
      { vProd: '100.00', vDesc: '20.00', vNF: '80.00' },
      '90.53',
    ).replace('<vBCIS>82.00', '<vBCIS>80.00');
    expect(de(xml).itens[0]).toMatchObject({ vProd: '113.16', vDesc: '22.63' });
  });

  test('preço de gôndola: três unidades a 9,99 com os tributos dentro', () => {
    // 29,97 cobrados: 27,12 sem os tributos, 0,03 de IBS e 2,82 de CBS.
    const c = de(
      xmlDe(
        [{ qCom: '3.0000', vProd: '27.12', vIBS: '0.03', vCBS: '2.82' }],
        { vProd: '27.12', vNF: '27.12' },
        '29.97',
      ),
    );
    expect(c.itens[0]).toMatchObject({ vUnCom: '9.99', vProd: '29.97' });
    expect(c).toMatchObject({ total: '29.97', tot: { vProd: '29.97' } });
  });

  test('quantidade fracionada: o unitário sai do vUnCom, não do total em centavos', () => {
    // 10,45% por fora (0,05% de IBS e 10,40% de CBS).
    const casos = [
      ['39.99', '0.1500'],
      ['9.99', '0.5000'],
      ['5.799', '1.0000'],
      ['5.799', '37.4310'],
      ['12.90', '1.2350'],
      ['0.35', '1200.0000'],
    ] as const;
    for (const [preco, qCom] of casos)
      for (const casas of [4, 10]) {
        const vUnCom = (Number(preco) / 1.1045).toFixed(casas);
        const bruto = Number(vUnCom) * Number(qCom);
        const vProd = bruto.toFixed(2);
        const vIBS = (Number(vProd) * 0.0005).toFixed(2);
        const vCBS = (Number(vProd) * 0.104).toFixed(2);
        const vNFTot = (Number(vProd) + Number(vIBS) + Number(vCBS)).toFixed(2);
        const xml = xmlDe([{ qCom, vUnCom, vProd, vIBS, vCBS }], { vProd, vNF: vProd }, vNFTot);
        const c = de(xml.replace('<pIBSMun>0.05', '<pIBSMun>0.00'));
        expect([qCom, casas, c.itens[0]?.vUnCom]).toEqual([qCom, casas, preco]);
      }
    // vUnCom com duas casas.
    const c = de(
      xmlDe([{ qCom: '0.1500', vUnCom: '36.19', vProd: '5.43', vCBS: '0.57' }], { vProd: '5.43', vNF: '5.43' }, '6.00'),
    );
    expect(c.itens[0]).toMatchObject({ vUnCom: '39.99', vProd: '6.00' });
  });

  test('uma unidade: o unitário é o valor cobrado, mesmo com o arredondamento de cada tributo', () => {
    const xml = xmlDe(
      [{ vUnCom: '10.30', vProd: '10.30', vIBS: '0.01', vCBS: '1.08' }],
      { vProd: '10.30', vNF: '10.30' },
      '11.39',
    );
    expect(de(xml).itens[0]).toMatchObject({ vUnCom: '11.39', vProd: '11.39' });
  });

  test('tributo por unidade de medida não entra no desconto', () => {
    const mono =
      '<gIBSCBSMono><gIBSMonoAdRem><gMonoPadrao><qBCMono>100.0000</qBCMono><adRemIBS>0.6000</adRemIBS><vIBSMono>60.00</vIBSMono></gMonoPadrao></gIBSMonoAdRem>' +
      '<gCBSMonoAdRem><gMonoPadrao><qBCMono>100.0000</qBCMono><adRemCBS>0.4000</adRemCBS><vCBSMono>40.00</vCBSMono></gMonoPadrao></gCBSMonoAdRem>' +
      '<vTotIBSMonoItem>60.00</vTotIBSMonoItem><vTotCBSMonoItem>40.00</vTotCBSMonoItem></gIBSCBSMono>';
    const item = { qCom: '100.0000', vUnCom: '5.00', vProd: '500.00', extras: '<vDesc>50.00</vDesc>', mono };
    const c = de(xmlDe([item], { vProd: '500.00', vDesc: '50.00', vNF: '450.00' }, '550.00'));
    expect(c.itens[0]).toMatchObject({ vUnCom: '6.00', vProd: '600.00', vDesc: '50.00' });
    // Imposto Seletivo pelos dois critérios: 1,50 por unidade no produto, e os 2,50 do percentual na proporção.
    const is = { vUnCom: '100.00', vProd: '100.00', extras: '<vDesc>20.00</vDesc>', vIS: '4.00' };
    const d = de(xmlDe([is], { vProd: '100.00', vDesc: '20.00', vNF: '80.00' }, '84.00'));
    expect(d.itens[0]).toMatchObject({ vDesc: '20.63', vProd: '104.63' });
  });

  test('item fora do total (indTot 0): o tributo dele soma na nota e no total dos produtos', () => {
    const xml = xmlDe(
      [
        { vProd: '100.00', vCBS: '10.40' },
        { vProd: '50.00', vCBS: '5.20' },
      ],
      { vProd: '100.00', vNF: '100.00' },
      '115.60',
    );
    const i = xml.lastIndexOf('<indTot>1');
    const c = de(`${xml.slice(0, i)}<indTot>0${xml.slice(i + 9)}`);
    expect(c).toMatchObject({ tot: { vProd: '115.60' }, total: '115.60' });
  });

  test('serviço: o tributo entra no total dos serviços, não no dos produtos', () => {
    const xml = xmlDe(
      [
        { vProd: '100.00', vCBS: '10.40' },
        { vProd: '50.00', vCBS: '5.20' },
      ],
      { vProd: '50.00', vNF: '150.00' },
      '165.60',
    )
      .replace(/<ICMS>.*?<\/ICMS>/, '<ISSQN><vBC>100.00</vBC><vAliq>5.00</vAliq><vISSQN>5.00</vISSQN></ISSQN>')
      .replace('</ICMSTot>', '</ICMSTot><ISSQNtot><vServ>100.00</vServ><dCompet>2027-01-10</dCompet></ISSQNtot>');
    expect(de(xml)).toMatchObject({ vServ: '110.40', tot: { vProd: '55.20' }, total: '165.60' });
    const t = texts(danfe(xml));
    expect(t.slice(t.indexOf('CÁLCULO DO ISSQN'))).toContain('110,40');
  });

  test('frete, seguro, outras despesas e desconto levam a parte deles, e a soma fecha no vNFTot', () => {
    const xml = xmlDe(
      [
        {
          vProd: '100.00',
          extras: '<vFrete>10.00</vFrete><vSeg>3.33</vSeg><vDesc>20.00</vDesc><vOutro>1.67</vOutro>',
          vIBS: '0.10',
          vCBS: '9.88',
        },
        { vProd: '50.00' },
      ],
      { vProd: '150.00', vFrete: '10.00', vSeg: '3.33', vDesc: '20.00', vOutro: '1.67', vNF: '145.00' },
      '154.98',
    );
    const c = de(xml);
    expect(c.itens[0]).toMatchObject({ vFrete: '11.05', vSeg: '3.68', vOutro: '1.85', vDesc: '22.10' });
    // O item sem tributo fica como no XML.
    expect(c.itens[1]?.vProd).toBe('50.00');
    const cent = (s: string): number => Math.round(Number(s) * 100);
    const t = c.tot;
    expect(cent(t.vProd) + cent(t.vFrete) + cent(t.vSeg) + cent(t.vOutro) - cent(t.vDesc)).toBe(cent('154.98'));
    expect(cent(t.vProd)).toBe(c.itens.reduce((a, i) => a + cent(i.vProd), 0));
  });

  test('sem conta que feche, os itens ficam como no XML; o total é o vNFTot, quando informado', () => {
    const itens = [{ vProd: '100.00', vIBS: '0.10', vCBS: '0.90' }];
    const tot = { vProd: '100.00', vNF: '100.00' };
    // 2026: os tributos existem e não somam no total.
    expect(de(xmlDe(itens, tot, '100.00'))).toMatchObject({ total: '100.00', itens: [{ vProd: '100.00' }] });
    expect(de(xmlDe(itens, tot, undefined))).toMatchObject({ total: '100.00', itens: [{ vProd: '100.00' }] });
    // Diferença que os tributos dos itens não explicam: nada é estimado.
    expect(de(xmlDe(itens, tot, '101.01'))).toMatchObject({ total: '101.01', itens: [{ vProd: '100.00' }] });
  });

  test('quantidade zero mantém o unitário do XML; desconto de 100% deixa o tributo no produto', () => {
    const c = de(
      xmlDe(
        [{ qCom: '0', vProd: '10.00', extras: '<vDesc>10.00</vDesc>', vCBS: '1.04' }],
        { vProd: '10.00', vDesc: '10.00', vNF: '0.00' },
        '1.04',
      ),
    );
    expect(c.itens[0]).toMatchObject({ vUnCom: '10.00', vProd: '11.04', vDesc: '10.00' });
  });
});

describe('DANFE com os valores comerciais', () => {
  const itens = [{ qCom: '3.0000', vProd: '27.12', vIBS: '0.03', vCBS: '2.82' }];
  const tot = { vProd: '27.12', vNF: '27.12' };

  for (const formato of ['retrato', 'paisagem'] as const) {
    test(`${formato}: item, totais e canhoto com os tributos; os quadros tributários seguem o XML`, () => {
      const t = texts(danfe(xmlDe(itens, tot, '29.97'), { formato }));
      expect(t).toContain('3,00 9,99 0,00 29,97');
      expect(t).toContain('29,97 DESTINATÁRIO');
      expect(t).toContain('BC IBS/CBS 27,12');
      expect(t).toContain('CBS 10,40% 2,82');
      // Unidade tributável igual à comercial: a diferença do preço comercial não cria a linha TRIB.
      expect(t).not.toContain('TRIB.:');
    });
  }

  test('simplificado: linha do item e total', () => {
    const t = texts(danfe(xmlDe(itens, tot, '29.97'), { formato: 'simplificado' }));
    expect(t).toContain('9,99  =  29,97');
    expect(t.slice(t.indexOf('VALOR TOTAL DA NF-e'))).toContain('29,97');
  });

  test('NFC-e: itens, total e valor a pagar conferem, e os tributos vêm depois do pagamento', () => {
    const doc = danfe(xmlDe(itens, tot, '29.97', '65'));
    const t = texts(doc);
    expect(t).toContain('3 UN 9,99 29,97');
    expect(valorDe(doc, 'Valor total R$')).toBe('29,97');
    expect(valorDe(doc, 'Valor a Pagar R$')).toBe('29,97');
    expect(t.indexOf('FORMA PAGAMENTO')).toBeLessThan(t.indexOf('TRIBUTOS MERAMENTE'));
    expect(t).toContain('TRIBUTOS MERAMENTE INFORMATIVOS (Já incluídos no valor a pagar) CBS R$');
    expect(t).not.toContain('(+)');
  });

  test('NFC-e: a retenção monofásica aparece no bloco, mesmo sozinha', () => {
    const xml = xmlDe(itens, tot, '29.97', '65').replace(
      /<gIBS>.*?<\/gCBS>(?=.*?<\/IBSCBSTot>)/s,
      '<gMono><vIBSMono>0.00</vIBSMono><vCBSMono>0.00</vCBSMono><vIBSMonoReten>5.00</vIBSMonoReten><vCBSMonoReten>2.00</vCBSMonoReten><vIBSMonoRet>0.00</vIBSMonoRet><vCBSMonoRet>0.00</vCBSMonoRet></gMono>',
    );
    const doc = danfe(xml);
    expect(valorDe(doc, 'IBS mono. retenção R$')).toBe('5,00');
    expect(valorDe(doc, 'CBS mono. retenção R$')).toBe('2,00');
  });

  test('NFC-e de 2026: os tributos não estão no total, e o bloco não diz que estão', () => {
    const doc = danfe(xmlDe(itens, tot, '27.12', '65'));
    expect(valorDe(doc, 'Valor a Pagar R$')).toBe('27,12');
    expect(texts(doc)).toContain('TRIBUTOS MERAMENTE INFORMATIVOS CBS R$');
  });

  test('NFC-e com só o IS no total: os preços levam o IS, e o bloco não diz que IBS e CBS estão incluídos', () => {
    const xml = xmlDe(
      [{ vProd: '1000.00', vIBS: '1.00', vCBS: '9.00', vIS: '100.00' }],
      { vProd: '1000.00', vNF: '1000.00' },
      '1100.00',
      '65',
    );
    expect(de(xml)).toMatchObject({ itens: [{ vProd: '1100.00', vUnCom: '1100.00' }], tributosNoTotal: 'is' });
    const doc = danfe(xml);
    expect(valorDe(doc, 'Valor total R$')).toBe('1.100,00');
    expect(texts(doc)).toContain('INFORMATIVOS (Só o IS está incluído no valor a pagar) CBS R$');
  });

  describe('NFC-e nos quatro regimes de janeiro e fevereiro de 2027: a frase só sai quando a conta fecha', () => {
    // 1.000,00 com IS de 100,00, que entra na base do IBS e da CBS. Fora do '2027', só o IS soma no total.
    const INCLUIDOS = '(Já incluídos no valor a pagar)';
    const SO_IS = '(Só o IS está incluído no valor a pagar)';
    const casos = [
      { regime: '2026', vIBS: '1.10', vCBS: '9.90', vNFTot: '1100.00', modo: 'is', frase: SO_IS },
      { regime: 'misto', vIBS: '1.10', vCBS: '9.90', vNFTot: '1100.00', modo: 'is', frase: SO_IS },
      { regime: '2027', vIBS: '1.10', vCBS: '114.40', vNFTot: '1215.50', modo: 'todos', frase: INCLUIDOS },
      { regime: '2027-sem-soma', vIBS: '1.10', vCBS: '114.40', vNFTot: '1100.00', modo: 'is', frase: SO_IS },
    ] as const;
    for (const { regime, vIBS, vCBS, vNFTot, modo, frase } of casos)
      test(regime, () => {
        const item = { vProd: '1000.00', vBC: '1100.00', vIBS, vCBS, vIS: '100.00' };
        const tot = { vProd: '1000.00', vNF: '1000.00' };
        const fecha = xmlDe([item], tot, vNFTot, '65');
        expect(de(fecha)).toMatchObject({ tributosNoTotal: modo, itens: [{ vProd: vNFTot, vUnCom: vNFTot }] });
        const t = texts(danfe(fecha));
        expect([INCLUIDOS, SO_IS].filter((x) => t.includes(x))).toEqual([frase]);
        // Um centavo a mais no total: a conta não fecha, os itens saem como no XML e nenhuma frase aparece.
        const naoFecha = xmlDe([item], tot, (Number(vNFTot) + 0.01).toFixed(2), '65');
        expect(de(naoFecha).tributosNoTotal).toBeUndefined();
        expect(de(naoFecha).itens[0]).toMatchObject({ vProd: '1000.00' });
        const n = texts(danfe(naoFecha));
        expect(n).toContain('TRIBUTOS MERAMENTE INFORMATIVOS');
        expect([INCLUIDOS, SO_IS].filter((x) => n.includes(x))).toEqual([]);
        // Sem nenhum tributo no total, como em 2026.
        const nada = texts(danfe(xmlDe([item], tot, '1000.00', '65')));
        expect([INCLUIDOS, SO_IS].filter((x) => nada.includes(x))).toEqual([]);
      });
  });

  test('só o IS no total: a base do IBS e da CBS não decide sobre o desconto', () => {
    // IS de 10% sobre os 90,00 líquidos. IBS e CBS, fora do total, sobre o valor cheio.
    const item = { vUnCom: '100.00', vProd: '100.00', extras: '<vDesc>10.00</vDesc>', vBC: '109.00', vCBS: '0.98' };
    const xml = (base: string, vIS: string, total: string) =>
      xmlDe([{ ...item, vIS }], { vProd: '100.00', vDesc: '10.00', vNF: '90.00' }, total)
        .replace(/<vBCIS>.*?<\/pIS>/, `<vBCIS>${base}</vBCIS><pIS>10.0000</pIS>`)
        .replace(/<adRemIS>.*?<\/qTrib>/, '');
    expect(de(xml('90.00', '9.00', '99.00')).itens[0]).toMatchObject({ vProd: '110.00', vDesc: '11.00' });
    // Com o IS sobre o valor cheio, o desconto fica como no XML.
    expect(de(xml('100.00', '10.00', '100.00')).itens[0]).toMatchObject({ vProd: '110.00', vDesc: '10.00' });
  });

  test('Imposto Seletivo por percentual e por unidade, cada um com a sua base', () => {
    const t = texts(danfe(xmlDe([{ vProd: '100.00', vIS: '4.00' }], tot, '27.12')));
    expect(t).toContain('IS BC 100,00 2,50% QTD 10,00 LT AD REM 0,15 4,00');
    expect(t).not.toContain('0,15%');
  });

  test('Imposto Seletivo só por unidade: o pIS zero do leiaute não é um percentual', () => {
    // 1,50 por unidade sobre 8,50: o preço é 10,00, e 0,150 kg custa 1,28 mais 0,23 de IS, já arredondados.
    const it = { qCom: '0.1500', vUnCom: '8.50', vProd: '1.28', vIS: '0.23', pIS: '0.0000', adRemIS: '1.5000' };
    // Sem o grupo de tributação regular: só o IS soma no item.
    const xml = xmlDe([{ ...it, qTrib: '0.1500', mono: ' ' }], { vProd: '1.28', vNF: '1.28' }, '1.51');
    expect(de(xml).itens[0]?.vUnCom).toBe('10.00');
    const t = texts(danfe(xml));
    expect(t).toContain('IS QTD 0,15 LT AD REM 1,50 0,23');
    // O inverso: valor por unidade zero ao lado do percentual.
    const p = xmlDe(
      [{ vProd: '100.00', vIS: '2.50', adRemIS: '0.0000' }],
      { vProd: '100.00', vNF: '100.00' },
      '102.50',
    );
    expect(texts(danfe(p))).toContain('IS BC 100,00 2,50% 2,50');
    expect(texts(danfe(p))).not.toContain('AD REM');
  });

  test('NFC-e: vNFTot que não fecha com os tributos não diz que eles estão no valor a pagar', () => {
    const doc = danfe(xmlDe(itens, tot, '29.90', '65'));
    expect(valorDe(doc, 'Valor a Pagar R$')).toBe('29,90');
    expect(texts(doc)).toContain('TRIBUTOS MERAMENTE INFORMATIVOS CBS R$');
  });

  test('monofasia no item: ad rem com quantidade e sem %, ad valorem com base e %', () => {
    const mono =
      '<gIBSCBSMono><gIBSMonoAdValorem><gMonoPadrao><vBCMono>100.00</vBCMono><pAliqMonoUF>1.0000</pAliqMonoUF><vIBSMonoUF>1.00</vIBSMonoUF><pAliqMonoMun>0.5000</pAliqMonoMun><vIBSMonoMun>0.50</vIBSMonoMun><vIBSMono>1.50</vIBSMono></gMonoPadrao></gIBSMonoAdValorem>' +
      '<gCBSMonoAdRem><gMonoPadrao><qBCMono>20.0000</qBCMono><adRemCBS>0.2500</adRemCBS><vCBSMono>5.00</vCBSMono></gMonoPadrao><gMonoReten><qBCMonoReten>4.0000</qBCMonoReten><adRemCBSReten>0.5000</adRemCBSReten><vCBSMonoReten>2.00</vCBSMonoReten></gMonoReten><gpBioDiferenca><qBCBioComb>3.0000</qBCBioComb><vCBSDiferenca>0.30</vCBSDiferenca></gpBioDiferenca></gCBSMonoAdRem>' +
      '<vTotIBSMonoItem>1.50</vTotIBSMonoItem><vTotCBSMonoItem>7.00</vTotCBSMonoItem></gIBSCBSMono>';
    const xml = xmlDe([{ vProd: '100.00', mono }], { vProd: '100.00', vNF: '100.00' }, '108.50');
    const t = texts(danfe(xml));
    expect(t).toContain('IBS MONO UF BC 100,00 1,00% 1,00');
    expect(t).toContain('IBS MONO MUN BC 100,00 0,50% 0,50');
    expect(t).toContain('CBS MONO QTD 20,00 AD REM 0,25 5,00');
    expect(t).toContain('CBS MONO RETENÇÃO QTD 4,00 AD REM 0,50 2,00');
    expect(t).toContain('CBS MONO DIF. EAC QTD 3,00 0,30');
    expect(de(xml).itens[0]?.vProd).toBe('108.50');
  });
});
