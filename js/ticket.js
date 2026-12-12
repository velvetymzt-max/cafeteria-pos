// Dibuja el ticket como imagen (384 puntos de ancho = 58 mm) y lo convierte a comandos ESC/POS.
// Se imprime como imagen porque la impresora no maneja acentos ni ñ en modo texto.
var Ticket = (function () {
  var ANCHO = 384, M = 6;

  function dinero(n) { return '$' + Number(n).toFixed(2); }

  // Cada renglón: { t, der, tam, negrita, centro, sangria, linea, espacio }
  function renglones(venta) {
    var R = [];
    var add = function (o) { R.push(o); };
    if (venta.cliente) add({ t: venta.cliente.toUpperCase(), tam: 40, negrita: true, centro: true });
    add({ t: venta.entrega === 'domicilio' ? 'ENTREGA A DOMICILIO' : 'ENTREGA EN BARRA', tam: 28, negrita: true, centro: true });
    add({ linea: true });
    add({ t: 'Velvety', tam: 34, negrita: true, centro: true });
    add({ t: 'coffee & drinks', tam: 20, centro: true });
    add({ t: venta.fechaTexto, tam: 20, centro: true });
    add({ t: 'Folio ' + venta.folio, tam: 20, centro: true });
    add({ linea: true });
    venta.items.forEach(function (it) {
      add({ t: it.cantidad + ' ' + it.nombre, der: dinero(it.precio * it.cantidad), tam: 22, negrita: true });
      var det = [it.tamanoTexto, it.opcion].filter(Boolean).join(' · ');
      if (det) add({ t: det, tam: 22, negrita: true, sangria: 22 });
      if (it.cantidad > 1) add({ t: it.cantidad + ' x ' + dinero(it.precio), tam: 19, sangria: 22 });
      it.extras.forEach(function (e) {
        var n = e.cantidad || 1;
        add({ t: '+ ' + (n > 1 ? n + ' ' : '') + e.nombre, der: dinero(e.precio * n * it.cantidad), tam: 20, sangria: 22 });
      });
      if (it.nota) add({ t: '* ' + it.nota, tam: 20, sangria: 22, negrita: true });
      add({ espacio: 6 });
    });
    add({ linea: true });
    if (venta.entrega === 'domicilio') {
      add({ t: 'Subtotal', der: dinero(venta.subtotal), tam: 22 });
      add({ t: 'Envío', der: dinero(venta.envio), tam: 22 });
    }
    add({ t: 'TOTAL', der: dinero(venta.total), tam: 30, negrita: true });
    add({ t: 'Pago: ' + venta.pagoTexto, tam: 22 });
    if (venta.pago === 'efectivo') {
      add({ t: 'Recibido', der: dinero(venta.recibido), tam: 22 });
      add({ t: 'Cambio', der: dinero(venta.cambio), tam: 22 });
    }
    add({ linea: true });
    add({ t: '¡Gracias por su compra!', tam: 22, centro: true });
    return R;
  }

  function fuente(r) { return (r.negrita ? 'bold ' : '') + r.tam + 'px Arial, sans-serif'; }

  // Parte un texto en varias líneas que quepan en el ancho dado.
  function partir(g, texto, ancho) {
    var palabras = texto.split(' '), lineas = [], actual = '';
    palabras.forEach(function (p) {
      var prueba = actual ? actual + ' ' + p : p;
      if (g.measureText(prueba).width <= ancho || !actual) actual = prueba;
      else { lineas.push(actual); actual = p; }
    });
    if (actual) lineas.push(actual);
    return lineas;
  }

  function dibujar(venta) {
    var R = renglones(venta);
    var cv = document.createElement('canvas');
    cv.width = ANCHO;
    var g = cv.getContext('2d');
    // Primera pasada: medir alto.
    var plan = [], y = 8;
    R.forEach(function (r) {
      if (r.linea) { plan.push({ linea: true, y: y + 8 }); y += 18; return; }
      if (r.espacio) { y += r.espacio; return; }
      g.font = fuente(r);
      var alto = Math.round(r.tam * 1.25);
      var x0 = M + (r.sangria || 0);
      var anchoPrecio = r.der ? g.measureText(r.der).width + 10 : 0;
      var disponible = ANCHO - x0 - M - anchoPrecio;
      var lineas = r.centro ? partir(g, r.t, ANCHO - 2 * M) : partir(g, r.t, disponible);
      lineas.forEach(function (l, i) {
        plan.push({ r: r, texto: l, x0: x0, y: y, der: i === 0 ? r.der : null });
        y += alto;
      });
    });
    cv.height = y + 10;
    g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height);
    g.fillStyle = '#000'; g.strokeStyle = '#000'; g.textBaseline = 'top';
    plan.forEach(function (p) {
      if (p.linea) {
        g.setLineDash([6, 4]); g.lineWidth = 2;
        g.beginPath(); g.moveTo(M, p.y); g.lineTo(ANCHO - M, p.y); g.stroke();
        g.setLineDash([]);
        return;
      }
      g.font = fuente(p.r);
      if (p.r.centro) { g.textAlign = 'center'; g.fillText(p.texto, ANCHO / 2, p.y); }
      else { g.textAlign = 'left'; g.fillText(p.texto, p.x0, p.y); }
      if (p.der) { g.textAlign = 'right'; g.fillText(p.der, ANCHO - M, p.y); }
    });
    return cv;
  }

  function aComandos(cv) {
    var g = cv.getContext('2d');
    var px = g.getImageData(0, 0, cv.width, cv.height).data;
    var bpr = cv.width / 8, salida = [0x1B, 0x40], BANDA = 48;
    for (var y0 = 0; y0 < cv.height; y0 += BANDA) {
      var filas = Math.min(BANDA, cv.height - y0);
      salida.push(0x1D, 0x76, 0x30, 0x00, bpr & 0xFF, bpr >> 8, filas & 0xFF, filas >> 8);
      for (var yy = y0; yy < y0 + filas; yy++) {
        for (var bx = 0; bx < bpr; bx++) {
          var b = 0;
          for (var bit = 0; bit < 8; bit++) {
            if (px[(yy * cv.width + bx * 8 + bit) * 4] < 128) b |= (0x80 >> bit);
          }
          salida.push(b);
        }
      }
    }
    salida.push(0x1B, 0x64, 6);
    return new Uint8Array(salida);
  }

  return { dibujar: dibujar, aComandos: aComandos, dinero: dinero };
})();
