
import java.util.Scanner;
import java.util.ArrayList;
import java.util.Arrays;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);

        /*
        --------------------------------------------------
        Array Lists
        --------------------------------------------------
        */

        // Parte de Cadastro das Substâncias:
        ArrayList<String> cadastroSubstanciaNome = new ArrayList<>();
        ArrayList<Double> cadastroSubstanciaQuantidade = new ArrayList<>();
        ArrayList<Double> cadastroSubstanciaPrecoMin = new ArrayList<>();
        ArrayList<Integer> cadastroSubstanciaPorcentagemLucro = new ArrayList<>();

        // Parte de Cadastro do cliente:
        ArrayList<String> cadastroClienteNome = new ArrayList<>();
        ArrayList<String> cadastroClienteCpf = new ArrayList<>();
        ArrayList<String> cadastroClienteBairro = new ArrayList<>();
        ArrayList<String> cadastroClienteRua = new ArrayList<>();
        ArrayList<String> cadastroClienteNumeroRua = new ArrayList<>();
        ArrayList<String> cadastroClienteNumeroTel = new ArrayList<>();

        // Cadastro dos pedidos para gerar a nota fiscal:
        ArrayList<String> pedidoClienteCpf = new ArrayList<>();
        ArrayList<String> pedidoMedicoCrm = new ArrayList<>();
        ArrayList<String> pedidoEmbalagemQuatidade = new ArrayList<>();
        ArrayList<ArrayList<String>> pedidoSubstancias = new ArrayList<>();
        ArrayList<ArrayList<Double>> pedidoSubstanciasDosagem = new ArrayList<>();
        ArrayList<String> pedidoeSubstanciasIndex = new ArrayList<>();
        ArrayList<String> pedidoData = new ArrayList<>();
        ArrayList<Double> pedidoValorFinal = new ArrayList<>();

        /*
        --------------------------------------------------
        Variáveis
        --------------------------------------------------
        */

        int tempQuantidadeCapsulas = 0;
        int tempEscolhaSubstancia = 0;
        int tempListar = 1;
        int tempDosagem = 0;
        int tempUnidadeMedida = 0;
        int tempAdicionarSubstancia = 0;
        int tempIndex;
        int tempPorcentagemLucro;
        int tempProcuraCpf;
        int tempProcuraCpfOk = 0;
        int tempRespmMenu;

        String tempCadastroClienteCpf = "";
        String tempCadastroClienteNome = "";
        String tempcadastroClienteBairro = "";
        String tempcadastroClienteRua = "";
        String tempcadastroClienteNumeroRua = "";
        String tempcadastroClienteNumeroTel = "";

        double custoTotal = 0;
        double valorLucro = 0;
        double lucroSubstancia = 0;
        double quantidadeTotalMcg;
        double estoqueMcg;
        double precoMinimo;
        double quantidadeEstoque;
        double dosagemMcg;
        double custoSubstancia;
        double valorFinal;

        cadastroSubstanciaNome.addAll(Arrays.asList(
                "Paracetamol", "Dipirona", "Dexametasona",
                "Loratadina", "Amoxicilina"));

        cadastroSubstanciaQuantidade.addAll(Arrays.asList(
                1000.0, 500.0, 200.0, 300.0, 400.0));

        cadastroSubstanciaPrecoMin.addAll(Arrays.asList(
                0.0000004, 0.0000003, 0.00005,
                0.00005, 0.000004));

        cadastroSubstanciaPorcentagemLucro.addAll(Arrays.asList(
                200, 200, 200, 200, 200));

        cadastroClienteCpf.addAll(Arrays.asList(
                "1", "2", "3", "4", "5", "6", "7"));

        cadastroClienteNome.addAll(Arrays.asList(
                "André Silva", "Brayan Piero", "Cauã Soares",
                "John Rocha", "Kauã Felipe", "Lucas de Souza",
                "Samira Martins"));

        cadastroClienteBairro.addAll(Arrays.asList(
                "B1", "B2", "B3", "B4", "B5", "B6", "B7"));

        cadastroClienteRua.addAll(Arrays.asList(
                "R1", "R2", "R3", "R4", "R5", "R6", "R7"));

        cadastroClienteNumeroRua.addAll(Arrays.asList(
                "N1", "N2", "N3", "N4", "N5", "N6", "N7"));

        cadastroClienteNumeroTel.addAll(Arrays.asList(
                "T1", "T2", "T3", "T4", "T5", "T6", "T7"));

        // Ciclo de repetição - Realizar novo pedido

        do {

            custoTotal = 0;
            valorLucro = 0;
            tempProcuraCpfOk = 0;

            // Listas temporárias do pedido atual

            ArrayList<String> tempSubstancias = new ArrayList<>();
            ArrayList<Double> tempDosagens = new ArrayList<>();

            /*
            --------------------------------------------------
            Calcular preço
            --------------------------------------------------
            */

            System.out.println("__________________________________________________");
            System.out.println("---~> Cotar medicamento: <~---");
            System.out.println("__________________________________________________");

            // Quantidade de cápsulas

            System.out.println("Digite a quantidade de cápsulas que deseja cotar: ");
            tempQuantidadeCapsulas = sc.nextInt();

            System.out.println("__________________________________________________");

            // Ciclo de repetição - Adicionar Substâncias e Dosagens

            do {

                // Listar todas as substâncias cadastradas

                System.out.println("Substâncias Cadastradas:");
                System.out.println("");

                tempListar = 1;

                for (String i : cadastroSubstanciaNome) {
                    System.out.println("[" + tempListar + "] " + i);
                    tempListar++;
                    System.out.println("");
                }

                System.out.println("Escolha a Substância: ");
                tempEscolhaSubstancia = sc.nextInt();

                // Perguntar unidade de medida

                System.out.println("__________________________________________________");

                System.out.println("Digite a unidade de medida:");
                System.out.println("[1] G");
                System.out.println("[2] MG");
                System.out.println("[3] MCG");
                tempUnidadeMedida = sc.nextInt();

                // Perguntar dosagem

                System.out.println("__________________________________________________");
                System.out.println("Digite a dosagem:");
                tempDosagem = sc.nextInt();

                // Calcular preço - Pegar dados necessários

                tempIndex = tempEscolhaSubstancia - 1;
                precoMinimo = cadastroSubstanciaPrecoMin.get(tempIndex);
                tempPorcentagemLucro = cadastroSubstanciaPorcentagemLucro.get(tempIndex);
                quantidadeEstoque = cadastroSubstanciaQuantidade.get(tempIndex);
                dosagemMcg = tempDosagem;

                // Calcular preço - Corrigir unidade de medida

                if (tempUnidadeMedida == 1) {
                    dosagemMcg = tempDosagem * 1000000.0;
                } else if (tempUnidadeMedida == 2) {
                    dosagemMcg = tempDosagem * 1000.0;
                }

                // Calcular preço - Calcular quantidade necessária

                quantidadeTotalMcg = dosagemMcg * tempQuantidadeCapsulas;
                estoqueMcg = quantidadeEstoque * 1000000;

                // Calcular preço - Calcular preço e salvar

                custoSubstancia = quantidadeTotalMcg * precoMinimo;

                custoTotal += custoSubstancia;
                lucroSubstancia = custoSubstancia * tempPorcentagemLucro / 100.0;

                valorLucro += lucroSubstancia;

                // Salvar substância e dosagem temporariamente

                tempSubstancias.add(cadastroSubstanciaNome.get(tempIndex));
                tempDosagens.add(dosagemMcg);

                // Perguntar se o usuário deseja adicionar outra substância

                System.out.println("__________________________________________________");

                System.out.println("Deseja adicionar outra substância?");
                System.out.println("[1] Sim");
                System.out.println("[2] Não");
                tempAdicionarSubstancia = sc.nextInt();

            } while (tempAdicionarSubstancia == 1);

            valorFinal = custoTotal + valorLucro;

            System.out.println("");
            System.out.println("____________________$$$$$$$$$$____________________");

            System.out.println("Valor de custo das substâncias: R$ " + custoTotal);
            System.out.println("Valor de lucro sobre as substâncias: R$ " + valorLucro);
            System.out.println("Valor final do pedido: R$ " + valorFinal);

            System.out.println("____________________$$$$$$$$$$____________________");
            System.out.println("");



            // Procurar Cliente



            // Perguntar se o usuário deseja procurar um cliente no banco de dados

            System.out.println("Deseja procurar o CPF no banco de dados?");
            System.out.println("[1] Sim");
            System.out.println("[2] Não");
            tempProcuraCpf = sc.nextInt();

            do {

                if (tempProcuraCpf == 1) {

                    // Procurar cpf no banco de dados

                    System.out.println("__________________________________________________");
                    System.out.println("Clientes Cadastrados:");
                    System.out.println("");

                    for (int i = 0; i < cadastroClienteCpf.size(); i++) {
                        System.out.println("[" + (i + 1) + "] " + "Nome:" + cadastroClienteNome.get(i));
                        System.out.println("    CPF:" + cadastroClienteCpf.get(i));
                        System.out.println("");
                    }

                    System.out.println("---~> Digite o CPF do cliente: <~---");
                    tempCadastroClienteCpf = sc.next();

                    for (int i = 0; i < cadastroClienteCpf.size(); i++) {

                        if (cadastroClienteCpf.get(i).equals(tempCadastroClienteCpf)) {

                            System.out.println("");
                            System.out.println("********** CPF encontrado! **********");
                            System.out.println("");

                            System.out.println("Nome: " + cadastroClienteNome.get(i));
                            System.out.println("Bairro: " + cadastroClienteBairro.get(i));
                            System.out.println("Nome da rua: " + cadastroClienteRua.get(i));
                            System.out.println("Número da casa: " + cadastroClienteNumeroRua.get(i));

                            tempProcuraCpfOk = 1;
                        }
                    }

                    if (tempProcuraCpfOk != 1) {

                        System.out.println("");
                        System.out.println("********** CPF não encontrado! **********");
                        System.out.println("");

                        tempProcuraCpf = 2;
                    }

                } else if (tempProcuraCpf == 2) {

                    // Cadastrar cpf no banco de dados

                    System.out.println("__________________________________________________");
                    System.out.println("---~> Cadastro do cliente: <~---");
                    System.out.println("__________________________________________________");

                    sc.nextLine();

                    System.out.println("Insira o nome do cliente:");
                    tempCadastroClienteNome = sc.nextLine();

                    System.out.println("Insira o bairro do cliente:");
                    tempcadastroClienteBairro = sc.nextLine();

                    System.out.println("Insira a rua do cliente:");
                    tempcadastroClienteRua = sc.nextLine();

                    System.out.println("Insira o número do cliente:");
                    tempcadastroClienteNumeroRua = sc.nextLine();

                    System.out.println("Insira o CPF do cliente:");
                    tempCadastroClienteCpf = sc.nextLine();

                    cadastroClienteNome.add(tempCadastroClienteNome);
                    cadastroClienteBairro.add(tempcadastroClienteBairro);
                    cadastroClienteRua.add(tempcadastroClienteRua);
                    cadastroClienteNumeroRua.add(tempcadastroClienteNumeroRua);
                    cadastroClienteCpf.add(tempCadastroClienteCpf);

                    tempProcuraCpfOk = 1;

                } else {

                    System.out.println("Opção inválida!");
                    System.out.println("[1] Procurar CPF");
                    System.out.println("[2] Cadastrar cliente");
                    tempProcuraCpf = sc.nextInt();
                }

            } while (tempProcuraCpfOk != 1);


            // Salvar Pedido



            pedidoClienteCpf.add(tempCadastroClienteCpf);
            pedidoEmbalagemQuatidade.add(String.valueOf(tempQuantidadeCapsulas));
            pedidoSubstancias.add(tempSubstancias);
            pedidoSubstanciasDosagem.add(tempDosagens);
            pedidoValorFinal.add(valorFinal);

            System.out.println("");
            System.out.println("********** Pedido salvo com sucesso! **********");

            // Print final - Encontrar o índice do cliente

            int indexCliente = cadastroClienteCpf.indexOf(tempCadastroClienteCpf);

            if (indexCliente != -1) {

                System.out.println("__________________________________________________");
                System.out.println("RESUMO DO ORÇAMENTO");
                System.out.println("Custo total: R$ " + custoTotal);
                System.out.println("Lucro total: R$ " + valorLucro);
                System.out.println("Valor final do pedido: R$ " + valorFinal);
                System.out.println("Nome do cliente: " + cadastroClienteNome.get(indexCliente));
                System.out.println("Bairro do cliente: " + cadastroClienteBairro.get(indexCliente));
                System.out.println("Rua do cliente: " + cadastroClienteRua.get(indexCliente));
                System.out.println("Número do cliente: " + cadastroClienteNumeroRua.get(indexCliente));

            } else {
                System.out.println("Cliente não encontrado!");
            }

            System.out.println("__________________________________________________");


            // Criação do menu


            do {

                System.out.println("--------------MENU----------------");
                System.out.println("[1] Ver pedidos salvos");
                System.out.println("[2] Realizar novo pedido");
                System.out.println("[3] Sair");

                tempRespmMenu = sc.nextInt();

                if (tempRespmMenu == 1) {

                    for (int i = 0; i < pedidoClienteCpf.size(); i++) {

                        System.out.println("__________________________________________________");
                        System.out.println("Pedido número: " + (i + 1));

                        System.out.println("CPF: " + pedidoClienteCpf.get(i));

                        // Encontrar o cliente relacionado ao pedido

                        indexCliente = cadastroClienteCpf.indexOf(pedidoClienteCpf.get(i));

                        if (indexCliente != -1) {
                            System.out.println("Nome: " + cadastroClienteNome.get(indexCliente));
                        } else {
                            System.out.println("Cliente não encontrado!");
                        }

                        System.out.println("Quantidade de cápsulas: " + pedidoEmbalagemQuatidade.get(i));

                        System.out.println("Substâncias:");

                        for (int j = 0; j < pedidoSubstancias.get(i).size(); j++) {

                            System.out.println(
                                    pedidoSubstancias.get(i).get(j)
                                            + " - "
                                            + pedidoSubstanciasDosagem.get(i).get(j)
                                            + " MCG"
                            );
                        }

                        System.out.printf("Valor final: R$ %.2f%n", pedidoValorFinal.get(i));

                        System.out.println("__________________________________________________");
                    }

                } else if (tempRespmMenu == 3) {

                    System.out.println("Encerrando o sistema...");

                } else if (tempRespmMenu != 2) {

                    System.out.println("Opção inválida!");
                }

            } while (tempRespmMenu != 2 && tempRespmMenu != 3);

        } while (tempRespmMenu == 2);

    }
}
