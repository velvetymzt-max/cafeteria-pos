// Pantalla de venta (parte 1): pedido, cobro, ticket e impresión.
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var dinero = Ticket.dinero;
  var estado = { cat: MENU.categorias[0].id, pedido: [], ultimaVenta: null };

  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function aviso(txt, ms) {
    var a = $('aviso'); a.textContent = txt; a.classList.remove('oculto');
    clearTimeout(aviso.t); aviso.t = setTimeout(function () { a.classList.add('oculto'); }, ms || 3000);
  }
  function abrirModal(html) { $('contenidoModal').innerHTML = html; $('modal').classList.remove('oculto'); }
  function cerrarModal() { $('modal').classList.add('oculto'); $('contenidoModal').innerHTML = ''; }
  function categoria(id) { return MENU.categorias.filter(function (c) { return c.id === id; })[0]; }
  function buscarProducto(pid) {
    for (var i = 0; i < MENU.categorias.length; i++) {
      var p = MENU.categorias[i].productos.filter(function (x) { return x.id === pid; })[0];
      if (p) return { p: p, cat: MENU.categorias[i] };
    }
    return null;
  }
  function precioDesde(p) {
    var v = Object.keys(p.precios).map(function (k) { return p.precios[k]; });
    var min = Math.min.apply(null, v), max = Math.max.apply(null, v);
    return min === max ? dinero(min) : 'Desde ' + dinero(min);
  }
  function totalLinea(it) {
    var ex = it.extras.reduce(function (a, e) { return a + e.precio * (e.cantidad || 1); }, 0);
    return (it.precio + ex) * it.cantidad;
  }
  function totalPedido() { return estado.pedido.reduce(function (a, it) { return a + totalLinea(it); }, 0); }

  // ---------- Catálogo ----------
  function pintarCategorias() {
    $('categorias').innerHTML = MENU.categorias.map(function (c) {
      return '<button data-cat="' + c.id + '" class="' + (c.id === estado.cat ? 'activa' : '') + '">' + esc(c.nombre) + '</button>';
    }).join('');
  }
  function pintarProductos() {
    var c = categoria(estado.cat);
    $('productos').innerHTML = c.productos.map(function (p) {
      return '<button class="producto" data-pid="' + p.id + '"><b>' + esc(p.corto || p.nombre) + '</b><small>' + precioDesde(p) + '</small></button>';
    }).join('');
  }
  $('categorias').onclick = function (e) {
    var b = e.target.closest('button'); if (!b) return;
    estado.cat = b.dataset.cat; pintarCategorias(); pintarProductos();
  };
  $('productos').onclick = function (e) {
    var b = e.target.closest('.producto'); if (b) abrirProducto(b.dataset.pid, -1);
  };

  // ---------- Ventana de producto ----------
  function abrirProducto(pid, indice) {
    var info = buscarProducto(pid), p = info.p, cat = info.cat;
    var previo = indice >= 0 ? estado.pedido[indice] : null;
    var tamanos = ORDEN_TAMANOS.filter(function (k) { return p.precios[k] !== undefined; });
    var sel = {
      tamano: previo ? previo.tamano : (tamanos.length === 1 ? tamanos[0] : null),
      opcion: previo ? previo.opcion : null,
      extras: previo ? previo.extras.map(function (e) { return e.id; }) : [],
      tipos: {},
      cant: {},
      cantidad: previo ? previo.cantidad : 1
    };
    if (previo) previo.extras.forEach(function (e) {
      if (e.tipo) sel.tipos[e.id] = e.tipo;
      sel.cant[e.id] = e.cantidad || 1;
    });
    function extrasElegidos() {
      return MENU.extras.filter(function (e) { return sel.extras.indexOf(e.id) >= 0; });
    }
    // Extras que piden elegir un tipo (ej. Leche vegetal: Avena / Coco).
    function extrasConTipo() {
      return extrasElegidos().filter(function (e) { return e.tipos; });
    }
    // Debajo de los extras: cantidad de cada extra elegido (y su tipo, si lo pide).
    function pintarTipos() {
      if (!$('mTipos')) return;
      var L = extrasElegidos();
      $('mTipos').innerHTML = !L.length ? '' : '<h4>Cantidad de cada extra</h4>' + L.map(function (e) {
        var h2 = '<div class="extra-sel" data-ext="' + e.id + '"><div class="extra-fila"><span>' + esc(e.nombre) +
          (e.precio ? ' <small>' + dinero(e.precio) + ' c/u</small>' : '') + '</span>' +
          '<div class="cantidad"><button data-acc="menos">-</button><span>' + sel.cant[e.id] + '</span><button data-acc="mas">+</button></div></div>';
        if (e.tipos) h2 += '<div class="opciones">' + e.tipos.map(function (t) {
          return '<button data-tipo="' + esc(t) + '" class="' + (sel.tipos[e.id] === t ? 'sel' : '') + '">' + esc(t) + '</button>';
        }).join('') + '</div>';
        return h2 + '</div>';
      }).join('');
    }
    var h = '<h3>' + esc(p.nombre) + '</h3>' + (p.detalle ? '<div>' + esc(p.detalle) + '</div>' : '');
    if (tamanos.length > 1 || tamanos[0] !== 'u') {
      h += '<h4>Tamaño</h4><div class="opciones" id="mTam">' + tamanos.map(function (k) {
        return '<button data-v="' + k + '" class="' + (sel.tamano === k ? 'sel' : '') + '">' + TAMANOS[k] + '<small>' + dinero(p.precios[k]) + '</small></button>';
      }).join('') + '</div>';
    }
    // Varios sabores a la vez (ej. galletas): un contador por sabor.
    var varios = !!(p.opcion && p.opcion.varios);
    var porSabor = {};
    if (varios && previo) porSabor[previo.opcion] = previo.cantidad;
    if (varios) {
      h += '<h4>' + esc(p.opcion.nombre) + ' y cantidad</h4><div id="mSab">' + p.opcion.valores.map(function (v) {
        return '<div class="extra-sel' + (porSabor[v] ? ' activo' : '') + '" data-sab="' + esc(v) + '"><div class="extra-fila"><span>' + esc(v) + '</span>' +
          '<div class="cantidad"><button data-acc="menos">-</button><span>' + (porSabor[v] || 0) + '</span><button data-acc="mas">+</button></div></div></div>';
      }).join('') + '</div>';
    } else if (p.opcion) {
      h += '<h4>' + esc(p.opcion.nombre) + '</h4><div class="opciones" id="mOpc">' + p.opcion.valores.map(function (v) {
        return '<button data-v="' + esc(v) + '" class="' + (sel.opcion === v ? 'sel' : '') + '">' + esc(v) + '</button>';
      }).join('') + '</div>';
    }
    if (cat.bebida) {
      h += '<h4>Extras</h4><div class="opciones" id="mExt">' + MENU.extras.map(function (e) {
        return '<button data-v="' + e.id + '" class="' + (sel.extras.indexOf(e.id) >= 0 ? 'sel' : '') + '">' + esc(e.nombre) + '<small>' + (e.precio ? '+' + dinero(e.precio) : 'sin costo') + '</small></button>';
      }).join('') + '</div><div id="mTipos"></div>';
    }
    if (p.precioEditable) {
      var precioIni = previo ? previo.precio : p.precios[sel.tamano];
      h += '<h4>Precio (se puede cambiar)</h4><input id="mPrecio" class="campo" type="number" inputmode="decimal" min="0" step="1" value="' + precioIni + '">';
    }
    h += '<h4>Nota (opcional)</h4><textarea id="mNota" class="campo" maxlength="80" placeholder="Ej. que no esté muy caliente">' + (previo && previo.nota ? esc(previo.nota) : '') + '</textarea>';
    if (!varios) h += '<h4>Cantidad</h4><div class="cantidad"><button id="mMenos">-</button><span id="mCant">' + sel.cantidad + '</span><button id="mMas">+</button></div>';
    h += '<div class="error" id="mError"></div>';
    h += '<div class="pie-modal"><button class="btn claro" id="mCancelar">Cancelar</button><button class="btn verde" id="mAgregar">' + (previo ? 'Guardar cambios' : 'Agregar') + '</button></div>';
    abrirModal(h);

    function marcar(cont, attr) {
      if (!$(cont)) return;
      $(cont).onclick = function (e) {
        var b = e.target.closest('button'); if (!b) return;
        if (attr === 'extras') {
          var i = sel.extras.indexOf(b.dataset.v);
          if (i >= 0) { sel.extras.splice(i, 1); delete sel.tipos[b.dataset.v]; delete sel.cant[b.dataset.v]; }
          else { sel.extras.push(b.dataset.v); sel.cant[b.dataset.v] = 1; }
          b.classList.toggle('sel');
          pintarTipos();
        } else {
          sel[attr] = b.dataset.v;
          [].forEach.call($(cont).children, function (x) { x.classList.toggle('sel', x === b); });
        }
        $('mError').textContent = '';
      };
    }
    marcar('mTam', 'tamano'); marcar('mOpc', 'opcion'); marcar('mExt', 'extras');
    pintarTipos();
    if ($('mTipos')) $('mTipos').onclick = function (e) {
      var b = e.target.closest('button'); if (!b) return;
      var id = b.closest('[data-ext]').dataset.ext;
      if (b.dataset.tipo) {
        sel.tipos[id] = b.dataset.tipo;
        [].forEach.call(b.parentNode.children, function (x) { x.classList.toggle('sel', x === b); });
      } else if (b.dataset.acc === 'mas') { sel.cant[id]++; b.previousSibling.textContent = sel.cant[id]; }
      else if (b.dataset.acc === 'menos' && sel.cant[id] > 1) { sel.cant[id]--; b.nextSibling.textContent = sel.cant[id]; }
      $('mError').textContent = '';
    };
    if (varios) $('mSab').onclick = function (e) {
      var b = e.target.closest('button'); if (!b) return;
      var v = b.closest('[data-sab]').dataset.sab, n = porSabor[v] || 0;
      if (b.dataset.acc === 'mas') n++; else if (n > 0) n--;
      porSabor[v] = n;
      b.parentNode.querySelector('span').textContent = n;
      b.closest('.extra-sel').classList.toggle('activo', n > 0);
      $('mError').textContent = '';
    };
    else {
      $('mMenos').onclick = function () { if (sel.cantidad > 1) $('mCant').textContent = --sel.cantidad; };
      $('mMas').onclick = function () { $('mCant').textContent = ++sel.cantidad; };
    }
    $('mCancelar').onclick = cerrarModal;
    $('mAgregar').onclick = function () {
      if (!sel.tamano) { $('mError').textContent = 'Elige el tamaño.'; return; }
      if (varios) {
        var elegidos = p.opcion.valores.filter(function (v) { return porSabor[v] > 0; });
        if (!elegidos.length) { $('mError').textContent = 'Elige al menos un sabor.'; return; }
        var nota = $('mNota').value.trim();
        var nuevos = elegidos.map(function (v) {
          return { pid: p.id, nombre: p.nombre, tamano: sel.tamano, tamanoTexto: TAMANOS[sel.tamano], opcion: v,
            precio: p.precios[sel.tamano], cantidad: porSabor[v], extras: [], nota: nota };
        });
        if (previo) estado.pedido.splice.apply(estado.pedido, [indice, 1].concat(nuevos));
        else estado.pedido.push.apply(estado.pedido, nuevos);
        cerrarModal(); pintarPedido();
        if (!previo) aviso('Agregado: ' + (p.corto || p.nombre), 1500);
        return;
      }
      if (p.opcion && !sel.opcion) { $('mError').textContent = 'Elige el ' + p.opcion.nombre.toLowerCase() + '.'; return; }
      var faltaTipo = extrasConTipo().filter(function (e) { return !sel.tipos[e.id]; })[0];
      if (faltaTipo) { $('mError').textContent = 'Elige el tipo de ' + faltaTipo.nombre.toLowerCase() + '.'; return; }
      var precio = p.precios[sel.tamano];
      if (p.precioEditable) {
        precio = parseFloat($('mPrecio').value);
        if (!(precio > 0)) { $('mError').textContent = 'Escribe el precio.'; return; }
      }
      var item = {
        pid: p.id, nombre: p.nombre, tamano: sel.tamano, tamanoTexto: TAMANOS[sel.tamano],
        opcion: sel.opcion, precio: precio, cantidad: sel.cantidad,
        extras: extrasElegidos()
          .map(function (e) {
            var t = sel.tipos[e.id];
            var x = { id: e.id, nombre: e.nombre + (t ? ' (' + t + ')' : ''), precio: e.precio, cantidad: sel.cant[e.id] || 1 };
            if (t) x.tipo = t;
            return x;
          }),
        nota: $('mNota').value.trim()
      };
      if (previo) estado.pedido[indice] = item; else estado.pedido.push(item);
      cerrarModal(); pintarPedido();
      if (!previo) aviso('Agregado: ' + (p.corto || p.nombre), 1500);
    };
  }

  // ---------- Pedido ----------
  // La orden en curso se guarda en el aparato para no perderla si se cierra la app.
  var CLAVE_PEDIDO = 'velvety-pedido-en-curso';
  function guardarPedido() {
    try {
      if (estado.pedido.length) localStorage.setItem(CLAVE_PEDIDO, JSON.stringify(estado.pedido));
      else localStorage.removeItem(CLAVE_PEDIDO);
    } catch (e) { /* sin espacio o bloqueado: se sigue sin guardar */ }
  }
  function recuperarPedido() {
    try {
      var g = JSON.parse(localStorage.getItem(CLAVE_PEDIDO) || '[]');
      if (Array.isArray(g) && g.length) { estado.pedido = g; return true; }
    } catch (e) { localStorage.removeItem(CLAVE_PEDIDO); }
    return false;
  }
  function pintarPedido() {
    guardarPedido();
    var L = estado.pedido;
    if (!L.length) $('lineas').innerHTML = '<div class="vacio">Toca un producto para agregarlo</div>';
    else $('lineas').innerHTML = L.map(function (it, i) {
      var det = [it.tamanoTexto, it.opcion].filter(Boolean).join(' · ');
      var ex = it.extras.map(function (e) {
        var n = e.cantidad || 1;
        return '+ ' + (n > 1 ? n + ' ' : '') + e.nombre + (e.precio ? ' ' + dinero(e.precio * n) : '');
      }).join(', ');
      return '<div class="linea"><div><div class="nombre">' + it.cantidad + ' ' + esc(it.nombre) + '</div>' +
        (det ? '<div class="det">' + esc(det) + '</div>' : '') + (ex ? '<div class="det">' + esc(ex) + '</div>' : '') +
        (it.nota ? '<div class="nota">* ' + esc(it.nota) + '</div>' : '') + '</div><div>' + dinero(totalLinea(it)) + '</div>' +
        '<div class="botones"><button data-ed="' + i + '">Cambiar</button><button data-del="' + i + '">Quitar</button></div></div>';
    }).join('');
    var t = dinero(totalPedido());
    $('totalPedido').textContent = t;
    $('btnCobrar').disabled = !L.length; $('btnVaciar').disabled = !L.length;
  }
  $('lineas').onclick = function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.del !== undefined) { estado.pedido.splice(+b.dataset.del, 1); pintarPedido(); }
    if (b.dataset.ed !== undefined) { var i = +b.dataset.ed; abrirProducto(estado.pedido[i].pid, i); }
  };
  $('btnVaciar').onclick = function () {
    if (confirm('¿Vaciar todo el pedido?')) { estado.pedido = []; pintarPedido(); }
  };

  // ---------- Cobro ----------
  $('btnCobrar').onclick = function () {
    if (!Acceso.turno()) { aviso('No hay turno abierto.', 4000); return; }
    var c ={ entrega: 'barra', pago: 'efectivo' };
    var sub = totalPedido();
    var h = '<h3>Cobrar</h3>' +
      '<h4>Nombre del cliente (opcional)</h4><input id="cNombre" class="campo" maxlength="20" placeholder="Para llamar el pedido">' +
      '<h4>Entrega</h4><div class="opciones" id="cEnt"><button data-v="barra" class="sel">Entrega en barra</button><button data-v="domicilio">Entrega a domicilio</button></div>' +
      '<div id="cEnvioCaja" class="oculto"><h4>Costo de envío</h4><input id="cEnvio" class="campo" type="number" inputmode="decimal" min="0" step="1" placeholder="0"></div>' +
      '<h4>Forma de pago</h4><div class="opciones" id="cPago"><button data-v="efectivo" class="sel">Efectivo</button><button data-v="tarjeta">Tarjeta</button><button data-v="transferencia">Transferencia</button></div>' +
      '<div id="cEfectivo"><h4>Recibido</h4><input id="cRecibido" class="campo" type="number" inputmode="decimal" min="0" step="1" placeholder="0">' +
      '<div class="opciones" id="cRapido" style="margin-top:8px"><button data-v="exacto">Exacto</button><button data-v="100">$100</button><button data-v="200">$200</button><button data-v="500">$500</button></div></div>' +
      '<div class="resumen" id="cResumen"></div><div class="error" id="cError"></div>' +
      '<div class="pie-modal"><button class="btn claro" id="cCancelar">Cancelar</button><button class="btn verde" id="cConfirmar">Cobrar e imprimir</button></div>';
    abrirModal(h);

    function envio() { return c.entrega === 'domicilio' ? (parseFloat($('cEnvio').value) || 0) : 0; }
    function total() { return sub + envio(); }
    function resumen() {
      var piezas = estado.pedido.reduce(function (a, it) { return a + it.cantidad; }, 0);
      var r = '<div><span>Cantidad de productos</span><span>' + piezas + '</span></div>';
      if (c.entrega === 'domicilio') r += '<div><span>Envío</span><span>' + dinero(envio()) + '</span></div>';
      r += '<div class="tot"><span>Total</span><span>' + dinero(total()) + '</span></div>';
      if (c.pago === 'efectivo') {
        var rec = parseFloat($('cRecibido').value) || 0;
        r += '<div class="cambio"><span>Cambio</span><span>' + (rec >= total() ? dinero(rec - total()) : '—') + '</span></div>';
      }
      $('cResumen').innerHTML = r;
    }
    function grupo(id, campo, despues) {
      $(id).onclick = function (e) {
        var b = e.target.closest('button'); if (!b) return;
        c[campo] = b.dataset.v;
        [].forEach.call($(id).children, function (x) { x.classList.toggle('sel', x === b); });
        if (despues) despues(); resumen(); $('cError').textContent = '';
      };
    }
    grupo('cEnt', 'entrega', function () { $('cEnvioCaja').classList.toggle('oculto', c.entrega !== 'domicilio'); });
    grupo('cPago', 'pago', function () { $('cEfectivo').classList.toggle('oculto', c.pago !== 'efectivo'); });
    $('cRapido').onclick = function (e) {
      var b = e.target.closest('button'); if (!b) return;
      $('cRecibido').value = b.dataset.v === 'exacto' ? total() : b.dataset.v; resumen();
    };
    $('cEnvio').oninput = resumen; $('cRecibido').oninput = resumen;
    $('cCancelar').onclick = cerrarModal;
    resumen();

    $('cConfirmar').onclick = async function () {
      if (c.entrega === 'domicilio' && $('cEnvio').value === '') { $('cError').textContent = 'Escribe el costo de envío (puede ser 0).'; return; }
      var rec = parseFloat($('cRecibido').value) || 0;
      if (c.pago === 'efectivo' && rec < total()) { $('cError').textContent = 'Lo recibido es menor que el total.'; return; }
      var turno = Acceso.turno(), quien = Acceso.usuario();
      if (!turno) { $('cError').textContent = 'No hay turno abierto.'; return; }
      var ahora = new Date();
      var venta = {
        folio: BD.siguienteFolio(), fecha: ahora.toISOString(),
        fechaTexto: ahora.toLocaleString('es-MX', { dateStyle: 'short', timeStyle: 'short' }),
        cliente: $('cNombre').value.trim(), entrega: c.entrega, envio: envio(),
        items: estado.pedido, subtotal: sub, total: total(), pago: c.pago,
        pagoTexto: { efectivo: 'Efectivo', tarjeta: 'Tarjeta', transferencia: 'Transferencia' }[c.pago],
        recibido: c.pago === 'efectivo' ? rec : null, cambio: c.pago === 'efectivo' ? rec - total() : null,
        usuario: quien.nombre, usuarioId: quien.id, turno: turno.id
      };
      this.disabled = true;
      try { await BD.guardarVenta(venta); }
      catch (err) { this.disabled = false; $('cError').textContent = 'No se pudo guardar la venta: ' + err.message; return; }
      estado.ultimaVenta = venta; $('btnReimprimir').disabled = false;
      estado.pedido = []; pintarPedido();
      imprimirVenta(venta, true);
    };
  };

  // ---------- Impresión ----------
  async function imprimirVenta(venta, recienCobrada) {
    var cv = Ticket.dibujar(venta);
    var cab = recienCobrada ? '<h3>Venta ' + venta.folio + ' guardada</h3>' : '<h3>Reimprimir ticket ' + venta.folio + '</h3>';
    abrirModal(cab + '<div id="tEstado">Imprimiendo...</div><div class="error" id="tError"></div>' +
      '<div class="pie-modal"><button class="btn claro" id="tCerrar">Listo</button><button class="btn" id="tOtra">Imprimir otra vez</button></div><div id="tVista"></div>');
    cv.className = 'vista-ticket'; $('tVista').appendChild(cv);
    $('tCerrar').onclick = cerrarModal;
    $('tOtra').onclick = function () { mandar(true); };
    async function mandar(porToque) {
      $('tEstado').textContent = 'Imprimiendo...'; $('tError').textContent = '';
      if (!porToque && Impresora.estado() === 'sin-impresora') {
        $('tEstado').textContent = 'La impresora no está conectada.';
        $('tError').textContent = 'Toca "Imprimir otra vez" para elegir la impresora e imprimir.';
        return;
      }
      try {
        if (Impresora.estado() === 'sin-impresora') await Impresora.elegir();
        await Impresora.enviar(Ticket.aComandos(cv));
        $('tEstado').textContent = 'Ticket impreso.';
      } catch (err) {
        $('tEstado').textContent = 'No se imprimió.';
        $('tError').textContent = err.message + ' Revisa que la impresora esté prendida y toca "Imprimir otra vez".';
      }
    }
    mandar(false);
  }
  $('btnReimprimir').onclick = function () { if (estado.ultimaVenta) imprimirVenta(estado.ultimaVenta, false); };

  $('btnImpresora').onclick = async function () {
    try { await Impresora.elegir(); aviso('Impresora conectada'); }
    catch (err) { if (err.name !== 'NotFoundError') aviso('No se conectó: ' + err.message, 5000); }
  };
  Impresora.alCambiar(function (st, nombre) {
    var ch = $('estadoImpresora');
    ch.className = 'chip' + (st === 'conectada' ? ' ok' : st === 'desconectada' ? ' mal' : '');
    ch.textContent = st === 'conectada' ? 'Impresora: ' + (nombre || 'conectada') : st === 'desconectada' ? 'Impresora desconectada' : 'Sin impresora';
    $('btnImpresora').textContent = st === 'conectada' ? 'Cambiar impresora' : 'Conectar impresora';
  });

  $('btnHoy').onclick = async function () {
    var v = await BD.ventasDeHoy();
    var tot = v.reduce(function (a, x) { return a + x.total; }, 0);
    var env = v.reduce(function (a, x) { return a + (x.envio || 0); }, 0);
    abrirModal('<h3>Ventas de hoy</h3><div class="resumen"><div><span>Ventas</span><span>' + v.length + '</span></div>' +
      '<div><span>Envíos</span><span>' + dinero(env) + '</span></div><div class="tot"><span>Total</span><span>' + dinero(tot) + '</span></div></div>' +
      '<p style="color:#7a6a60">Los reportes completos llegan en la parte 4.</p>' +
      '<div class="pie-modal"><button class="btn" id="hCerrar">Cerrar</button></div>');
    $('hCerrar').onclick = cerrarModal;
  };

  $('modal').onclick = function (e) { if (e.target === $('modal')) cerrarModal(); };

  // ---------- Usuario y turno (parte 2) ----------
  $('btnSalir').onclick = function () { cerrarModal(); Acceso.salir(); };
  $('btnCorte').onclick = function () { cerrarModal(); Acceso.corte(); };
  $('btnUsuarios').onclick = function () { cerrarModal(); Acceso.usuarios(); };
  var recuperado = recuperarPedido();
  pintarCategorias(); pintarProductos(); pintarPedido();
  Acceso.iniciar(function () {
    var u = Acceso.usuario(), t = Acceso.turno();
    $('chipUsuario').textContent = u ? u.nombre + (t ? ' · turno desde ' + t.horaTexto : '') : '';
    $('btnUsuarios').classList.toggle('oculto', !(u && u.admin));
    if (t && recuperado) { recuperado = false; aviso('Se recuperó la orden que estaba en curso.', 4000); }
  });

  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js');
})();
