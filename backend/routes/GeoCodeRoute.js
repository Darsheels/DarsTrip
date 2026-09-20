import express from "express";
import { getCoordinates } from "../controllers/GeoCodeController.js";

const router = express.Router();

router.get("/getCoordinates", getCoordinates);

export default router;