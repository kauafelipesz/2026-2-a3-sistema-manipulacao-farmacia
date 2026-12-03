/* ============================================================================
   app.js - TELAS, CADASTROS E PEDIDOS
   Telas: Calcular preço | Clientes | Médicos | Salvar pedido | Pedidos.
   Os dados ficam salvos no navegador (localStorage), nas chaves:
   "clientes", "medicos" e "pedidos". As regras de preço estão em calculo.js.
   ============================================================================ */
'use strict';

/* ---------- Utilitários ---------- */
const $ = (seletor) => document.querySelector(seletor);
const so = (t) => String(t).replace(/\D/g, '');                       // só dígitos
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); // evita que texto digitado quebre a página
const dinheiro = (cent) => (cent / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const hoje = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const dataBR = (iso) => iso.split('-').reverse().join('/');
const UFS = 'AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO'.split(' ');

/* Mensagem rápida na parte de baixo da tela */
let _t;
function aviso(msg, erro) {
  const el = $('#aviso'); el.textContent = msg; el.className = 'mostra' + (erro ? ' erro' : '');
  clearTimeout(_t); _t = setTimeout(() => { el.className = ''; }, 3500);
}

/* Executa uma ação sem deixar o programa travar: se algo inesperado acontecer, só mostra um aviso */
function seguro(fn) { try { return fn(); } catch (e) { console.error(e); aviso('Algo deu errado. Tente novamente.', true); } }
window.addEventListener('error', () => aviso('Algo deu errado. Tente novamente.', true));
window.addEventListener('unhandledrejection', () => aviso('Algo deu errado. Tente novamente.', true));

/* "Banco de dados" simples: lê e grava listas no navegador */
const banco = {
  ler(chave) { try { const v = JSON.parse(localStorage.getItem(chave)); return Array.isArray(v) ? v : []; } catch (e) { return []; } },
  gravar(chave, lista) {
    try { localStorage.setItem(chave, JSON.stringify(lista)); return true; }
    catch (e) { aviso('Não foi possível salvar. Verifique se o navegador permite guardar dados.', true); return false; }
  }
};

/* Janela de confirmação */
function confirmar(msg) {
  return new Promise((ok) => {
    const d = $('#dlg'); $('#dlgMsg').textContent = msg; d.returnValue = 'cancel';
    d.onclose = () => ok(d.returnValue === 'ok'); d.showModal();
  });
}

/* ---------- Máscaras (formatam enquanto a pessoa digita) ---------- */
const MASCARAS = {
  cpf: (v) => so(v).slice(0, 11).replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d{1,2})$/, '$1-$2'),
  cep: (v) => so(v).slice(0, 8).replace(/(\d{5})(\d)/, '$1-$2'),
  cel: (v) => { const d = so(v).slice(0, 11); if (d.length < 3) return d; const a = d.length > 10 ? 7 : 6; return '(' + d.slice(0, 2) + ') ' + d.slice(2, a) + (d.length > a ? '-' + d.slice(a) : ''); },
  crm: (v) => String(v).toUpperCase().replace(/[^0-9/A-Z]/g, '').slice(0, 11)
};

/* ---------- Formulários (cada campo diz como ser validado) ---------- */
const min = (n, msg) => (v) => (v.length >= n ? '' : msg);

