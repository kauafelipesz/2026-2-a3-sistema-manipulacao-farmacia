/**
 * SISTEMA DE GESTÃO DE FARMÁCIA DE MANIPULAÇÃO
 * 
 * Este script trata o cadastro de clientes, médicos, persistência em LocalStorage
 * e realiza o cálculo financeiro completo utilizando os parâmetros base do Java.
 */

// ============================================================================
// 1. DADOS DE ESTOQUE E PREÇOS (Portados e expandidos do código Java original)
// ============================================================================
const ESTOQUE_SUBSTANCIAS = [
    { id: 1, nome: "Paracetamol", quantidade: 1000.0, precoMin: 0.00002, porcentagemLucro: 400 },
    { id: 2, nome: "Dipirona", quantidade: 500.0, precoMin: 0.00003, porcentagemLucro: 300 },
    { id: 3, nome: "Dexametasona", quantidade: 200.0, precoMin: 0.00010, porcentagemLucro: 200 },
    { id: 4, nome: "Ibuprofeno", quantidade: 300.0, precoMin: 0.00004, porcentagemLucro: 100 },
    { id: 5, name: "Amoxicilina", quantidade: 400.0, precoMin: 0.00005, porcentagemLucro: 50 },
    { id: 6, nome: "Vitamina D3", quantidade: 1000.0, precoMin: 0.00008, porcentagemLucro: 250 }
];

const TAXA_MANIPULACAO_FIXA = 14.90; // Taxa de mão de obra visualizada no PDF

// Base de Dados Local (LocalStorage para manter persistência)
let bancoDados = {
    clientes: JSON.parse(localStorage.getItem('farmacia_clientes')) || [],
    medicos: JSON.parse(localStorage.getItem('farmacia_medicos')) || [],
    pedidos: JSON.parse(localStorage.getItem('farmacia_pedidos')) || []
};

// Estado da Fórmula Atual no Cálculo
let formulaAtual = {
    itens: [],
    valorSubstancias: 0,
    valorTotal: 0
};

// ============================================================================
// 2. INICIALIZAÇÃO DA APLICAÇÃO
// ============================================================================
document.addEventListener('DOMContentLoaded', () => {
    // Adiciona uma linha de substância inicial na tela de orçamentos
    adicionarLinhaSubstancia();
    
    // Atualiza listagem de pedidos gravados se existirem
    renderizarTabelaPedidos();

    // Define a data atual no input de data do pedido
    document.getElementById('ped-data').valueAsDate = new Date();
});

// NAVEGAÇÃO ENTRE TELAS (TABS)
function navegarPara(idTela) {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));

    document.getElementById(idTela).classList.add('active');
    
    // Marca o botão nav correspondente como ativo
    const btnMap = {
        'sec-calcular': 0,
        'sec-clientes': 1,
        'sec-medicos': 2,
        'sec-pedidos': 3
    };
    document.querySelectorAll('.nav-btn')[btnMap[idTela]].classList.add('active');
}

// ============================================================================
// 3. LÓGICA DO CÁLCULO DE ORÇAMENTO DE MANIPULADOS
// ============================================================================

/**
 * Adiciona um novo campo de seleção de substância no formulário dinâmico
 */
function adicionarLinhaSubstancia() {
    const container = document.getElementById('substances-list');
    const index = container.children.length;

    const row = document.createElement('div');
    row.className = 'substance-row';
    row.id = `substance-row-${index}`;

    // Monta as opções do Select dinamicamente
    let optionsHtml = `<option value="">Selecione o Ativo...</option>`;
    ESTOQUE_SUBSTANCIAS.forEach(sub => {
        optionsHtml += `<option value="${sub.id}">${sub.nome}</option>`;
    });

    row.innerHTML = `
        <select class="form-control sel-substancia" onchange="calcularOrcamento()">
            ${optionsHtml}
        </select>
        <input type="number" class="form-control input-dosagem" placeholder="Dose" min="1" oninput="calcularOrcamento()">
        <select class="form-control sel-unidade" onchange="calcularOrcamento()" style="max-width: 90px;">
            <option value="MG">MG</option>
            <option value="G">G</option>
            <option value="MCG">MCG</option>
        </select>
        <button type="button" class="btn-icon-danger" onclick="removerLinhaSubstancia('${row.id}')">
            <i class="fa-solid fa-trash"></i>
        </button>
    `;

    container.appendChild(row);
    atualizarContadorItens();
}

function removerLinhaSubstancia(rowId) {
    const row = document.getElementById(rowId);
    if (row) {
        row.remove();
        atualizarContadorItens();
        calcularOrcamento();
    }
}

function atualizarContadorItens() {
    const count = document.getElementById('substances-list').children.length;
    document.getElementById('item-count-badge').innerText = `${count} item(s)`;
}

function alterarQtd(delta) {
    const input = document.getElementById('qtd-capsulas');
    let val = parseInt(input.value) || 0;
    val += delta;
    if (val < 1) val = 1;
    input.value = val;
    calcularOrcamento();
}

/**
 * Executa a matemática completa de precificação baseada no algoritmo do código Java
 */
