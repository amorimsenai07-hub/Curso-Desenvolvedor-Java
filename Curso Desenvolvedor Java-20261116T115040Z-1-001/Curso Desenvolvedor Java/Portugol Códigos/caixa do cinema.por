/*Um cinema local quer automatizar a venda de ingressos na bilheteria. Crie um
programa em Portugol que:
1. Pergunte quantos ingressos o cliente deseja comprar.
2. Para cada ingresso, pergunte a idade do comprador (pois crianças pagam
meia-entrada e idosos também).
3. Considere que o valor do ingresso inteiro é de R$ 30,00:
○ Pessoas com menos de 12 anos ou com 60 anos ou mais pagam meia
(R$ 15,00).
○ Demais idades pagam inteira (R$ 30,00).
4. Ao final, o programa deve exibir o valor total arrecadado por aquela compra
e quantos ingressos de meia e de inteira foram vendidos.*/


programa
{
	funcao inicio()
	{
		// Declaração de variáveis
		inteiro quantidade_ingressos
		inteiro idade
		inteiro meias_vendidas = 0
		inteiro inteiras_vendidas = 0
		real valor_total = 0.0

		// 1. Pergunta a quantidade de ingressos
		escreva("Quantos ingressos o cliente deseja comprar? ")
		leia(quantidade_ingressos)

		// 2. Laço de repetição para cada ingresso
		para (inteiro i = 1; i <= quantidade_ingressos; i++)
		{
			escreva("Digite a idade do comprador do ingresso ", i, ": ")
			leia(idade)

			// 3. Verificação da idade para aplicar o valor correspondente
			se (idade < 12 ou idade >= 60)
			{
				meias_vendidas = meias_vendidas + 1
				valor_total = valor_total + 15.00
			}
			senao
			{
				inteiras_vendidas = inteiras_vendidas + 1
				valor_total = valor_total + 30.00
			}
		}

		// 4. Exibição dos resultados finais
		escreva("\n========================================")
		escreva("\n           RESUMO DA COMPRA             ")
		escreva("\n========================================")
		escreva("\nIngressos Meia-Entrada vendidos: ", meias_vendidas)
		escreva("\nIngressos Inteira vendidos: ", inteiras_vendidas)
		escreva("\nValor total arrecadado: R$ ", valor_total)
		escreva("\n========================================\n")
	}
}