const CAMPOS_CLIENTE = [
  { id: 'cpf', rotulo: 'CPF', dica: 'Somente números, 11 dígitos. Ex.: 12345678901', ph: '000.000.000-00', mask: 'cpf', modo: 'numeric', cheio: 1,
    valida: (v) => so(v).length !== 11 ? 'O CPF deve ter 11 números.' : banco.ler('clientes').some((c) => c.cpf === so(v)) ? 'Este CPF já está cadastrado.' : '' },
  { id: 'nome', rotulo: 'Nome do cliente', dica: 'Nome e sobrenome, só letras. Ex.: Maria da Silva', ph: 'Nome completo', cheio: 1,
    valida: (v) => v.split(/\s+/).filter(Boolean).length < 2 ? 'Digite o nome completo (nome e sobrenome).' : /\d/.test(v) ? 'O nome não pode ter números.' : '' },
  { id: 'cep', rotulo: 'CEP', dica: 'Somente números, 8 dígitos. Ex.: 35540000', ph: '00000-000', mask: 'cep', modo: 'numeric', valida: (v) => so(v).length === 8 ? '' : 'O CEP tem 8 números.' },
  { id: 'cidade', rotulo: 'Cidade', dica: 'Nome da cidade, em letras. Ex.: Belo Horizonte', ph: 'Cidade', valida: min(2, 'Digite a cidade.') },
  { id: 'bairro', rotulo: 'Bairro', dica: 'Nome do bairro. Ex.: Centro', ph: 'Bairro', valida: min(2, 'Digite o bairro.') },
  { id: 'rua', rotulo: 'Rua', dica: 'Nome da rua, sem o número. Ex.: Rua das Flores', ph: 'Nome da rua', valida: min(2, 'Digite o nome da rua.') },
  { id: 'numero', rotulo: 'Número da casa', dica: 'Número da casa, até 10 caracteres. Se não tiver, escreva S/N.', ph: 'Nº ou S/N', valida: (v) => /^[0-9A-Za-z/ -]{1,10}$/.test(v) ? '' : 'Digite o número da casa (ou S/N).' },
  { id: 'celular', rotulo: 'Celular', dica: 'Somente números, com DDD: 10 ou 11 dígitos. Ex.: 31912345678', ph: '(00) 00000-0000', mask: 'cel', modo: 'tel',
    valida: (v) => [10, 11].includes(so(v).length) ? '' : 'O celular deve ter 10 ou 11 números (com DDD).' }
];

const CAMPOS_MEDICO = [
  { id: 'crm', rotulo: 'CRM', dica: 'Somente números, de 4 a 8 dígitos. Ex.: 123456', ph: '000000', modo: 'numeric', cheio: 1, valida: (v) => /^\d{4,8}$/.test(v) ? '' : 'O CRM deve ter de 4 a 8 números.' },
  { id: 'nome', rotulo: 'Nome do médico', dica: 'Nome e sobrenome, só letras. Ex.: João Pereira', ph: 'Nome completo', cheio: 1, valida: (v) => v.split(/\s+/).filter(Boolean).length < 2 ? 'Digite o nome completo.' : /\d/.test(v) ? 'O nome não pode ter números.' : '' },
  { id: 'uf', rotulo: 'Estado emissor', dica: 'Escolha na lista o estado onde o CRM foi emitido.', tipo: 'select', opcoes: UFS, cheio: 1,
    valida: (v, d) => !v ? 'Escolha o estado.' : banco.ler('medicos').some((m) => m.crm === d.crm && m.uf === v) ? 'Este médico (CRM + estado) já está cadastrado.' : '' }
];

/* Procura médicos pelo texto "123456" ou "123456/MG" */
const achaMedicos = (txt) => { const [crm, uf] = txt.toUpperCase().split('/'); return banco.ler('medicos').filter((m) => m.crm === crm && (!uf || m.uf === uf)); };

