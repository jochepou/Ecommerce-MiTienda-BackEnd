import { Router } from "express";
import {
  obtenerCarritoxProductos,
  obtenerCarritoxProductoPorId,
  crearCarritoxProducto,
  actualizarCarritoxProducto,
  eliminarCarritoxProducto,
} from "../controllers/carritoxproducto.controller.js";

const router = Router();

router.get("/", obtenerCarritoxProductos);
router.get("/:id", obtenerCarritoxProductoPorId);
router.post("/", crearCarritoxProducto);
router.put("/:id", actualizarCarritoxProducto);
router.delete("/:id", eliminarCarritoxProducto);

export default router;
