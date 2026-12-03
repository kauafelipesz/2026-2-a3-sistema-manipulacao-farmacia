/* ============================================================================
   calculo.js - REGRAS DE PREÇO DO MANIPULADO (sem nada de tela aqui)
   Baseado no código Java (código-v6) e na imagem "cálculo de preço".

   COMO O PREÇO É FEITO (cada linha da "Tela 2" da imagem):
     custo da linha  = quantidade usada x preço de custo
     venda da linha  = custo + (custo x % de lucro / 100)
     Linhas: cada ativo + "complemento da cápsula" + recipiente + mão de obra (fixa)
     Preço do manipulado = soma das vendas;  preço final = preço - desconto (Tela 1)
   Como no sistema antigo, cada venda é TRUNCADA em centavos (4,375 vira 4,37).
   O custo e o lucro NUNCA aparecem para o usuário: só o preço de venda.
   Tudo é calculado em CENTAVOS (números inteiros) para não ter erro de arredondamento.
   ============================================================================ */

/* ---- ÚNICO lugar para mudar preços, lucros e ativos ---- */
const CONFIG = {
  // ATENÇÃO: o Java (código-v6) cobra SÓ os ativos. Por isso os 3 custos extras abaixo estão ZERADOS
  // (e as linhas somem da tela). Para cobrá-los como na imagem de exemplo, use os valores entre parênteses.
  maoDeObra: 0, // mão de obra fixa, em centavos (imagem: 1500 = R$ 15,00)

  // Formas farmacêuticas. Valores "por unidade" (por cápsula).
  formas: {
    capsula: {
      nome: 'Cápsulas',
      embalagemCusto: 0,       // custo do recipiente por cápsula, em R$ (imagem: 0.025)
      embalagemLucro: 100,     // % de lucro do recipiente
      complementoCusto: 0,     // custo do "complemento para cápsula" por cápsula, em R$ (imagem: 1.25 / 30)
      complementoLucro: 250    // % de lucro do complemento
    }
  },

  // Ativos: EXATAMENTE os do código-v6.java. 'preco' = preço de custo por MCG (precoMin do Java).
  // lucro = % de ganho sobre o custo (200 = o preço de venda é 3x o custo).
  substancias: [
    { id: 'paracetamol',  nome: 'Paracetamol',  tipo: 'massa', preco: 0.0000004, lucro: 200 },
    { id: 'dipirona',     nome: 'Dipirona',     tipo: 'massa', preco: 0.0000003, lucro: 200 },
    { id: 'dexametasona', nome: 'Dexametasona', tipo: 'massa', preco: 0.00005,   lucro: 200 },
    { id: 'loratadina',   nome: 'Loratadina',   tipo: 'massa', preco: 0.00005,   lucro: 200 },
    { id: 'amoxicilina',  nome: 'Amoxicilina',  tipo: 'massa', preco: 0.000004,  lucro: 200 }
  ]
};

const FATOR_PARA_MCG = { G: 1000000, MG: 1000, MCG: 1 }; // converte a dose para a unidade-base
const UNIDADES = { massa: ['MG', 'G', 'MCG'] };     // unidades aceitas por tipo de ativo

/* Converte texto digitado em número. Aceita "1,5", "1.5" e "2.000". Texto inválido -> NaN. */
function numero(texto) {
  let s = String(texto).trim();
  if (!/^\d[\d.,]*$/.test(s)) return NaN;
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  const n = Number(s);
  return Number.isFinite(n) ? n : NaN;
}

/* Preço de venda (centavos) a partir do custo (centavos) e do % de lucro. */
const vendaDe = (custo, pct) => Math.floor((custo * (100 + pct)) / 100 + 1e-9);

/*
  Calcula o preço. Entrada: { forma, qtd, desc, itens:[{ sub, dose, un }] }
  Saída: { ok, erros[], linhas[{nome, venda}], subtotal, desconto, total } (valores em centavos)
  Nunca lança erro: se algo estiver errado, ok=false e "erros" explica o que corrigir.
*/
function calcularPreco(e, cfg = CONFIG) {
  const erros = [];
  const forma = cfg.formas[e.forma];
  const qtd = e.qtd;
  if (!forma) erros.push('Escolha a forma farmacêutica.');
  if (!Number.isInteger(qtd) || qtd < 1 || qtd > 100000) erros.push('Informe a quantidade (número inteiro de 1 a 100.000).');
  if (!Number.isFinite(e.desc) || e.desc < 0 || e.desc > 100) erros.push('O desconto deve estar entre 0 e 100%.');
  if (!e.itens.length) erros.push('Adicione pelo menos um ativo.');

  // Validação de cada ativo
  const vistos = new Set();
  e.itens.forEach((it, i) => {
    const ref = 'Ativo ' + (i + 1) + ': ';
    const s = cfg.substancias.find(x => x.id === it.sub);
    if (!s) return erros.push(ref + 'escolha o ativo.');
    if (vistos.has(s.id)) return erros.push(ref + s.nome + ' já foi adicionado.');
    vistos.add(s.id);
    if (!Number.isFinite(it.dose) || it.dose <= 0) return erros.push(ref + 'informe a dose (maior que zero).');
    if (!UNIDADES[s.tipo].includes(it.un)) erros.push(ref + 'escolha a unidade de medida.');
  });
  if (erros.length) return { ok: false, erros, linhas: [], subtotal: 0, desconto: 0, total: 0 };

  // Cálculo (tudo em centavos)
  const linhas = [];
  e.itens.forEach(it => {
    const s = cfg.substancias.find(x => x.id === it.sub);
    const custo = Math.round(it.dose * FATOR_PARA_MCG[it.un] * qtd * s.preco * 100);
    linhas.push({ nome: s.nome, venda: vendaDe(custo, s.lucro) });
  });
  // Custos extras: só entram se forem maiores que zero
  const extras = [
    ['Complemento para ' + forma.nome.toLowerCase(), vendaDe(Math.round(qtd * forma.complementoCusto * 100), forma.complementoLucro)],
    ['Recipiente / embalagem', vendaDe(Math.round(qtd * forma.embalagemCusto * 100), forma.embalagemLucro)],
    ['Mão de obra', cfg.maoDeObra]
  ];
  extras.forEach(([nome, venda]) => { if (venda > 0) linhas.push({ nome, venda }); });

  const subtotal = linhas.reduce((t, l) => t + l.venda, 0);
  const total = Math.floor((subtotal * (100 - e.desc)) / 100 + 1e-9);
  if (!Number.isSafeInteger(subtotal) || subtotal > 1e10) {
    return { ok: false, erros: ['Valor muito alto. Confira a dose, a unidade e a quantidade.'], linhas: [], subtotal: 0, desconto: 0, total: 0 };
  }
  return { ok: true, erros: [], linhas, subtotal, desconto: subtotal - total, total };
}

if (typeof module !== 'undefined') module.exports = { CONFIG, calcularPreco, numero }; // para testes
