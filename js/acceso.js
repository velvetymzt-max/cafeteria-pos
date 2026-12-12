// Parte 2: usuarios con PIN, apertura de turno y corte de caja.
// Decisiones de Armando (11-dic-2026): Nury es la administradora y da de alta a las trabajadoras
// (cada una teclea su propio PIN); si Nury olvida su PIN, lo cambia con su frase de respaldo;
// el corte es a ciegas (primero se escribe lo contado, después se ve lo esperado);
// el fondo viene en $1,000 y se puede cambiar al abrir.
// Todo se guarda solo en este aparato. Los PIN y la frase se guardan cifrados (SHA-256 con sal).
var Acceso = (function () {
  var K_USUARIOS = 'velvety-usuarios', K_RESPALDO = 'velvety-respaldo', K_TURNO = 'velvety-turno';
  var FONDO = 1000;
  var $ = function (id) { return document.getElementById(id); };
  var dinero = Ticket.dinero;
  var actual = null, alCambiar = function () {}, fallos = 0, bloqueadoHasta = 0;

  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function leer(k, def) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? def : v; } catch (e) { return def; } }
  function escribir(k, v) { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); }
  function usuarios() { return leer(K_USUARIOS, []); }
  function turno() { return leer(K_TURNO, null); }
  function hora(d) { return d.toLocaleString('es-MX', { dateStyle: 'short', timeStyle: 'short' }); }
  function idNuevo() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }

  async function huella(sal, texto) {
    var b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(sal + '|' + texto));
    return Array.from(new Uint8Array(b)).map(function (x) { return x.toString(16).padStart(2, '0'); }).join('');
  }
  function normalFrase(f) { return f.trim().toLowerCase().replace(/\s+/g, ' '); }
  function pinValido(p) { return /^\d{4}$/.test(p); }
  async function ponerPin(u, pin) { u.sal = idNuevo(); u.pin = await huella(u.sal, pin); }

  // ---------- Pantalla completa ----------
  function mostrar(html) { $('acceso').innerHTML = '<div class="acceso-caja">' + html + '</div>'; $('acceso').classList.remove('oculto'); }
  function ocultar() { $('acceso').classList.add('oculto'); $('acceso').innerHTML = ''; }
  function campoPin(id, etiqueta) {
    return '<h4>' + etiqueta + '</h4><input id="' + id + '" class="campo pin" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="off">';
  }
  function err(t) { $('aError').textContent = t; }

  // 1) Primera vez: cuenta de la administradora.
  function pantallaInicial() {
    mostrar('<h2>Caja Velvety</h2><p>Primero se crea la cuenta de la administradora.</p>' +
      '<h4>Nombre</h4><input id="aNombre" class="campo" maxlength="20" value="Nury">' +
      campoPin('aPin1', 'PIN de 4 números') + campoPin('aPin2', 'Repite el PIN') +
      '<h4>Frase de respaldo</h4><p class="ayuda">Sirve para poner un PIN nuevo si lo olvidas. Escribe algo que solo tú sepas y no olvides.</p>' +
      '<input id="aFrase1" class="campo" type="password" autocomplete="off"><h4>Repite la frase</h4><input id="aFrase2" class="campo" type="password" autocomplete="off">' +
      '<div class="error" id="aError"></div><div class="pie-modal"><button class="btn verde" id="aCrear">Crear cuenta</button></div>');
    $('aCrear').onclick = async function () {
      var n = $('aNombre').value.trim(), p1 = $('aPin1').value, p2 = $('aPin2').value;
      var f1 = normalFrase($('aFrase1').value), f2 = normalFrase($('aFrase2').value);
      if (!n) return err('Escribe el nombre.');
      if (!pinValido(p1)) return err('El PIN debe ser de 4 números.');
      if (p1 !== p2) return err('Los dos PIN no son iguales.');
      if (f1.length < 6) return err('La frase debe tener al menos 6 letras.');
      if (f1 !== f2) return err('Las dos frases no son iguales.');
      var u = { id: idNuevo(), nombre: n, admin: true };
      await ponerPin(u, p1);
      var sal = idNuevo();
      escribir(K_RESPALDO, { sal: sal, hash: await huella(sal, f1) });
      escribir(K_USUARIOS, [u]);
      actual = u; despuesDeEntrar();
    };
  }

  // 2) ¿Quién eres?
  function pantallaUsuarios() {
    actual = null; alCambiar();
    var t = turno();
    var h = '<h2>¿Quién eres?</h2>';
    if (t) h += '<p class="ayuda">Turno abierto: <b>' + esc(t.usuario) + '</b> desde ' + esc(t.inicioTexto) + '</p>';
    h += '<div class="lista-usuarios">' + usuarios().map(function (u) {
      return '<button data-u="' + u.id + '">' + esc(u.nombre) + '</button>';
    }).join('') + '</div>';
    mostrar(h);
    $('acceso').querySelector('.lista-usuarios').onclick = function (e) {
      var b = e.target.closest('button'); if (b) pantallaPin(b.dataset.u);
    };
  }

  // 3) PIN
  function pantallaPin(uid) {
    var u = usuarios().filter(function (x) { return x.id === uid; })[0]; if (!u) return pantallaUsuarios();
    mostrar('<h2>Hola, ' + esc(u.nombre) + '</h2>' + campoPin('aPin', 'Escribe tu PIN') +
      '<div class="error" id="aError"></div>' +
      '<div class="pie-modal"><button class="btn claro" id="aAtras">Atrás</button><button class="btn verde" id="aEntrar">Entrar</button></div>' +
      (u.admin ? '<p><button class="enlace" id="aOlvide">Olvidé mi PIN</button></p>' : ''));
    $('aPin').focus();
    $('aAtras').onclick = pantallaUsuarios;
    if (u.admin) $('aOlvide').onclick = function () { pantallaOlvido(u.id); };
    async function entrar() {
      var falta = Math.ceil((bloqueadoHasta - Date.now()) / 1000);
      if (falta > 0) return err('Demasiados intentos. Espera ' + falta + ' segundos.');
      if (await huella(u.sal, $('aPin').value) !== u.pin) {
        fallos++; $('aPin').value = '';
        if (fallos >= 5) { fallos = 0; bloqueadoHasta = Date.now() + 30000; return err('Demasiados intentos. Espera 30 segundos.'); }
        return err('PIN incorrecto.');
      }
      fallos = 0; actual = u; despuesDeEntrar();
    }
    $('aEntrar').onclick = entrar;
    $('aPin').onkeydown = function (e) { if (e.key === 'Enter') entrar(); };
  }

  // PIN olvidado de la administradora.
  function pantallaOlvido(uid) {
    mostrar('<h2>PIN nuevo</h2><h4>Frase de respaldo</h4><input id="aFrase" class="campo" type="password" autocomplete="off">' +
      campoPin('aPin1', 'PIN nuevo') + campoPin('aPin2', 'Repite el PIN') + '<div class="error" id="aError"></div>' +
      '<div class="pie-modal"><button class="btn claro" id="aAtras">Atrás</button><button class="btn verde" id="aGuardar">Guardar</button></div>');
    $('aAtras').onclick = function () { pantallaPin(uid); };
    $('aGuardar').onclick = async function () {
      var r = leer(K_RESPALDO, null);
      var falta = Math.ceil((bloqueadoHasta - Date.now()) / 1000);
      if (falta > 0) return err('Demasiados intentos. Espera ' + falta + ' segundos.');
      if (!r || await huella(r.sal, normalFrase($('aFrase').value)) !== r.hash) {
        fallos++; if (fallos >= 5) { fallos = 0; bloqueadoHasta = Date.now() + 30000; }
        return err('La frase no coincide.');
      }
      var p1 = $('aPin1').value;
      if (!pinValido(p1)) return err('El PIN debe ser de 4 números.');
      if (p1 !== $('aPin2').value) return err('Los dos PIN no son iguales.');
      var L = usuarios(), u = L.filter(function (x) { return x.id === uid; })[0];
      await ponerPin(u, p1); escribir(K_USUARIOS, L); fallos = 0;
      actual = u; despuesDeEntrar();
    };
  }

  // 4) Después de entrar: turno propio, ajeno o ninguno.
  function despuesDeEntrar() {
    var t = turno();
    if (t && t.usuarioId === actual.id) { ocultar(); alCambiar(); return; }
    alCambiar();
    var h;
    if (t) {
      h = '<h2>Hola, ' + esc(actual.nombre) + '</h2><p>Hay un turno abierto de <b>' + esc(t.usuario) + '</b> (desde ' + esc(t.inicioTexto) + ').</p>' +
        (actual.admin ? '<p class="ayuda">Puedes hacer el corte de ese turno para cerrarlo.</p>' :
          '<p class="ayuda">Para abrir tu turno, primero ' + esc(t.usuario) + ' debe hacer su corte' +
          (usuarios().some(function (x) { return x.admin && x.id === t.usuarioId; }) ? '' : ' (o la administradora puede hacerlo)') + '.</p>') +
        '<div class="botones-acceso">' + (actual.admin ? '<button class="btn" id="aCorteAjeno">Hacer el corte de ' + esc(t.usuario) + '</button>' : '');
    } else {
      h = '<h2>Hola, ' + esc(actual.nombre) + '</h2><h3>Abrir turno</h3><h4>Fondo de caja</h4>' +
        '<input id="aFondo" class="campo" type="number" inputmode="decimal" min="0" step="1" value="' + FONDO + '">' +
        '<div class="error" id="aError"></div><div class="botones-acceso"><button class="btn verde" id="aAbrir">Abrir turno</button>';
    }
    h += (actual.admin ? '<button class="btn claro" id="aUsuarios">Usuarios</button>' : '') + '<button class="btn claro" id="aSalir">Salir</button></div>';
    mostrar(h);
    $('aSalir').onclick = pantallaUsuarios;
    if (actual.admin) $('aUsuarios').onclick = pantallaAdmin;
    if (t && actual.admin) $('aCorteAjeno').onclick = pantallaCorte;
    if (!t) $('aAbrir').onclick = function () {
      var f = parseFloat($('aFondo').value);
      if (!(f >= 0) || $('aFondo').value === '') return err('Escribe el fondo de caja (puede ser 0).');
      var ahora = new Date();
      escribir(K_TURNO, { id: idNuevo(), usuarioId: actual.id, usuario: actual.nombre, inicio: ahora.toISOString(), inicioTexto: hora(ahora),
        horaTexto: ahora.toLocaleTimeString('es-MX', { hour: 'numeric', minute: '2-digit' }), fondo: f });
      ocultar(); alCambiar();
    };
  }

  // 5) Usuarios (solo administradora).
  function pantallaAdmin() {
    var L = usuarios();
    mostrar('<h2>Usuarios</h2><div class="lista-admin">' + L.map(function (u) {
      return '<div class="fila-usuario"><span><b>' + esc(u.nombre) + '</b>' + (u.admin ? ' <small>(administradora)</small>' : '') + '</span><span>' +
        '<button class="btn chico claro" data-pin="' + u.id + '">' + (u.id === actual.id ? 'Cambiar mi PIN' : 'Reiniciar PIN') + '</button>' +
        (u.admin ? '' : '<button class="btn chico claro" data-quitar="' + u.id + '">Quitar</button>') + '</span></div>';
    }).join('') + '</div>' +
      '<h4>Agregar trabajadora</h4><input id="aNuevo" class="campo" maxlength="20" placeholder="Nombre">' +
      '<div class="error" id="aError"></div>' +
      '<div class="botones-acceso"><button class="btn verde" id="aAgregar">Agregar</button><button class="btn claro" id="aVolver">Volver</button></div>');
    $('aVolver').onclick = despuesDeEntrar;
    $('aAgregar').onclick = function () {
      var n = $('aNuevo').value.trim();
      if (!n) return err('Escribe el nombre.');
      if (L.some(function (u) { return u.nombre.toLowerCase() === n.toLowerCase(); })) return err('Ya hay alguien con ese nombre.');
      pantallaNuevoPin(null, n);
    };
    $('acceso').querySelector('.lista-admin').onclick = function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.dataset.pin) pantallaNuevoPin(b.dataset.pin);
      if (b.dataset.quitar) {
        var u = L.filter(function (x) { return x.id === b.dataset.quitar; })[0], t = turno();
        if (t && t.usuarioId === u.id) return err(u.nombre + ' tiene un turno abierto. Primero haz su corte.');
        if (!confirm('¿Quitar a ' + u.nombre + '? Ya no podrá entrar. Sus ventas pasadas se conservan.')) return;
        escribir(K_USUARIOS, L.filter(function (x) { return x.id !== u.id; })); pantallaAdmin();
      }
    };
  }

  // PIN para una trabajadora nueva (uid null) o PIN nuevo para alguien que ya existe.
  function pantallaNuevoPin(uid, nombreNuevo) {
    var L = usuarios(), u = uid ? L.filter(function (x) { return x.id === uid; })[0] : { id: idNuevo(), nombre: nombreNuevo, admin: false };
    var propio = uid === actual.id;
    mostrar('<h2>' + esc(u.nombre) + '</h2>' + (propio ? '' : '<p class="aviso-pasar">Pásale el aparato a <b>' + esc(u.nombre) + '</b> para que escriba su PIN.</p>') +
      campoPin('aPin1', 'PIN de 4 números') + campoPin('aPin2', 'Repite el PIN') + '<div class="error" id="aError"></div>' +
      '<div class="pie-modal"><button class="btn claro" id="aCancelar">Cancelar</button><button class="btn verde" id="aGuardar">Guardar</button></div>');
    $('aCancelar').onclick = pantallaAdmin;
    $('aGuardar').onclick = async function () {
      var p1 = $('aPin1').value;
      if (!pinValido(p1)) return err('El PIN debe ser de 4 números.');
      if (p1 !== $('aPin2').value) return err('Los dos PIN no son iguales.');
      await ponerPin(u, p1);
      if (!uid) L.push(u);
      escribir(K_USUARIOS, L);
      if (propio) actual = u;
      pantallaAdmin();
    };
  }

  // 6) Corte de turno (a ciegas).
  function pantallaCorte() {
    var t = turno(); if (!t) return;
    var pendiente = leer('velvety-pedido-en-curso', []);
    if (pendiente.length) {
      mostrar('<h2>Corte de turno</h2><p>Hay un pedido sin cobrar. Cóbralo o vacíalo antes de cerrar el turno.</p>' +
        '<div class="botones-acceso"><button class="btn claro" id="aVolver">Volver</button></div>');
      $('aVolver').onclick = volverDeCorte; return;
    }
    mostrar('<h2>Corte de turno</h2><p>Turno de <b>' + esc(t.usuario) + '</b> (desde ' + esc(t.inicioTexto) + ').</p>' +
      '<h4>Cuenta todo el efectivo de la caja (incluido el fondo) y escribe el total</h4>' +
      '<input id="aContado" class="campo" type="number" inputmode="decimal" min="0" step="0.5">' +
      '<p class="ayuda">Al cerrar ya no se puede cambiar lo contado.</p><div class="error" id="aError"></div>' +
      '<div class="pie-modal"><button class="btn claro" id="aVolver">Volver</button><button class="btn verde" id="aCerrar">Cerrar turno</button></div>');
    $('aVolver').onclick = volverDeCorte;
    $('aCerrar').onclick = async function () {
      if ($('aContado').value === '') return err('Escribe el efectivo contado (puede ser 0).');
      var contado = parseFloat($('aContado').value);
      if (!(contado >= 0)) return err('Escribe una cantidad válida.');
      this.disabled = true;
      var v = await BD.ventasDeTurno(t);
      var suma = function (pago) { return v.filter(function (x) { return !pago || x.pago === pago; }).reduce(function (a, x) { return a + x.total; }, 0); };
      var efectivo = suma('efectivo');
      var c = {
        ventas: v.length,
        piezas: v.reduce(function (a, x) { return a + x.items.reduce(function (b, it) { return b + it.cantidad; }, 0); }, 0),
        efectivo: efectivo, tarjeta: suma('tarjeta'), transferencia: suma('transferencia'), total: suma(null),
        envios: v.reduce(function (a, x) { return a + (x.envio || 0); }, 0),
        esperado: t.fondo + efectivo, contado: contado
      };
      c.diferencia = Math.round((contado - c.esperado) * 100) / 100;
      var fin = new Date();
      t.fin = fin.toISOString(); t.finTexto = hora(fin); t.cerradoPor = actual.nombre; t.corte = c;
      try { await BD.guardarTurno(t); }
      catch (e) { this.disabled = false; return err('No se pudo guardar el corte: ' + e.message); }
      escribir(K_TURNO, null);
      pantallaResultado(t);
    };
  }
  function volverDeCorte() { var t = turno(); if (t && t.usuarioId === actual.id) { ocultar(); alCambiar(); } else despuesDeEntrar(); }

  function pantallaResultado(t) {
    var c = t.corte, cv = Ticket.dibujarCorte(t);
    var fila = function (a, b, cls) { return '<div' + (cls ? ' class="' + cls + '"' : '') + '><span>' + a + '</span><span>' + b + '</span></div>'; };
    mostrar('<h2>Turno cerrado</h2><div class="resumen">' +
      fila('Ventas', c.ventas) + fila('Efectivo', dinero(c.efectivo)) + fila('Tarjeta', dinero(c.tarjeta)) +
      fila('Transferencia', dinero(c.transferencia)) + fila('Total vendido', dinero(c.total), 'tot') + '</div><div class="resumen">' +
      fila('Fondo inicial', dinero(t.fondo)) + fila('Efectivo esperado', dinero(c.esperado)) + fila('Efectivo contado', dinero(c.contado)) +
      fila(Ticket.textoDiferencia(c.diferencia), dinero(Math.abs(c.diferencia)), 'cambio ' + (Math.abs(c.diferencia) < 0.005 ? 'ok' : 'mal')) + '</div>' +
      '<div id="aEstado" class="ayuda"></div><div class="error" id="aError"></div>' +
      '<div class="pie-modal"><button class="btn" id="aImprimir">Imprimir corte</button><button class="btn verde" id="aListo">Listo</button></div><div id="aVista"></div>');
    cv.className = 'vista-ticket'; $('aVista').appendChild(cv);
    $('aListo').onclick = pantallaUsuarios;
    $('aImprimir').onclick = async function () {
      $('aEstado').textContent = 'Imprimiendo...'; err('');
      try {
        if (Impresora.estado() === 'sin-impresora') await Impresora.elegir();
        await Impresora.enviar(Ticket.aComandos(cv));
        $('aEstado').textContent = 'Corte impreso.';
      } catch (e) { $('aEstado').textContent = ''; err('No se imprimió: ' + e.message); }
    };
  }

  return {
    iniciar: function (fn) { alCambiar = fn || alCambiar; if (usuarios().length) pantallaUsuarios(); else pantallaInicial(); },
    usuario: function () { return actual; },
    turno: function () { var t = turno(); return t && actual && t.usuarioId === actual.id ? t : null; },
    salir: pantallaUsuarios,
    corte: pantallaCorte,
    usuarios: pantallaAdmin
  };
})();
