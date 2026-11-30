// Conexión Bluetooth (BLE) con la impresora térmica de 58 mm (se anuncia como "MTP-2").
// Probado 29-nov-2026 en Galaxy A16 con Chrome: canal 000018f0 / 00002af1.
var Impresora = (function () {
  var SERVICIOS = [
    '000018f0-0000-1000-8000-00805f9b34fb',
    '49535343-fe7d-4ae5-8fa9-9fafd205e455',
    'e7810a71-73ae-499d-8c15-faa9aef0c3f2',
    '0000ff00-0000-1000-8000-00805f9b34fb',
    '0000ffe0-0000-1000-8000-00805f9b34fb'
  ];
  var dispositivo = null, canal = null, alCambiar = function () {};

  function estado() {
    if (canal && dispositivo && dispositivo.gatt.connected) return 'conectada';
    if (dispositivo) return 'desconectada';
    return 'sin-impresora';
  }
  function avisar() { alCambiar(estado(), dispositivo ? dispositivo.name : ''); }

  async function buscarCanal(servidor) {
    var servicios = await servidor.getPrimaryServices();
    for (var i = 0; i < servicios.length; i++) {
      var cars = await servicios[i].getCharacteristics();
      for (var j = 0; j < cars.length; j++) {
        var p = cars[j].properties;
        if (p.write || p.writeWithoutResponse) return cars[j];
      }
    }
    return null;
  }

  async function conectarGatt() {
    var servidor = await dispositivo.gatt.connect();
    canal = await buscarCanal(servidor);
    if (!canal) throw new Error('La impresora no tiene canal para imprimir.');
    avisar();
  }

  async function elegir() {
    if (!navigator.bluetooth) throw new Error('Este navegador no tiene Bluetooth web. Usa Google Chrome.');
    dispositivo = await navigator.bluetooth.requestDevice({ acceptAllDevices: true, optionalServices: SERVICIOS });
    dispositivo.addEventListener('gattserverdisconnected', function () { canal = null; avisar(); });
    await conectarGatt();
  }

  async function asegurar() {
    if (estado() === 'conectada') return;
    if (!dispositivo) throw new Error('Primero conecta la impresora.');
    await conectarGatt();
  }

  async function enviar(bytes) {
    await asegurar();
    var datos = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
    var TAM = 100;
    for (var i = 0; i < datos.length; i += TAM) {
      var trozo = datos.slice(i, i + TAM);
      if (canal.properties.writeWithoutResponse) await canal.writeValueWithoutResponse(trozo);
      else await canal.writeValue(trozo);
      await new Promise(function (r) { setTimeout(r, 40); });
    }
  }

  return {
    elegir: elegir,
    enviar: enviar,
    estado: estado,
    alCambiar: function (fn) { alCambiar = fn; avisar(); }
  };
})();