const CAMPOS_PEDIDO = [
  { id: 'valor', rotulo: 'Valor do pedido', dica: 'Vem da aba Calcular preço. Sem fórmula, digite só números, com vírgula. Ex.: 98,90', ph: 'R$ 0,00', modo: 'decimal',
    valida: (v) => { const n = numero(v.replace(/^R\$\s*/, '')); return !(n > 0) ? 'Digite um valor maior que zero. Ex.: 98,90' : n > 1000000 ? 'Valor muito alto. Confira.' : ''; } },
  { id: 'data', rotulo: 'Data do pedido', dica: 'Dia em que o pedido foi feito. Não pode ser uma data futura.', tipo: 'date',
    valida: (v) => !v ? 'Escolha a data.' : v > hoje() ? 'A data não pode ser no futuro.' : v < '2000-01-01' ? 'Data inválida.' : '' },
  { id: 'cpf', rotulo: 'CPF do cliente', dica: 'Os 11 números do CPF de um cliente já cadastrado.', ph: '000.000.000-00', mask: 'cpf', modo: 'numeric', cheio: 1,
    valida: (v) => so(v).length !== 11 ? 'O CPF deve ter 11 números.' : !banco.ler('clientes').some((c) => c.cpf === so(v)) ? 'Cliente não cadastrado. Cadastre-o na tela Clientes.' : '' },
  { id: 'crm', rotulo: 'CRM do médico', dica: 'CRM de um médico já cadastrado (4 a 8 números). Se o mesmo CRM existir em dois estados, junte a sigla. Ex.: 123456/MG', ph: '000000', mask: 'crm', cheio: 1,
    valida: (v) => { if (!/^\d{4,8}(\/[A-Z]{2})?$/.test(v)) return 'Digite o CRM só com números (ou com o estado: 123456/MG).';
      const l = achaMedicos(v); return !l.length ? 'Médico não cadastrado. Cadastre-o na tela Médicos.' : l.length > 1 ? 'Há médicos com este CRM em estados diferentes. Digite assim: ' + v + '/' + l[0].uf : ''; } }
];

/* Desenha os campos de um formulário */
function camposHTML(campos) {
  return campos.map((c) => '<label class="campo' + (c.cheio ? ' cheio' : '') + '"><span>' + c.rotulo + ' *</span>' + (c.dica ? '<em class="dica">' + c.dica + '</em>' : '') +
    (c.tipo === 'select'
      ? '<select id="f_' + c.id + '"><option value="">Selecione</option>' + c.opcoes.map((o) => '<option>' + o + '</option>').join('') + '</select>'
      : '<input id="f_' + c.id + '" type="' + (c.tipo || 'text') + '" placeholder="' + (c.ph || '') + '" inputmode="' + (c.modo || 'text') + '" autocomplete="off"' + (c.tipo === 'date' ? ' max="' + hoje() + '"' : '') + '>') +
    '<small class="erro" id="e_' + c.id + '"></small></label>').join('');
}

/* Liga máscaras e limpa o erro quando a pessoa corrige o campo */
function ligarCampos(campos) {
  campos.forEach((c) => {
    const el = $('#f_' + c.id);
    el.addEventListener('input', () => {
      if (c.mask) el.value = MASCARAS[c.mask](el.value);
      el.classList.remove('invalido'); $('#e_' + c.id).textContent = '';
    });
  });
}

/* Lê e confere todos os campos. Retorna os dados, ou null (mostrando o que está errado). */
function lerForm(campos) {
  const dados = {}; let primeiro = null;
  campos.forEach((c) => { dados[c.id] = $('#f_' + c.id).value.trim(); });
  campos.forEach((c) => {
    const msg = c.valida(dados[c.id], dados) || '', el = $('#f_' + c.id);
    $('#e_' + c.id).textContent = msg; el.classList.toggle('invalido', !!msg);
    if (msg && !primeiro) primeiro = el;
  });
  if (primeiro) { primeiro.focus(); aviso('Confira os campos marcados em vermelho.', true); return null; }
  return dados;
}
const limparForm = (campos) => campos.forEach((c) => { $('#f_' + c.id).value = ''; });

/* ---------- Estado compartilhado entre telas ---------- */
let calc = { forma: 'capsula', qtd: '30', desc: '', itens: [{ sub: '', dose: '', un: '' }] }; // cálculo em andamento

