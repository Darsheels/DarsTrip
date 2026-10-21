import { Router } from "express";
import { getRoute } from "../controllers/DirectionCodeController.js";

const router = Router();

router.post("/", getRoute);

export default router;