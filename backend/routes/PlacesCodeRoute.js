import { Router } from "express";
import { getNearbyPlaces } from "../controllers/PlacesCodeController.js";

const router = Router();

router.get("/", getNearbyPlaces);

export default router;