/* ---------- TELA: Calcular preço ---------- */
function renderCalc() {
  $('#tela').innerHTML =
    '<div class="duas"><div class="card"><div class="topo"><h2>Composição</h2><span class="selo" id="nitens"></span></div>' +
    '<div id="itens"></div><button class="link" id="add">+ Adicionar ativo</button>' +
    '<div class="linha2"><label class="campo"><span>Forma farmacêutica</span><em class="dica">Tipo do manipulado. Escolha na lista.</em><select id="forma">' +
    Object.entries(CONFIG.formas).map(([id, f]) => '<option value="' + id + '">' + f.nome + '</option>').join('') + '</select></label>' +
    '<div class="campo"><span>Quantidade</span><em class="dica">Número inteiro de cápsulas, de 1 a 100.000. Use − e + ou digite.</em><div class="passo"><button type="button" id="menos" aria-label="Diminuir">−</button><input id="qtd" inputmode="numeric" aria-label="Quantidade"><button type="button" id="mais" aria-label="Aumentar">+</button></div></div>' +
    '<label class="campo"><span>Desconto (%)</span><em class="dica">Número de 0 a 100. Deixe vazio se não houver. Ex.: 10</em><input id="desc" inputmode="decimal" placeholder="0"></label></div></div>' +
    '<aside class="card escuro" id="resumo"></aside></div>';
  $('#forma').value = calc.forma; $('#qtd').value = calc.qtd; $('#desc').value = calc.desc;
  desenharItens(); atualizarResumo();

  $('#add').onclick = () => { calc.itens.push({ sub: '', dose: '', un: '' }); desenharItens(); atualizarResumo(); };
  $('#forma').onchange = (e) => { calc.forma = e.target.value; atualizarResumo(); };
  $('#qtd').oninput = (e) => { calc.qtd = e.target.value; atualizarResumo(); };
  $('#desc').oninput = (e) => { calc.desc = e.target.value; atualizarResumo(); };
  const passo = (d) => { const n = numero($('#qtd').value); calc.qtd = String(Math.max(1, (Number.isInteger(n) ? n : 0) + d)); $('#qtd').value = calc.qtd; atualizarResumo(); };
  $('#menos').onclick = () => passo(-1); $('#mais').onclick = () => passo(1);

  // Um só "ouvinte" para todos os ativos (escolha do ativo, dose, unidade e lixeira)
  const caixa = $('#itens');
  const mudou = (e) => seguro(() => {
    const el = e.target.closest('[data-k]'); if (!el) return;
    const it = calc.itens[Number(el.closest('.item').dataset.i)]; it[el.dataset.k] = el.value;
    if (el.dataset.k === 'sub') { const s = CONFIG.substancias.find((x) => x.id === it.sub); it.un = s ? UNIDADES[s.tipo][0] : ''; desenharItens(); }
    atualizarResumo();
  });
  caixa.addEventListener('input', mudou); caixa.addEventListener('change', mudou);
  caixa.addEventListener('click', (e) => seguro(() => {
    const b = e.target.closest('[data-del]'); if (!b) return;
    calc.itens.splice(Number(b.closest('.item').dataset.i), 1);
    if (!calc.itens.length) calc.itens.push({ sub: '', dose: '', un: '' });
    desenharItens(); atualizarResumo();
  }));
}

function desenharItens() {
  $('#itens').innerHTML = calc.itens.map((it, i) => {
    const s = CONFIG.substancias.find((x) => x.id === it.sub);
    return '<div class="item" data-i="' + i + '"><label class="campo"><span>Ativo</span><em class="dica">Escolha um dos ativos da lista.</em><select data-k="sub"><option value="">Escolha o ativo</option>' +
      CONFIG.substancias.map((x) => '<option value="' + x.id + '"' + (x.id === it.sub ? ' selected' : '') + '>' + esc(x.nome) + '</option>').join('') + '</select></label>' +
      '<label class="campo"><span>Dose por unidade</span><em class="dica">Quanto de ativo vai em cada cápsula. Só números; decimal com vírgula. Ex.: 500</em><input data-k="dose" inputmode="decimal" placeholder="Ex.: 500" value="' + esc(it.dose) + '"></label>' +
      '<label class="campo"><span>Unidade</span><em class="dica">MG, G ou MCG (mg, grama ou micrograma).</em><select data-k="un"' + (s ? '' : ' disabled') + '>' +
      (s ? UNIDADES[s.tipo].map((u) => '<option' + (u === it.un ? ' selected' : '') + '>' + u + '</option>').join('') : '<option>—</option>') + '</select></label>' +
      '<button class="lixo" data-del aria-label="Remover ativo" title="Remover ativo">🗑</button></div>';
  }).join('');
  $('#nitens').textContent = calc.itens.length + (calc.itens.length === 1 ? ' item' : ' itens');
}

