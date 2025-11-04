import sequelize from '../db/connection.js';

// Importa todos los modelos (nota las extensiones .js)

import Usuario from './Usuario.js';
import Proveedor from './Proveedor.js';
import Producto from './Producto.js';
import Carrito from './Carrito.js';
import CarritoxProducto from './CarritoxProducto.js';
import Categoria from './Categoria.js';
import Etiqueta from './Etiqueta.js';
import Telefono from './Telefono.js';
import Pedido from './Pedido.js';
import Admin from './Admin.js';
import PedidoxProducto from './PedidoxProducto.js';


// --- Definir Asociaciones ---

// Relaciones

// Proveedor - Producto (1:N)
Proveedor.hasMany(Producto, { foreignKey: 'idProveedor', sourceKey: 'id' });
Producto.belongsTo(Proveedor, { foreignKey: 'idProveedor', targetKey: 'id' });

// Producto - Categoria (1:N)
Categoria.hasMany(Producto, { foreignKey: 'idCategoria', sourceKey: 'id' });
Producto.belongsTo(Categoria, { foreignKey: 'idCategoria', targetKey: 'id' });

// Producto - Etiqueta (1:N)
Etiqueta.hasMany(Producto, { foreignKey: 'idEtiqueta', sourceKey: 'id' });
Producto.belongsTo(Etiqueta, { foreignKey: 'idEtiqueta', targetKey: 'id' });

// Producto - CarritoxProducto (1:N)
Producto.hasMany(CarritoxProducto, { foreignKey: 'idProducto', sourceKey: 'id' });
CarritoxProducto.belongsTo(Producto, { foreignKey: 'idProducto', targetKey: 'id' });

// CarritoxProducto - Carrito (1:N)
Carrito.hasMany(CarritoxProducto, { foreignKey: 'idCarrito', sourceKey: 'id' });
CarritoxProducto.belongsTo(Carrito, { foreignKey: 'idCarrito', targetKey: 'id' });

// Usuario - Carrito (1:N)
Usuario.hasMany(Carrito, { foreignKey: 'idUsuario', sourceKey: 'id' });
Carrito.belongsTo(Usuario, { foreignKey: 'idUsuario', targetKey: 'id' });

// Telefono - Cliente (1:N)
Usuario.hasMany(Telefono, { foreignKey: 'idUsuario', sourceKey: 'id' });
Telefono.belongsTo(Usuario, { foreignKey: 'idUsuario', targetKey: 'id' });

Carrito.hasOne(Pedido, {
  foreignKey: 'idCarrito'
});

Pedido.belongsTo(Carrito, {
  foreignKey: 'idCarrito',
  onDelete: 'SET NULL',  // Si se borra el carrito, pedido.idCarrito = NULL
  onUpdate: 'CASCADE'
});

// Usuario - Pedido (1:N)
Usuario.hasMany(Pedido, { foreignKey: 'idUsuario', sourceKey: 'id' });
Pedido.belongsTo(Usuario, { foreignKey: 'idUsuario', targetKey: 'id' });

// Pedido y PedidoxProducto
// Relaciones directas para acceso más fácil
PedidoxProducto.belongsTo(Pedido, { foreignKey: 'idPedido', targetKey: 'id' });
Pedido.hasMany(PedidoxProducto, { foreignKey: 'idPedido', targetKey: 'id' });

//Producto y PedidoxProducto
PedidoxProducto.belongsTo(Producto, { foreignKey: 'idProducto', targetKey: 'id' });
Producto.hasMany(PedidoxProducto, { foreignKey: 'idProducto', targetKey: 'id' });

// RELACIONES CON ADMIN (las que FALTABAN!)
Admin.hasMany(Producto, { foreignKey: 'idAdmin' });
Producto.belongsTo(Admin, { foreignKey: 'idAdmin' });

Admin.hasMany(Categoria, { foreignKey: 'idAdmin' });
Categoria.belongsTo(Admin, { foreignKey: 'idAdmin' });

Admin.hasMany(Etiqueta, { foreignKey: 'idAdmin' });
Etiqueta.belongsTo(Admin, { foreignKey: 'idAdmin' });



// Exporta la instancia de sequelize y todos los modelos usando named exports

export {

    sequelize,

    Usuario,
    Proveedor,
    Producto,
    Carrito,
    CarritoxProducto,
    Categoria,
    Etiqueta,
    Telefono,
    Pedido,
    PedidoxProducto,
    Admin
};