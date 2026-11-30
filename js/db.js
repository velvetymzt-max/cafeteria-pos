// Guardado de ventas en el propio aparato (IndexedDB). Funciona sin internet.
// El nombre del cliente NO se guarda (decisión de Armando 29-nov-2026): solo se imprime.
var BD = (function () {
  var NOMBRE = 'velvety-pos', VERSION = 1, bd = null;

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

  async function ventasDeHoy() {
    var d = await abrir();
    var hoy = new Date(); hoy.setHours(0, 0, 0, 0);
    return new Promise(function (ok, mal) {
      var res = [];
      var req = d.transaction('ventas').objectStore('ventas').index('fecha')
        .openCursor(IDBKeyRange.lowerBound(hoy.toISOString()));
      req.onsuccess = function () {
        var c = req.result;
        if (c) { res.push(c.value); c.continue(); } else ok(res);
      };
      req.onerror = function () { mal(req.error); };
    });
  }

  return { guardarVenta: guardarVenta, siguienteFolio: siguienteFolio, ventasDeHoy: ventasDeHoy };
})();