/* Transforma o que está na tela em dados para calcularPreco() */
const entradaCalc = () => ({
  forma: calc.forma, qtd: numero(calc.qtd), desc: calc.desc.trim() === '' ? 0 : numero(calc.desc),
  itens: calc.itens.map((i) => ({ sub: i.sub, dose: numero(i.dose), un: i.un }))
});

function atualizarResumo() {
  const r = calcularPreco(entradaCalc());
  $('#resumo').innerHTML = '<div class="icone">🧮</div><p class="rotulo">Valor estimado</p>' +
    '<div class="valor' + (r.ok ? '' : ' apagado') + '"><small>R$</small>' + dinheiro(r.total).replace(/^R\$\s?/, '') + '</div>' +
    (r.ok
      ? '<ul class="parcelas">' + r.linhas.map((l) => '<li><span>' + esc(l.nome) + '</span><span>' + dinheiro(l.venda) + '</span></li>').join('') +
        (r.desconto ? '<li><span>Desconto</span><span>− ' + dinheiro(r.desconto) + '</span></li>' : '') + '<li class="total"><span>Total</span><span>' + dinheiro(r.total) + '</span></li></ul>'
      : '<ul class="pend">' + r.erros.map((e) => '<li>' + esc(e) + '</li>').join('') + '</ul>') +
    '<button class="botao" id="continuar"' + (r.ok ? '' : ' disabled') + '>Continuar pedido ›</button><small>O valor pode mudar após a conferência.</small>';
  $('#continuar').onclick = () => seguro(() => {
    const e = entradaCalc(), x = calcularPreco(e); if (!x.ok) return;
    ir('pedido');
  });
}

/* ---------- TELAS: Clientes e Médicos (mesmo modelo) ---------- */
function renderCadastro(chave, campos, titulo, botao, descreve) {
  $('#tela').innerHTML = '<div class="card"><div class="grade">' + camposHTML(campos) + '</div>' +
    '<div class="rodape"><span>* Campos obrigatórios</span><button class="botao" id="salvar">✓ ' + botao + '</button></div></div>' +
    '<div class="card"><h2>' + titulo + ' (<span id="qtdReg"></span>)</h2><input id="busca" placeholder="Buscar por nome ou número" aria-label="Buscar"><div class="lista" id="lista"></div></div>';
  ligarCampos(campos);
  const listar = () => {
    const q = $('#busca').value.toLowerCase().trim(), todos = banco.ler(chave);
    const l = todos.filter((r) => !q || r.nome.toLowerCase().includes(q) || (so(q) && r[chave === 'clientes' ? 'cpf' : 'crm'].includes(so(q))));
    $('#qtdReg').textContent = todos.length;
    $('#lista').innerHTML = l.length ? l.map(descreve).join('') : '<div class="vazio">Nenhum registro encontrado.</div>';
  };
  $('#busca').oninput = listar; listar();
  $('#salvar').onclick = () => seguro(() => {
    const d = lerForm(campos); if (!d) return;
    const lista = banco.ler(chave);
    lista.push(chave === 'clientes' ? { ...d, cpf: so(d.cpf), cep: so(d.cep), celular: so(d.celular) } : d);
    if (!banco.gravar(chave, lista)) return;
    limparForm(campos); listar(); aviso(chave === 'clientes' ? 'Cliente salvo!' : 'Médico salvo!'); $('#f_' + campos[0].id).focus();
  });
}
const descCliente = (c) => '<div class="reg"><b>' + esc(c.nome) + '</b><span>CPF ' + MASCARAS.cpf(c.cpf) + ' · ' + esc(c.rua) + ', ' + esc(c.numero) + ' - ' + esc(c.bairro) + ', ' + esc(c.cidade) + ' · ' + MASCARAS.cel(c.celular) + '</span></div>';
const descMedico = (m) => '<div class="reg"><b>' + esc(m.nome) + '</b><span>CRM ' + esc(m.crm) + '/' + esc(m.uf) + '</span></div>';

