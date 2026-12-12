// Menú inicial de Velvety coffee & drinks (confirmado por Armando 29-nov-2026).
// En la parte 3 (administración) Nury podrá editarlo desde el sistema.
var TAMANOS = {
  c12: 'Caliente 12 oz',
  c16: 'Caliente 16 oz',
  f16: 'Frío 16 oz',
  f24: 'Frío 24 oz',
  u: ''
};
var ORDEN_TAMANOS = ['c12', 'c16', 'f16', 'f24', 'u'];

function cuatro(a, b, c, d) { return { c12: a, c16: b, f16: c, f24: d }; }
function frio(a, b) { return { f16: a, f24: b }; }

var SABORES_LATTE = ['Vainilla francesa', 'Caramelo', 'Vainilla sugar free'];
var SABORES_GALLETA = ['Pretzel', 'Lotus', 'Chispas de chocolate', 'Doble Chocolate', 'Oreo',
  'Avena-Arándano', 'Coco-Almendra', 'Vainilla Chocolate Blanco', 'Chai'];

var MENU = {
  categorias: [
    { id: 'clasico', nombre: 'Café clásico', bebida: true, productos: [
      { id: 'expresso', nombre: 'Expresso', precios: { c12: 40 }, detalle: '60 ml' },
      { id: 'americano', nombre: 'Americano', precios: cuatro(50, 60, 60, 80) },
      { id: 'latte', nombre: 'Latte', precios: cuatro(65, 75, 75, 95) },
      { id: 'capuccino', nombre: 'Capuccino', precios: cuatro(65, 75, 85, 105) },
      { id: 'moka', nombre: 'Moka', precios: cuatro(75, 85, 85, 105) },
      { id: 'latte-sabor', nombre: 'Latte con sabor', precios: cuatro(75, 85, 85, 105), opcion: { nombre: 'Sabor', valores: SABORES_LATTE } }
    ] },
    { id: 'lattes', nombre: 'Nuestros lattes', bebida: true, productos: [
      { id: 'rompope', nombre: 'Rompope Canela', precios: cuatro(85, 95, 90, 110) },
      { id: 'crema-coco', nombre: 'Crema de Coco', precios: cuatro(85, 95, 90, 110) },
      { id: 'horchata', nombre: 'Horchata Nuez', precios: cuatro(85, 95, 90, 110) },
      { id: 'chai-vainilla', nombre: 'Dirty Chai Vainilla', precios: cuatro(85, 95, 90, 110) },
      { id: 'chai-spiced', nombre: 'Dirty Chai Spiced', precios: cuatro(85, 95, 90, 110) },
      { id: 'cajeta', nombre: 'Cajeta', precios: cuatro(85, 95, 90, 110) }
    ] },
    { id: 'frappuccinos', nombre: 'Frappuccinos', bebida: true, productos: [
      { id: 'fp-original', nombre: 'Frappuccino Original (Café)', corto: 'Original (Café)', precios: frio(105, 125) },
      { id: 'fp-oreo', nombre: 'Frappuccino Oreo', corto: 'Oreo', precios: frio(105, 125) },
      { id: 'fp-nutella', nombre: 'Frappuccino Nutella', corto: 'Nutella', precios: frio(110, 130) },
      { id: 'fp-moka', nombre: 'Frappuccino Moka', corto: 'Moka', precios: frio(105, 125) },
      { id: 'fp-coco', nombre: 'Frappuccino Coco-Vainilla', corto: 'Coco-Vainilla', precios: frio(105, 125) },
      { id: 'fp-caramelo', nombre: 'Frappuccino Caramelo', corto: 'Caramelo', precios: frio(105, 125) },
      { id: 'fp-vainilla', nombre: 'Frappuccino Vainilla', corto: 'Vainilla', precios: frio(105, 125) },
      { id: 'fp-chai', nombre: 'Frappuccino Chai', corto: 'Chai', precios: frio(110, 130) }
    ] },
    { id: 'frappe', nombre: 'Frappé sin café', bebida: true, productos: [
      { id: 'fs-taro', nombre: 'Frappé Taro', corto: 'Taro', precios: frio(105, 125) },
      { id: 'fs-coco', nombre: 'Frappé Coco-Vainilla', corto: 'Coco-Vainilla', precios: frio(102, 122) },
      { id: 'fs-oreo', nombre: 'Frappé Oreo', corto: 'Oreo', precios: frio(105, 125) },
      { id: 'fs-nutella', nombre: 'Frappé Nutella', corto: 'Nutella', precios: frio(105, 125) },
      { id: 'fs-vainilla', nombre: 'Frappé Vainilla', corto: 'Vainilla', precios: frio(99, 119) },
      { id: 'fs-caramelo', nombre: 'Frappé Caramelo', corto: 'Caramelo', precios: frio(105, 125) },
      { id: 'fs-fresas', nombre: 'Frappé Fresas con crema', corto: 'Fresas con crema', precios: frio(110, 130) }
    ] },
    { id: 'sincafe', nombre: 'Sin café', bebida: true, productos: [
      { id: 'chocolate', nombre: 'Chocolate tradicional', precios: cuatro(65, 75, 75, 95) },
      { id: 'taro-latte', nombre: 'Taro latte', precios: cuatro(80, 90, 90, 110) },
      { id: 'matcha', nombre: 'Matcha latte', precios: cuatro(85, 95, 95, 115) }
    ] },
    // Menú de temporada (foto de Armando 11-dic-2026).
    { id: 'matcha-cat', nombre: 'Matcha', bebida: true, productos: [
      { id: 'matcha-frio', nombre: 'Matcha latte', precios: frio(95, 115) },
      { id: 'matcha-fresa', nombre: 'Matcha Fresa', precios: frio(110, 130) },
      { id: 'matcha-coco', nombre: 'Matcha coco', precios: frio(110, 130) }
    ] },
    { id: 'invierno', nombre: 'Especiales de invierno', bebida: true, productos: [
      { id: 'smores', nombre: "S'mores latte", precios: { c16: 110, f16: 110 } },
      { id: 'cookie-latte', nombre: 'Cookie Butter Latte', precios: { c16: 105, f16: 105 } },
      { id: 'cookie-matcha', nombre: 'Cookie Butter Matcha', precios: { c16: 105, f16: 105 } }
    ] },
    { id: 'postres', nombre: 'Postres', bebida: false, productos: [
      { id: 'galleta', nombre: 'Galleta', precios: { u: 65 }, opcion: { nombre: 'Sabor', valores: SABORES_GALLETA, varios: true } },
      { id: 'brownie', nombre: 'Brownie', precios: { u: 65 } },
      { id: 'cheesecake', nombre: 'Rebanada de cheesecake vasco', corto: 'Cheesecake vasco', precios: { u: 95 } }
    ] },
    // A prueba (Armando 11-dic-2026): precio aún no definido; se puede cambiar al vender.
    { id: 'gatote', nombre: 'Brownies (Gatote Gordo)', bebida: false, productos: [
      { id: 'gg-clasico', nombre: 'Brownie Clásico', precios: { u: 65 }, precioEditable: true },
      { id: 'gg-lotus', nombre: 'Brownie Lotus', precios: { u: 65 }, precioEditable: true },
      { id: 'gg-nuez', nombre: 'Brownie Nuez', precios: { u: 65 }, precioEditable: true }
    ] }
  ],
  extras: [
    { id: 'shot', nombre: 'Shot de café', precio: 15 },
    { id: 'vegetal', nombre: 'Leche vegetal', precio: 15, tipos: ['Avena', 'Coco'] },
    { id: 'deslactosada', nombre: 'Leche deslactosada', precio: 5 },
    { id: 'topping', nombre: 'Topping extra', precio: 15 },
    { id: 'coldfoam', nombre: 'Cold foam', precio: 15 },
    { id: 'azucar', nombre: 'Azúcar regular', precio: 0 },
    { id: 'stevia', nombre: 'Stevia', precio: 0 },
    { id: 'splenda', nombre: 'Splenda', precio: 0 },
    { id: 'mascabado', nombre: 'Mascabado', precio: 0 },
    { id: 'canela', nombre: 'Canela', precio: 0 }
  ]
};
