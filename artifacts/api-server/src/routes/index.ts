import { Router, type IRouter } from "express";
import healthRouter from "./health";
import sitesRouter from "./sites";
import openaiRouter from "./openai";
import uploadRouter from "./upload";

const router: IRouter = Router();

router.use(healthRouter);
router.use(sitesRouter);
router.use(openaiRouter);
router.use(uploadRouter);

export default router;