/* ---------- TELA: Salvar pedido ---------- */
/* Lê a aba "Calcular preço" neste instante: retorna { valor, formula } ou null se o cálculo estiver incompleto */
function rascunhoAtual() {
  const e = entradaCalc(), r = calcularPreco(e); if (!r.ok) return null;
  return { valor: r.total, formula: { forma: CONFIG.formas[e.forma].nome, qtd: e.qtd, desc: e.desc,
    itens: e.itens.map((i) => ({ nome: CONFIG.substancias.find((s) => s.id === i.sub).nome, dose: i.dose, un: i.un })) } };
}
const textoFormula = (f) => f.qtd + ' ' + f.forma.toLowerCase() + ' — ' + f.itens.map((i) => i.nome + ' ' + String(i.dose).replace('.', ',') + ' ' + i.un).join('; ') + (f.desc ? '. Desconto de ' + String(f.desc).replace('.', ',') + '%' : '');

function renderPedido() {
  const rascunho = rascunhoAtual();
  $('#tela').innerHTML = '<div class="card">' +
    (rascunho
      ? '<p class="nota"><b>Fórmula puxada de “Calcular preço”</b><br>' + esc(textoFormula(rascunho.formula)) + '<br><button class="link" id="alterar">Alterar fórmula</button></p>'
      : '<p class="nota">Nenhuma fórmula completa em “Calcular preço”. Preencha-a para o valor vir automaticamente, ou digite o valor abaixo. <button class="link" id="alterar">Ir para Calcular preço</button></p>') +
    '<div class="grade">' + camposHTML(CAMPOS_PEDIDO) + '</div>' +
    '<div class="rodape"><span>* Campos obrigatórios</span><button class="botao" id="salvar">✓ Salvar pedido</button></div></div>';
  ligarCampos(CAMPOS_PEDIDO);
  $('#f_data').value = hoje();
  $('#alterar').onclick = () => ir('calcular');
  if (rascunho) { $('#f_valor').value = (rascunho.valor / 100).toFixed(2).replace('.', ','); $('#f_valor').readOnly = true; } // valor vem da calculadora
  $('#salvar').onclick = () => seguro(() => {
    const d = lerForm(CAMPOS_PEDIDO); if (!d) return;
    const rasc = rascunhoAtual(); // recalcula na hora de salvar, para nunca salvar valor desatualizado
    const cli = banco.ler('clientes').find((c) => c.cpf === so(d.cpf)), med = achaMedicos(d.crm)[0];
    const lista = banco.ler('pedidos');
    lista.push({ n: lista.reduce((m, p) => Math.max(m, p.n), 0) + 1, data: d.data, valor: rasc ? rasc.valor : Math.round(numero(d.valor.replace(/^R\$\s*/, '')) * 100),
      cpf: cli.cpf, cliente: cli.nome, crm: med.crm, uf: med.uf, medico: med.nome, formula: rasc ? rasc.formula : null });
    if (!banco.gravar('pedidos', lista)) return;
    calc = { forma: 'capsula', qtd: '30', desc: '', itens: [{ sub: '', dose: '', un: '' }] };
    aviso('Pedido salvo!'); ir('pedidos');
  });
}