function calcularOrcamento() {
    const qtdCapsulas = parseInt(document.getElementById('qtd-capsulas').value) || 0;
    const descontoPorcentagem = parseFloat(document.getElementById('desconto-porcentagem').value) || 0;

    let custoTotal = 0;
    let valorLucroTotal = 0;
    let itensFormula = [];

    const rows = document.querySelectorAll('.substance-row');

    for (let row of rows) {
        const subId = row.querySelector('.sel-substancia').value;
        const dosagemVal = parseFloat(row.querySelector('.input-dosagem').value) || 0;
        const unidade = row.querySelector('.sel-unidade').value;

        if (!subId || dosagemVal <= 0) continue; // Pula validações incompletas durante digitação

        const substancia = ESTOQUE_SUBSTANCIAS.find(s => s.id == subId);
        if (!substancia) continue;

        // Converter dosagem inserida para Microgramas (MCG) como no Java
        let dosagemMcg = dosagemVal;
        if (unidade === "G") {
            dosagemMcg = dosagemVal * 1000000;
        } else if (unidade === "MG") {
            dosagemMcg = dosagemVal * 1000;
        }

        // Quantidade total consumida para o lote inteiro de cápsulas
        const quantidadeTotalMcg = dosagemMcg * qtdCapsulas;
        const estoqueMcg = substancia.quantidade * 1000000;

        // Proteção contra estouro de estoque sem crashar o app
        if (quantidadeTotalMcg > estoqueMcg) {
            mostrarToast(`Estoque insuficiente para ${substancia.nome}!`, 'error');
            return;
        }

        // Lógica de cálculo do Java: Custo = QtdMCG * PrecoMinimo
        const custoSubstancia = quantidadeTotalMcg * substancia.precoMin;
        const lucroSubstancia = (custoSubstancia * substancia.porcentagemLucro) / 100.0;

        custoTotal += custoSubstancia;
        valorLucroTotal += lucroSubstancia;

        itensFormula.push({
            nome: substancia.nome,
            dose: `${dosagemVal} ${unidade}`,
            valorFinalComponente: custoSubstancia + lucroSubstancia
        });
    }

    const valorBrutoSubstancias = custoTotal + valorLucroTotal;
    let valorTotalPedido = valorBrutoSubstancias + TAXA_MANIPULACAO_FIXA;

    // Aplicação de desconto caso informado pelo usuário
    let valorDesconto = 0;
    if (descontoPorcentagem > 0) {
        valorDesconto = (valorTotalPedido * descontoPorcentagem) / 100.0;
        valorTotalPedido -= valorDesconto;
    }

    // Guarda o estado atual recalculado
    formulaAtual = {
        itens: itensFormula,
        qtdCapsulas: qtdCapsulas,
        valorSubstancias: valorBrutoSubstancias,
        valorTotal: valorTotalPedido
    };

    // Atualiza os valores na interface do usuário (UI)
    document.getElementById('resumo-substancias-valor').innerText = `R$ ${valorBrutoSubstancias.toFixed(2)}`;
    document.getElementById('resumo-qtd-label').innerText = `${qtdCapsulas} cápsulas`;
    document.getElementById('resumo-total').innerText = `R$ ${valorTotalPedido.toFixed(2)}`;
    document.getElementById('ped-valor-total').innerText = `R$ ${valorTotalPedido.toFixed(2)}`;

    // Exibe ou oculta a linha de desconto no painel
    const linhaDesc = document.getElementById('linha-desconto');
    if (descontoPorcentagem > 0) {
        linhaDesc.style.display = 'flex';
        document.getElementById('resumo-desconto-valor').innerText = `- R$ ${valorDesconto.toFixed(2)}`;
    } else {
        linhaDesc.style.display = 'none';
    }
}

// ============================================================================
// 4. CADASTRO DE CLIENTES E MÉDICOS COM VALIDAÇÕES
// ============================================================================

function salvarCliente(event) {
    event.preventDefault(); // Impede recarregamento da página

    const cpf = document.getElementById('cli-cpf').value.trim();
    const nome = document.getElementById('cli-nome').value.trim();
    const celular = document.getElementById('cli-celular').value.trim();

    if (!cpf || !nome || !celular) {
        mostrarToast("Preencha todos os campos obrigatórios do Cliente!", "error");
        return;
    }

    const novoCliente = {
        cpf,
        nome,
        cep: document.getElementById('cli-cep').value,
        bairro: document.getElementById('cli-bairro').value,
        rua: document.getElementById('cli-rua').value,
        cidade: document.getElementById('cli-cidade').value,
        numero: document.getElementById('cli-numero').value,
        celular
    };

    bancoDados.clientes.push(novoCliente);
    localStorage.setItem('farmacia_clientes', JSON.stringify(bancoDados.clientes));

    mostrarToast("Cliente cadastrado com sucesso!", "success");
    document.getElementById('form-cliente').reset();
}

