import express from "express";
import {
  getCoordinates,
  getCitySuggestions,
} from "../controllers/GeoCodeController.js";

const router = express.Router();

router.get("/", getCoordinates);
router.get("/suggest", getCitySuggestions);

export default router;
