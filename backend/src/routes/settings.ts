import { Router } from "express";
import * as settings from "../controllers/settings.js";

export const settingsRouter = Router();

settingsRouter.get("/", settings.get);
settingsRouter.patch("/", settings.patch);
