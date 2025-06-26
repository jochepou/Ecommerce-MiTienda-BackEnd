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
import Cupon from './Cupon.js';


// --- Definir Asociaciones ---

// Relaciones (me falta la del cupon)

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

// Carrito - Pedido (1:1)
Carrito.hasOne(Pedido, { foreignKey: 'idCarrito', sourceKey: 'id' });
Pedido.belongsTo(Carrito, { foreignKey: 'idCarrito', targetKey: 'id' });

// Usuario - Pedido (1:N)
Usuario.hasMany(Pedido, { foreignKey: 'idUsuario', sourceKey: 'id' });
Pedido.belongsTo(Usuario, { foreignKey: 'idUsuario', targetKey: 'id' });

// Relación: Un cupón puede estar asociado a muchos carritos
Cupon.hasMany(Carrito, {foreignKey: 'idCupon', sourceKey: 'id'});
// Relación: Un carrito tiene un cupón (opcional)
Carrito.belongsTo(Cupon, {foreignKey: 'idCupon',targetKey: 'id'});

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
    Cupon

};