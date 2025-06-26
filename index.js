import express from 'express';
import sequelize from './src/db/connection.js';

// Importa tus modelos y relaciones (asegúrate que el archivo existe y exporta lo necesario)
import './src/models/index.js';

import categoriaRoutes from './src/routes/categoria.routes.js';
import etiquetaRoutes from './src/routes/etiqueta.routes.js';
import usuarioRoutes from './src/routes/usuario.routes.js';
import carritoxproductoRoutes from './src/routes/carritoxproducto.routes.js';
import productoRoutes from './src/routes/producto.routes.js';
import proveedorRoutes from './src/routes/proveedor.routes.js';
import telefonoRoutes from './src/routes/telefono.routes.js';
import carritoRoutes from './src/routes/carrito.routes.js';
import cuponRoutes from './src/routes/cupon.routes.js';






const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

// Ruta simple de prueba
app.get('/', (req, res) => {
  res.send('¡Backend funcionando correctamente!');
});

// Usar rutas importadas


app.use('/api/categorias', categoriaRoutes);
app.use('/api/etiquetas', etiquetaRoutes);
app.use('/api/usuarios', usuarioRoutes);
app.use('/api/carritoxproductos', carritoxproductoRoutes);
app.use('/api/productos', productoRoutes);
app.use('/api/proveedores', proveedorRoutes);
app.use('/api/telefonos', telefonoRoutes);
app.use('/api/carritos', carritoRoutes);
app.use('/api/cupones', cuponRoutes);





// Iniciar servidor y probar conexión
async function startServer() {
  try {
    await sequelize.authenticate();
    console.log('✅ Conexión a la base de datos establecida correctamente.');

    await sequelize.sync({ alter: true });  // <--- Aquí sincronizas modelos y tablas
    console.log('🔄 Modelos sincronizados con la base de datos.');

    app.listen(PORT, () => {
      console.log(`🚀 Servidor corriendo en http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('❌ Error al conectar a la base de datos:', error);
  }
}

startServer();