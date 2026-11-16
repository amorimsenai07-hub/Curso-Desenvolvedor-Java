 /*Um parque de diversões tem regras rígidas de segurança para a entrada em um
brinquedo radical. Para que um visitante possa entrar, ele precisa atender a duas
condições simultâneas:
1. Ter uma altura mínima de 1, 40 metros.
2. Ter uma idade mínima de 12 anos completos.
O seu objetivo é criar um algoritmo que receba a altura e a idade do visitante e
informe se ele pode ou não brincar. Se não puder, o sistema deve explicar o motivo
(se foi por causa da altura, da idade ou de ambos).*/


programa {
  funcao inicio() {

    inteiro idade
    real altura

    escreva("Digite sua Idade: ")
    leia (idade)

    escreva("Digite sua altura: ")
    leia (altura)

    se (idade >=12 e altura >=1.40) {

    escreva("Voce pode brincar")
    
    }
    senao se (idade <12 e altura>=1.40) {
     escreva("Voce nao tem idade")
    }
     senao se  (idade >=12 e altura<1.40) {
     escreva("Voce nao tem altura") 
     }

    senao {
    escreva("Voce nao pode brincar por nao ter idade e nem altura")
    }
    
  }
}
