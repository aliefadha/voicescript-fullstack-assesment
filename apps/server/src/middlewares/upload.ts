import multer from "multer";
import path from "path";
import fs from "fs";
import { AppError } from "@/errors/app-error";
import type { Request } from "express";

const UPLOAD_DIR = path.resolve("uploads");

// Ensure uploads directory exists
if (!fs.existsSync(UPLOAD_DIR)) {
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

const storage = multer.diskStorage({
    destination: (_req, _file, cb) => {
        cb(null, UPLOAD_DIR);
    },
    filename: (req, file, cb) => {
        const jobId = req.params.id ?? "unknown";
        const ext = path.extname(file.originalname);
        const filename = `${jobId}-${Date.now()}${ext}`;
        cb(null, filename);
    },
});

const audioFileFilter = (
    _req: Request,
    file: Express.Multer.File,
    cb: multer.FileFilterCallback,
) => {
    if (!file.mimetype.startsWith("audio/")) {
        return cb(new AppError(400, "Only audio files are allowed"));
    }
    cb(null, true);
};

export const upload = multer({
    storage,
    fileFilter: audioFileFilter,
    limits: {
        fileSize: 100 * 1024 * 1024, // 100 MB
    },
});
