// Selecionamos o botão do menu e o próprio menu usando seus IDs.
const botaoMenu = document.getElementById('botaoMenu');
const menu = document.getElementById('menu');

// Quando o botão é clicado, adicionamos ou removemos a classe "aberto".
// Essa classe é responsável por mostrar o menu no celular.
botaoMenu.addEventListener('click', function () {
  menu.classList.toggle('aberto');

  // Troca o símbolo do botão para indicar se o menu está aberto ou fechado.
  if (menu.classList.contains('aberto')) {
    botaoMenu.textContent = '✕';
  } else {
    botaoMenu.textContent = '☰';
  }
});

// Selecionamos todos os links que estão dentro do menu.
const linksDoMenu = document.querySelectorAll('#menu a');

// Em telas pequenas, o menu fecha depois que um link é escolhido.
linksDoMenu.forEach(function (link) {
  link.addEventListener('click', function () {
    menu.classList.remove('aberto');
    botaoMenu.textContent = '☰';
  });
});

// Selecionamos o formulário e o local onde a mensagem será mostrada.
const formulario = document.getElementById('formulario');
const mensagem = document.getElementById('mensagem');

// Impedimos que o formulário recarregue a página.
formulario.addEventListener('submit', function (evento) {
  evento.preventDefault();

  // Pegamos o valor digitado no campo de e-mail.
  const email = document.getElementById('email').value;

  // Mostramos uma mensagem simples para o usuário.
  mensagem.textContent = 'Obrigado! Em breve enviaremos novidades para ' + email + '.';

  // Limpamos o campo depois do envio.
  formulario.reset();
});
