import { Router } from "express";
import {
  obtenerCarritos,
  obtenerCarritoPorId,
  crearCarrito,
  actualizarCarrito,
  eliminarCarrito,
} from "../controllers/carrito.controller.js";

const router = Router();

router.get("/", obtenerCarritos);
router.get("/:id", obtenerCarritoPorId);
router.post("/", crearCarrito);
router.put("/:id", actualizarCarrito);
router.delete("/:id", eliminarCarrito);

export default router;
