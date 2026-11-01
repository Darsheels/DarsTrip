import { Router } from "express";
import {
  createTrip,
  deleteTrip,
  getTrip,
  listTrips,
} from "../controllers/TripsController.js";
import { requireSession } from "../middleware/session.js";

const router = Router();

router.use(requireSession);

router.post("/", createTrip);
router.get("/", listTrips);
router.get("/:id", getTrip);
router.delete("/:id", deleteTrip);

export default router;
