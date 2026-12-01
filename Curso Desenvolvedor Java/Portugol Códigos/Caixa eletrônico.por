programa
{
	funcao inicio()
	{
		// PASSO 1: Definimos o saldo inicial da conta como R$ 1.000,00
		real saldo = 1000.00
		real valorSaque

		escreva("=== BEM-VINDO AO CAIXA ELETRÔNICO ===\n")
		escreva("Saldo disponível: R$ ", saldo, "\n")
		escreva("Dica: Digite 0 a qualquer momento se quiser encerrar e sair.\n")
		escreva("=====================================\n\n")

		// PASSO 5: O laço 'enquanto' repetirá o processo enquanto o saldo for maior que zero
		enquanto (saldo > 0)
		{
			// PASSO 2: Solicita ao usuário o valor que deseja sacar
			escreva("Digite o valor do saque: R$ ")
			leia(valorSaque)

			// PASSO 5 (Continuação): Verifica se o usuário digitou o comando de saída (0)
			se (valorSaque == 0)
			{
				escreva("\nVocê escolheu sair.\n")
				pare // O comando 'pare' interrompe o laço imediatamente
			}
			
			// PASSO 4: Se o valor digitado for negativo, avisa que é inválido
			senao se (valorSaque < 0)
			{
				escreva("Erro: Valor inválido! Digite um valor positivo.\n\n")
			}
			
			// PASSO 3: Se o valor do saque for maior que o dinheiro que restou na conta
			senao se (valorSaque > saldo)
			{
				escreva("Erro: Saldo insuficiente! Seu saldo atual é de R$ ", saldo, "\n\n")
			}
			
			// Se o valor passou por todos os testes acima, ele é válido e há saldo disponível
			senao
			{
				// Deduz o valor sacado do saldo atual
				saldo = saldo - valorSaque
				escreva("Saque de R$ ", valorSaque, " realizado com sucesso!\n")
				escreva("Saldo atualizado: R$ ", saldo, "\n\n")
			}
		}

		// PASSO 6: Quando o saldo zerar ou o usuário sair, exibe a mensagem final e o saldo restante
		escreva("-------------------------------------\n")
		escreva("Sessão encerrada.\n")
		escreva("Saldo final restante na conta: R$ ", saldo, "\n")
		escreva("Obrigado por utilizar nossos serviços!\n")
	}
}
