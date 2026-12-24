(function () {
  var $ = function (id) { return document.getElementById(id); };
  $('ano').textContent = new Date().getFullYear();

  var digitos = function (v) { return v.replace(/\D/g, '').slice(0, 11); };
  var formatar = function (d) {
    return d.replace(/^(\d{3})(\d)/, '$1.$2').replace(/^(\d{3})\.(\d{3})(\d)/, '$1.$2.$3').replace(/\.(\d{3})(\d)/, '.$1-$2');
  };

  // Mesma regra do projeto: soma ponderada, vezes 10, resto da divisão por 11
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

  // Demonstração do registro
  var registros = [
    { ecf: '001', cupom: '000118', cpf: '11144477735' },
    { ecf: '003', cupom: '000245', cpf: '52998224725' },
    { ecf: '002', cupom: '000301', cpf: '12345678909' }
  ];
  var ecf = $('ecf'), cupom = $('cupom'), cpf = $('cpf'), msg = $('msg'), lista = $('lista');

  function desenhar(novo, repetido) {
    lista.textContent = '';
    registros.slice().reverse().forEach(function (r) {
      var tr = document.createElement('tr');
      if (r === novo) tr.className = 'new';
      if (r === repetido) tr.className = 'hit';
      [r.ecf, r.cupom, formatar(r.cpf)].forEach(function (t) {
        var td = document.createElement('td');
        td.textContent = t;
        tr.appendChild(td);
      });
      lista.appendChild(tr);
    });
    $('total').textContent = registros.length;
  }
  function avisar(texto, ok, campo) {
    msg.textContent = texto;
    msg.className = 'msg ' + (ok ? 'ok' : 'err');
    [ecf, cupom, cpf].forEach(function (c) { c.removeAttribute('aria-invalid'); });
    if (campo) campo.setAttribute('aria-invalid', 'true');
  }
  function registrar() {
    var r = { ecf: ecf.value.trim(), cupom: cupom.value.trim(), cpf: digitos(cpf.value) };
    if (!r.ecf || !r.cupom) { desenhar(); return avisar('Preencha o ECF e o cupom.', false, r.ecf ? cupom : ecf); }
    if (!validarCPF(r.cpf)) { desenhar(); return avisar('CPF inválido. Confira os números.', false, cpf); }
    var mesmoCpf = registros.find(function (x) { return x.cpf === r.cpf; });
    if (mesmoCpf) { desenhar(null, mesmoCpf); return avisar('Este CPF já participou.', false, cpf); }
    var mesmoCupom = registros.find(function (x) { return x.ecf === r.ecf && x.cupom === r.cupom; });
    if (mesmoCupom) { desenhar(null, mesmoCupom); return avisar('Este cupom já foi usado.', false, cupom); }
    registros.push(r);
    if (registros.length > 6) registros.shift();
    desenhar(r);
    avisar('Registro realizado com sucesso!', true);
  }
  $('form').addEventListener('submit', function (e) { e.preventDefault(); registrar(); });

  var casos = {
    invalido: ['004', '000413', '39053344706'],
    cpf: ['004', '000414', '12345678909'],
    cupom: ['002', '000301', '39053344705']
  };
  document.querySelectorAll('[data-caso]').forEach(function (b) {
    b.addEventListener('click', function () {
      var c = casos[b.dataset.caso];
      // Garante que o registro repetido do exemplo exista na lista
      if (b.dataset.caso !== 'invalido' && !registros.some(function (r) { return r.cpf === '12345678909'; })) {
        registros.shift();
        registros.push({ ecf: '002', cupom: '000301', cpf: '12345678909' });
      }
      if (b.dataset.caso === 'cupom') registros = registros.filter(function (r) { return r.cpf !== c[2]; });
      ecf.value = c[0]; cupom.value = c[1]; cpf.value = formatar(c[2]);
      registrar();
    });
  });

  // Conta dos dígitos verificadores
  var cpf2 = $('cpf2'), area = $('conta'), veredito = $('veredito');
  function linha(d, n, titulo) {
    var r = conta(d, n), certo = r.digito === Number(d[n]), html = '';
    for (var i = 0; i < 11; i++) {
      if (i < n) html += '<div class="cell"><b>' + d[i] + '</b><span>× ' + (n + 1 - i) + '</span></div>';
      else if (i === n) html += '<div class="cell goal' + (certo ? '' : ' bad') + '"><b>' + d[i] + '</b><span>= ' + r.digito + '</span></div>';
      else html += '<div class="cell off"></div>';
    }
    return '<div class="calc-row"><h3>' + titulo + '</h3><div class="cells">' + html + '</div><p class="sum">Soma ' + r.soma +
      '. ' + r.soma + ' × 10 ÷ 11 deixa resto ' + r.resto + (r.resto === 10 ? ', que vira 0' : '') + '. ' + (certo ? 'O dígito está certo.' : 'O dígito deveria ser ' + r.digito + '.') + '</p></div>';
  }
  function conferir() {
    var d = digitos(cpf2.value), falta = 11 - d.length;
    if (falta) {
      veredito.textContent = falta === 1 ? 'Falta 1 número.' : 'Faltam ' + falta + ' números.';
      veredito.className = 'verdict';
      return;
    }
    area.innerHTML = linha(d, 9, 'Penúltimo dígito') + linha(d, 10, 'Último dígito');
    var ok = validarCPF(d);
    veredito.textContent = ok ? 'A conta bate: CPF válido.' : /^(\d)\1{10}$/.test(d) ? 'Todos os números iguais: o sistema recusa.' : 'A conta não bate: CPF inválido.';
    veredito.className = 'verdict ' + (ok ? 'ok' : 'err');
  }
  [cpf, cpf2].forEach(function (c) {
    c.addEventListener('input', function () {
      // Formata só quando o cursor está no fim, para não atrapalhar correções no meio
      if (c.selectionStart === c.value.length) c.value = formatar(digitos(c.value));
    });
  });
  cpf2.addEventListener('input', conferir);

  desenhar();
  conferir();
})();