function salvarMedico(event) {
    event.preventDefault();

    const crm = document.getElementById('med-crm').value.trim();
    const nome = document.getElementById('med-nome').value.trim();
    const uf = document.getElementById('med-uf').value;

    if (!crm || !nome || !uf) {
        mostrarToast("Preencha todos os campos obrigatórios do Médico!", "error");
        return;
    }

    const novoMedico = { crm, nome, uf };

    bancoDados.medicos.push(novoMedico);
    localStorage.setItem('farmacia_medicos', JSON.stringify(bancoDados.medicos));

    mostrarToast("Médico cadastrado com sucesso!", "success");
    document.getElementById('form-medico').reset();
}

// ============================================================================
// 5. REGISTRO E CONSULTA DE PEDIDOS
// ============================================================================

function prepararSalvarPedido() {
    if (formulaAtual.itens.length === 0) {
        mostrarToast("Adicione pelo menos uma substância antes de continuar!", "error");
        return;
    }
    navegarPara('sec-pedidos');
}

function salvarPedidoFinal(event) {
    event.preventDefault();

    const cpfCliente = document.getElementById('ped-cpf-cliente').value.trim();
    const crmMedico = document.getElementById('ped-crm-medico').value.trim();
    const dataPedido = document.getElementById('ped-data').value;

    // Validação de existência do Cliente e Médico
    const clienteExiste = bancoDados.clientes.some(c => c.cpf === cpfCliente);
    const medicoExiste = bancoDados.medicos.some(m => m.crm === crmMedico);

    if (!clienteExiste) {
        mostrarToast("Cliente não encontrado! Cadastre o cliente primeiro.", "error");
        return;
    }

    if (!medicoExiste) {
        mostrarToast("Médico não encontrado! Cadastre o médico primeiro.", "error");
        return;
    }

    const novoPedido = {
        id: Date.now(),
        data: dataPedido,
        cpfCliente,
        crmMedico,
        itens: formulaAtual.itens,
        valorTotal: formulaAtual.valorTotal
    };

    bancoDados.pedidos.push(novoPedido);
    localStorage.setItem('farmacia_pedidos', JSON.stringify(bancoDados.pedidos));

    mostrarToast("Pedido gravado com sucesso!", "success");
    renderizarTabelaPedidos();
    document.getElementById('form-pedido').reset();
}

/**
 * Renderiza dinamicamente a tabela de pedidos cadastrados
 */
function renderizarTabelaPedidos() {
    const tbody = document.getElementById('tabela-pedidos-body');
    tbody.innerHTML = '';

    if (bancoDados.pedidos.length === 0) {
        tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;">Nenhum pedido cadastrado ainda.</td></tr>`;
        return;
    }

    bancoDados.pedidos.forEach(p => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>#${p.id.toString().slice(-4)}</td>
            <td>${p.data}</td>
            <td>${p.cpfCliente}</td>
            <td>${p.crmMedico}</td>
            <td><strong>R$ ${p.valorTotal.toFixed(2)}</strong></td>
            <td>
                <button class="btn-primary" style="padding: 4px 8px;" onclick="visualizarPedido(${p.id})">
                    <i class="fa-solid fa-eye"></i>
                </button>
                <button class="btn-icon-danger" style="width:28px; height:28px;" onclick="excluirPedido(${p.id})">
                    <i class="fa-solid fa-trash"></i>
                </button>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

function excluirPedido(id) {
    if (confirm("Tem certeza que deseja excluir este pedido?")) {
        bancoDados.pedidos = bancoDados.pedidos.filter(p => p.id !== id);
        localStorage.setItem('farmacia_pedidos', JSON.stringify(bancoDados.pedidos));
        renderizarTabelaPedidos();
        mostrarToast("Pedido removido com sucesso!", "success");
    }
}

function visualizarPedido(id) {
    const pedido = bancoDados.pedidos.find(p => p.id === id);
    if (!pedido) return;

    const modalBody = document.getElementById('modal-body-content');
    let itensHtml = pedido.itens.map(i => `<li>${i.nome} - ${i.dose}</li>`).join('');

    modalBody.innerHTML = `
        <p><strong>Data:</strong> ${pedido.data}</p>
        <p><strong>CPF Cliente:</strong> ${pedido.cpfCliente}</p>
        <p><strong>CRM Médico:</strong> ${pedido.crmMedico}</p>
        <br>
        <h4>Composição da Fórmula:</h4>
        <ul>${itensHtml}</ul>
        <br>
        <h3>Valor Total: R$ ${pedido.valorTotal.toFixed(2)}</h3>
    `;

    document.getElementById('modal-pedido-id').innerText = `#${pedido.id.toString().slice(-4)}`;
    document.getElementById('modal-detalhes').classList.remove('hidden');
}

function fecharModal() {
    document.getElementById('modal-detalhes').classList.add('hidden');
}

// SISTEMA DE NOTIFICAÇÃO SEM CRASH EM CASO DE ERROS
function mostrarToast(mensagem, tipo = 'success') {
    const toast = document.getElementById('toast-notification');
    toast.innerText = mensagem;
    toast.className = `toast ${tipo}`;
    
    setTimeout(() => {
        toast.className = 'toast hidden';
    }, 4000);
}