/* ---------- TELA: Pedidos (consultar e excluir) ---------- */
function renderPedidos() {
  $('#tela').innerHTML = '<div class="card"><input id="busca" placeholder="Buscar por cliente, CPF ou nº do pedido" aria-label="Buscar pedidos"><div class="lista" id="lista"></div></div>';
  $('#busca').oninput = listarPedidos; listarPedidos();
  $('#lista').addEventListener('click', (e) => seguro(async () => {
    const b = e.target.closest('[data-excluir]'); if (!b) return;
    if (!(await confirmar('Excluir o pedido nº ' + b.dataset.excluir + '? Isso não pode ser desfeito.'))) return;
    if (banco.gravar('pedidos', banco.ler('pedidos').filter((p) => String(p.n) !== b.dataset.excluir))) { aviso('Pedido excluído.'); listarPedidos(); }
  }));
}
function listarPedidos() {
  const q = $('#busca').value.toLowerCase().trim();
  const l = banco.ler('pedidos').filter((p) => !q || p.cliente.toLowerCase().includes(q) || (so(q) && p.cpf.includes(so(q))) || String(p.n) === q).reverse();
  $('#lista').innerHTML = l.length ? l.map((p) => {
    const f = p.formula;
    return '<details class="pedido"><summary><span>Pedido nº ' + p.n + ' · ' + esc(p.cliente) + '<br><small>' + dataBR(p.data) + '</small></span><b>' + dinheiro(p.valor) + '</b></summary><div class="corpo">' +
      '<p><b>Cliente:</b> ' + esc(p.cliente) + ' (CPF ' + MASCARAS.cpf(p.cpf) + ')</p><p><b>Médico:</b> ' + esc(p.medico) + ' (CRM ' + esc(p.crm) + '/' + esc(p.uf) + ')</p>' +
      (f ? '<p><b>Fórmula:</b> ' + f.qtd + ' ' + esc(f.forma.toLowerCase()) + ' — ' + f.itens.map((i) => esc(i.nome) + ' ' + String(i.dose).replace('.', ',') + ' ' + esc(i.un)).join('; ') + (f.desc ? '. Desconto de ' + String(f.desc).replace('.', ',') + '%' : '') + '</p>' : '<p><b>Fórmula:</b> não anexada</p>') +
      '<button class="botao perigo" data-excluir="' + p.n + '">🗑 Excluir pedido</button></div></details>';
  }).join('') : '<div class="vazio">' + (q ? 'Nenhum pedido encontrado.' : 'Nenhum pedido salvo ainda.') + '</div>';
}

/* ---------- Navegação ---------- */
const TELAS = [
  { id: 'calcular', nome: 'Calcular preço', icone: '🧮', cor: '#d9c8ff', titulo: 'Cálculo de preço', sub: 'Monte a fórmula e confira o valor.', desenha: renderCalc },
  { id: 'clientes', nome: 'Clientes', icone: '👤', cor: '#a8dcf5', titulo: 'Novo cliente', sub: 'Preencha apenas os dados essenciais.', desenha: () => renderCadastro('clientes', CAMPOS_CLIENTE, 'Clientes cadastrados', 'Salvar cliente', descCliente) },
  { id: 'medicos', nome: 'Médicos', icone: '🩺', cor: '#ffc78f', titulo: 'Novo médico', sub: 'Cadastre o prescritor da fórmula.', desenha: () => renderCadastro('medicos', CAMPOS_MEDICO, 'Médicos cadastrados', 'Salvar médico', descMedico) },
  { id: 'pedido', nome: 'Salvar pedido', icone: '📋', cor: '#a6e5c4', titulo: 'Salvar pedido', sub: 'Vincule o cliente e o médico.', desenha: renderPedido },
  { id: 'pedidos', nome: 'Pedidos', icone: '🗂️', cor: '#f9bcd0', titulo: 'Pedidos salvos', sub: 'Consulte ou exclua pedidos.', desenha: renderPedidos }
];

function ir(id) {
  const t = TELAS.find((x) => x.id === id) || TELAS[0];
  document.querySelectorAll('#nav button').forEach((b) => b.classList.toggle('ativo', b.dataset.id === t.id));
  $('#titulo').textContent = t.titulo; $('#sub').textContent = t.sub; document.title = t.titulo + ' · Fórmula Farmácia';
  seguro(t.desenha); window.scrollTo(0, 0);
}

$('#nav').innerHTML = TELAS.map((t) => '<button data-id="' + t.id + '"><span class="ico" style="background:' + t.cor + '">' + t.icone + '</span><span>' + t.nome + '</span></button>').join('');
$('#nav').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) ir(b.dataset.id); });
ir('calcular');
