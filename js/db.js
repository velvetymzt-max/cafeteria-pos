// Guardado de ventas en el propio aparato (IndexedDB). Funciona sin internet.
// El nombre del cliente NO se guarda (decisión de Armando 29-nov-2026): solo se imprime.
var BD = (function () {
  var NOMBRE = 'velvety-pos', VERSION = 2, bd = null;

  function abrir() {
    if (bd) return Promise.resolve(bd);
    return new Promise(function (ok, mal) {
      var req = indexedDB.open(NOMBRE, VERSION);
      req.onupgradeneeded = function () {
        var d = req.result;
        if (!d.objectStoreNames.contains('ventas')) {
          var s = d.createObjectStore('ventas', { keyPath: 'folio' });
          s.createIndex('fecha', 'fecha');
        }
        // Parte 2: turnos cerrados (con su corte).
        if (!d.objectStoreNames.contains('turnos')) {
          d.createObjectStore('turnos', { keyPath: 'id' }).createIndex('inicio', 'inicio');
        }
      };
      req.onsuccess = function () { bd = req.result; ok(bd); };
      req.onerror = function () { mal(req.error); };
    });
  }

  function siguienteFolio() {
    var n = parseInt(localStorage.getItem('velvety-folio') || '0', 10) + 1;
    localStorage.setItem('velvety-folio', String(n));
    return n;
  }

  async function guardarVenta(venta) {
    var d = await abrir();
    var copia = JSON.parse(JSON.stringify(venta));
    delete copia.cliente;
    return new Promise(function (ok, mal) {
      var tx = d.transaction('ventas', 'readwrite');
      tx.objectStore('ventas').put(copia);
      tx.oncomplete = function () { ok(); };
      tx.onerror = function () { mal(tx.error); };
    });
  }

  async function ventasDesde(fechaISO) {
    var d = await abrir();
    return new Promise(function (ok, mal) {
      var res = [];
      var req = d.transaction('ventas').objectStore('ventas').index('fecha')
        .openCursor(IDBKeyRange.lowerBound(fechaISO));
      req.onsuccess = function () {
        var c = req.result;
        if (c) { res.push(c.value); c.continue(); } else ok(res);
      };
      req.onerror = function () { mal(req.error); };
    });
  }

  function ventasDeHoy() {
    var hoy = new Date(); hoy.setHours(0, 0, 0, 0);
    return ventasDesde(hoy.toISOString());
  }

  async function ventasDeTurno(turno) {
    var v = await ventasDesde(turno.inicio);
    return v.filter(function (x) { return x.turno === turno.id; });
  }

  async function guardarTurno(turno) {
    var d = await abrir();
    return new Promise(function (ok, mal) {
      var tx = d.transaction('turnos', 'readwrite');
      tx.objectStore('turnos').put(JSON.parse(JSON.stringify(turno)));
      tx.oncomplete = function () { ok(); };
      tx.onerror = function () { mal(tx.error); };
    });
  }

  return { guardarVenta: guardarVenta, siguienteFolio: siguienteFolio, ventasDeHoy: ventasDeHoy,
    ventasDeTurno: ventasDeTurno, guardarTurno: guardarTurno };
})();
