import { Router, type IRouter } from "express";
import healthRouter from "./health";
import settingsRouter from "./settings";
import webhookRouter from "./webhook";

const router: IRouter = Router();

router.use(healthRouter);
router.use(settingsRouter);
router.use(webhookRouter);

export default router;
