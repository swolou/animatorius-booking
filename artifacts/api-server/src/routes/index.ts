import { Router, type IRouter } from "express";
import healthRouter from "./health";
import charactersRouter from "./characters";
import bookingsRouter from "./bookings";
import storageRouter from "./storage";

const router: IRouter = Router();

router.use(healthRouter);
router.use(charactersRouter);
router.use(bookingsRouter);
router.use(storageRouter);

export default router;
