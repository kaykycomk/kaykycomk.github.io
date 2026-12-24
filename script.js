(function () {
  var $ = function (id) { return document.getElementById(id); };
  $('ano').textContent = new Date().getFullYear();
  var semMovimento = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------- Gôndola ---------- */
  var grade = $('etiquetas');
  var produtos = Array.from(grade.children).map(function (el) {
    return { el: el, id: Number(el.dataset.id), nome: el.querySelector('.nome').textContent, preco: Number(el.dataset.preco), qtd: Number(el.dataset.qtd) };
  });
  var reais = function (v) { return 'R$ ' + v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };
  var valor = function (p) { return p.preco * p.qtd; };
  var emLista = function (nomes) { return nomes.slice(0, -1).join(', ') + ' e ' + nomes[nomes.length - 1]; };
  var nomes = function (lista) { return emLista(lista.map(function (p) { return p.nome; })); };
  var noEstoque = function (p) { return p.qtd + ' no estoque'; };

  var perguntas = {
    tudo: {
      sql: 'SELECT * FROM produtos;',
      escolher: function () { return []; },
      texto: function () { return produtos.length + ' produtos na ordem do cadastro, sem nenhuma resposta ainda.'; },
      info: noEstoque
    },
    acabando: {
      sql: 'SELECT nome, qtd FROM produtos\nWHERE qtd <= 2\nORDER BY qtd, preco DESC;',
      escolher: function () {
        return produtos.filter(function (p) { return p.qtd <= 2; }).sort(function (a, b) { return a.qtd - b.qtd || b.preco - a.preco; });
      },
      texto: function (l) { return 'Repor primeiro: ' + nomes(l) + '. Só restam 2 de cada.'; },
      info: noEstoque
    },
    valor: {
      sql: 'SELECT nome, preco * qtd AS valor FROM produtos\nORDER BY valor DESC\nLIMIT 5;',
      escolher: function () { return produtos.slice().sort(function (a, b) { return valor(b) - valor(a); }).slice(0, 5); },
      texto: function (l) {
        var soma = function (x) { return x.reduce(function (s, p) { return s + valor(p); }, 0); };
        return 'Só 5 dos ' + produtos.length + ' produtos concentram ' + Math.round(soma(l) / soma(produtos) * 100) + '% do valor em estoque. ' + l[0].nome + ' lideram, com ' + reais(valor(l[0])) + '.';
      },
      info: function (p) { return reais(valor(p)) + ' ao todo'; }
    },
    caros: {
      sql: 'SELECT nome, preco FROM produtos\nORDER BY preco DESC\nLIMIT 5;',
      escolher: function () { return produtos.slice().sort(function (a, b) { return b.preco - a.preco; }).slice(0, 5); },
      texto: function (l) { return 'Os mais caros são ' + nomes(l) + '.'; },
      info: noEstoque
    }
  };

  function perguntar(qual) {
    var p = perguntas[qual], certos = p.escolher();
    var ordem = certos.concat(produtos.filter(function (x) { return certos.indexOf(x) < 0; }));
    var antes = new Map(produtos.map(function (x) { return [x.el, x.el.getBoundingClientRect()]; }));

    ordem.forEach(function (x) {
      x.el.className = !certos.length ? '' : certos.indexOf(x) >= 0 ? 'certo' : 'fora';
      x.el.querySelector('.info').textContent = p.info(x);
      grade.appendChild(x.el);
    });
    $('resposta').textContent = p.texto(certos);
    $('sql').textContent = p.sql;
    document.querySelectorAll('[data-pergunta]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.dataset.pergunta === qual));
    });

    if (semMovimento.matches || !grade.animate) return;
    // Cada etiqueta desliza do lugar antigo para o novo
    ordem.forEach(function (x) {
      var a = antes.get(x.el);
      x.el.getAnimations().forEach(function (an) { an.cancel(); });
      var d = x.el.getBoundingClientRect(), dx = a.left - d.left, dy = a.top - d.top;
      if (dx || dy) x.el.animate([{ transform: 'translate(' + dx + 'px,' + dy + 'px)' }, { transform: 'none' }], { duration: 520, easing: 'cubic-bezier(.2,.8,.2,1)' });
    });
  }
  document.querySelectorAll('[data-pergunta]').forEach(function (b) {
    b.addEventListener('click', function () { perguntar(b.dataset.pergunta); });
  });

  /* ---------- CPF: mesmas regras do sistema de promoção ---------- */
  var digitos = function (v) { return v.replace(/\D/g, ''); };
  var formatar = function (v) {
    return digitos(v).slice(0, 11).replace(/^(\d{3})(\d)/, '$1.$2').replace(/^(\d{3})\.(\d{3})(\d)/, '$1.$2.$3').replace(/\.(\d{3})(\d)/, '.$1-$2');
  };
  var ocultar = function (d) { return '***.' + d.slice(3, 6) + '.' + d.slice(6, 9) + '-**'; };
  var zeros = function (v, n) { var d = digitos(v).replace(/^0+(?=\d)/, ''); return d && d.padStart(n, '0'); };
  function conta(d, n) {
    var soma = 0;
    for (var i = 0; i < n; i++) soma += Number(d[i]) * (n + 1 - i);
    var resto = (soma * 10) % 11;
    return { soma: soma, resto: resto, digito: resto === 10 ? 0 : resto };
  }
  function validarCPF(d) {
    if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
    return conta(d, 9).digito === Number(d[9]) && conta(d, 10).digito === Number(d[10]);
  }

  /* ---------- Demonstração da promoção ---------- */
  var EXEMPLO = { ecf: '002', cupom: '000301', cpf: '12345678909' };
  var registros = [{ ecf: '001', cupom: '000118', cpf: '11144477735' }, { ecf: '003', cupom: '000245', cpf: '52998224725' }, EXEMPLO];
  var ecf = $('ecf'), cupom = $('cupom'), cpf = $('cpf'), lista = $('lista');

  function desenhar(destaque, tipo) {
    lista.textContent = '';
    registros.slice().reverse().forEach(function (r) {
      var tr = document.createElement('tr');
      if (r === destaque) tr.className = tipo;
      [ocultar(r.cpf), r.cupom, r.ecf].forEach(function (t) { tr.appendChild(document.createElement('td')).textContent = t; });
      lista.appendChild(tr);
    });
    $('total').textContent = registros.length;
  }
  function carimbar(ok, texto, campo) {
    var s = document.createElement('strong'), p = document.createElement('p');
    s.className = 'carimbo ' + (ok ? 'ok' : 'nao');
    s.textContent = ok ? 'Registrado' : 'Recusado';
    p.textContent = texto;
    $('canhoto').replaceChildren(s, p);
    [ecf, cupom, cpf].forEach(function (c) { c.toggleAttribute('aria-invalid', false); });
    if (campo) campo.setAttribute('aria-invalid', 'true');
  }
  function registrar() {
    var r = { ecf: zeros(ecf.value, 3), cupom: zeros(cupom.value, 6), cpf: digitos(cpf.value) };
    ecf.value = r.ecf; cupom.value = r.cupom; cpf.value = formatar(r.cpf);
    var recusar = function (texto, campo, repetido) { desenhar(repetido, 'repetido'); carimbar(false, texto, campo); };
    if (!r.ecf) return recusar('Informe o número do ECF.', ecf);
    if (!r.cupom) return recusar('Informe o número do cupom.', cupom);
    if (!validarCPF(r.cpf)) return recusar('CPF inválido. Confira os números.', cpf);
    var a = registros.find(function (x) { return x.cpf === r.cpf; });
    if (a) return recusar('Este CPF já participou com o cupom ' + a.cupom + ', ECF ' + a.ecf + '.', cpf, a);
    var b = registros.find(function (x) { return x.ecf === r.ecf && x.cupom === r.cupom; });
    if (b) return recusar('Este cupom já foi usado em outra participação.', cupom, b);
    registros.push(r);
    if (registros.length > 5) registros.splice(registros[0] === EXEMPLO ? 1 : 0, 1);
    desenhar(r, 'novo');
    carimbar(true, 'Cupom ' + r.cupom + ', ECF ' + r.ecf + '.');
  }
  $('form').addEventListener('submit', function (e) { e.preventDefault(); registrar(); });

  var casos = { cpf: ['4', '414', '123.456.789-09'], cupom: ['2', '301', '877.482.488-00'], invalido: ['4', '413', '390.533.447-06'] };
  document.querySelectorAll('[data-caso]').forEach(function (b) {
    b.addEventListener('click', function () {
      var c = casos[b.dataset.caso];
      if (b.dataset.caso === 'cupom') registros = registros.filter(function (r) { return r.cpf !== digitos(c[2]); });
      ecf.value = c[0]; cupom.value = c[1]; cpf.value = c[2];
      registrar();
    });
  });

  /* ---------- Conta do CPF ---------- */
  var cpf2 = $('cpf2'), veredito = $('veredito');
  function passo(d, n, titulo) {
    var r = conta(d, n), certo = r.digito === Number(d[n]), casas = '';
    for (var i = 0; i < 11; i++) {
      if (i < n) casas += '<div class="casa"><b>' + d[i] + '</b><span>× ' + (n + 1 - i) + '</span></div>';
      else if (i === n) casas += '<div class="casa final' + (certo ? '' : ' errada') + '"><b>' + d[i] + '</b><span>= ' + r.digito + '</span></div>';
      else casas += '<div class="casa vazia"></div>';
    }
    return '<div class="passo"><h3>' + titulo + '</h3><div class="casas">' + casas + '</div><p class="soma">Soma ' + r.soma + '. ' + r.soma +
      ' × 10 ÷ 11 deixa resto ' + r.resto + (r.resto === 10 ? ', que vira 0' : '') + '. ' + (certo ? 'O dígito está certo.' : 'O dígito deveria ser ' + r.digito + '.') + '</p></div>';
  }
  function conferir() {
    var d = digitos(cpf2.value).slice(0, 11), falta = 11 - d.length;
    if (falta) {
      veredito.textContent = falta === 1 ? 'Falta 1 número.' : 'Faltam ' + falta + ' números.';
      veredito.className = 'veredito';
      return;
    }
    $('conta').innerHTML = passo(d, 9, 'Penúltimo dígito') + passo(d, 10, 'Último dígito');
    var ok = validarCPF(d);
    veredito.textContent = ok ? 'A conta bate: CPF válido.' : /^(\d)\1{10}$/.test(d) ? 'Todos os números iguais: o sistema recusa.' : 'A conta não bate: CPF inválido.';
    veredito.className = 'veredito ' + (ok ? 'ok' : 'nao');
  }
  [cpf, cpf2].forEach(function (c) {
    c.addEventListener('input', function () {
      // Formata só quando o cursor está no fim, para não atrapalhar correções no meio
      if (c.selectionStart === c.value.length) c.value = formatar(c.value);
    });
  });
  cpf2.addEventListener('input', conferir);

  desenhar();
  conferir();
})();
