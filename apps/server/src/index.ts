import { env } from "@voicescript-fullstack-assesment/env/server";
import cors from "cors";
import express from "express";
import path from "path";
import routes from "./routes";
import { errorHandler } from "./middlewares/error-handler";

const app = express();

app.use(
  cors({
    origin: env.CORS_ORIGIN,
    methods: ["GET", "POST", "PATCH", "OPTIONS", "DELETE"],
  }),
);

app.use(express.json());

app.use("/uploads", express.static(path.resolve("uploads")));

app.use("/api", routes)

app.use(errorHandler)

app.listen(3000, () => {
  console.log("Server is running on http://localhost:3000");
});
