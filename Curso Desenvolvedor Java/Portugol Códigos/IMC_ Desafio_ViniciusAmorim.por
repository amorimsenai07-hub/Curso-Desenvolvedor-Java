programa
{
	funcao inicio()
	{
		// 1.variáveis 
		real peso, altura, imc

		// Exibe a Tabela Oficial de IMC para o usuário se orientar
		escreva("==================================================\n")
		escreva("               TABELA DE REFERÊNCIA IMC           \n")
		escreva("==================================================\n")
		escreva(" Menos de 18.5      | Abaixo do peso\n")
		escreva(" Entre 18.5 e 24.9  | Peso normal\n")
		escreva(" Entre 25.0 e 29.9  | Sobrepeso\n")
		escreva(" Entre 30.0 e 34.9  | Obesidade Grau I\n")
		escreva(" Entre 35.0 e 39.9  | Obesidade Grau II\n")
		escreva(" 40.0 ou mais       | Obesidade Grau III\n")
		escreva("==================================================\n\n")

		// 2. Entrada de dados
		escreva("Digite o seu peso em kg (Ex: 70.5): ")
		leia(peso)

		escreva("Digite a sua altura em metros (Ex: 1.75): ")
		leia(altura)

		// 3. Cálculo do IMC (IMC = Peso / (Altura * Altura)
		imc = peso / (altura * altura)

		// Exibe o valor do IMC formatado
		escreva("\nSeu IMC atual é: ", imc, "\n")

		// 4. Classificação do resultado com base nas faixas de IMC
		se (imc < 18.5)
		{
			escreva("Classificação: Abaixo do peso\n")
		}
		senao se (imc >= 18.5 e imc < 25.0)
		{
			escreva("Classificação: Peso normal\n")
		}
		senao se (imc >= 25.0 e imc < 30.0)
		{
			escreva("Classificação: Sobrepeso\n")
		}
		senao se (imc >= 30.0 e imc < 35.0)
		{
			escreva("Classificação: Obesidade Grau I\n")
		}
		senao se (imc >= 35.0 e imc < 40.0)
		{
			escreva("Classificação: Obesidade Grau II\n")
		}
		senao
		{
			escreva("Classificação: Obesidade Grau III\n")
		}

		escreva("\n===========================\n")
	}
}
