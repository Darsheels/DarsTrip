import { Router } from "express";
import { getRoute } from "../controllers/DirectionsCodeController.js";

const router = Router();

router.post("/", getRoute);

export default router;