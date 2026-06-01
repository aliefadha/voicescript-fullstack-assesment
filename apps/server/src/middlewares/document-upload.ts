import multer from "multer";
import path from "path";
import fs from "fs";
import { AppError } from "@/errors/app-error";
import type { Request } from "express";

const UPLOAD_DIR = path.resolve("uploads/documents");

if (!fs.existsSync(UPLOAD_DIR)) {
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

const ALLOWED_MIME_TYPES = [
    "application/pdf",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "text/plain",
    "text/csv",
];

const storage = multer.diskStorage({
    destination: (_req, _file, cb) => {
        cb(null, UPLOAD_DIR);
    },
    filename: (req, file, cb) => {
        const submissionId = req.params.id ?? "unknown";
        const ext = path.extname(file.originalname);
        cb(null, `${submissionId}-${Date.now()}${ext}`);
    },
});

const documentFileFilter = (
    _req: Request,
    file: Express.Multer.File,
    cb: multer.FileFilterCallback,
) => {
    if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
        return cb(new AppError(400, "Only PDF, Word, and text documents are allowed"));
    }
    cb(null, true);
};

export const documentUpload = multer({
    storage,
    fileFilter: documentFileFilter,
    limits: {
        fileSize: 20 * 1024 * 1024, // 20 MB
    },
});
