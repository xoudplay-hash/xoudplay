import type { Express, Request, Response } from "express";
import express from "express";
import { sdk } from "./_core/sdk";
import { storagePut } from "./storage";
import { uploadProfileMedia } from "./db";

const allowedTypes = new Set(["video/mp4", "video/webm", "video/quicktime"]);
const maxBytes = 30 * 1024 * 1024;

export function registerMediaRoutes(app: Express) {
  app.post("/api/media/profile/:kind", express.raw({ type: () => true, limit: "30mb" }), async (req: Request, res: Response) => {
    try {
      let user;
      try { user = await sdk.authenticateRequest(req); } catch { user = null; }
      if (!user) return res.status(401).json({ message: "Entre na XOUD PLAY para alterar seu perfil." });
      const kind = req.params.kind === "cover" ? "cover" : req.params.kind === "avatar" ? "avatar" : null;
      if (!kind) return res.status(400).json({ message: "Tipo de imagem inválido." });
      const contentType = String(req.headers["content-type"] ?? "").split(";")[0].toLowerCase();
      const isImage = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]).has(contentType);
      const isVideo = new Set(["video/mp4", "video/webm", "video/quicktime"]).has(contentType);
      if (!isImage && !(kind === "cover" && isVideo)) return res.status(415).json({ message: kind === "cover" ? "Use JPG, PNG, GIF, WebP, MP4, WebM ou MOV na capa." : "Use JPG, PNG, GIF ou WebP na foto de perfil." });
      const bytes = Buffer.isBuffer(req.body) ? req.body : Buffer.from([]);
      const maxBytes = kind === "avatar" ? 5 * 1024 * 1024 : 30 * 1024 * 1024;
      if (bytes.length < 100) return res.status(400).json({ message: "O arquivo está vazio ou inválido." });
      if (bytes.length > maxBytes) return res.status(413).json({ message: kind === "avatar" ? "A foto deve ter no máximo 5 MB." : "A capa deve ter no máximo 30 MB." });
      const result = await uploadProfileMedia({ userId: user.id, kind, bytes, contentType });
      return res.status(201).json(result);
    } catch (error) {
      console.error("[Media] Profile upload failed", error);
      return res.status(500).json({ message: "Não foi possível salvar o arquivo. Tente novamente." });
    }
  });

  app.post("/api/media/reels", express.raw({ type: () => true, limit: "30mb" }), async (req: Request, res: Response) => {
    try {
      let user;
      try { user = await sdk.authenticateRequest(req); } catch { user = null; }
      if (!user) return res.status(401).json({ message: "Entre na XOUD PLAY para publicar um Reel." });
      const contentType = String(req.headers["content-type"] ?? "").split(";")[0].toLowerCase();
      if (!allowedTypes.has(contentType)) return res.status(415).json({ message: "Formato inválido. Use MP4, WebM ou MOV." });
      const bytes = Buffer.isBuffer(req.body) ? req.body : Buffer.from([]);
      if (!bytes.length) return res.status(400).json({ message: "Nenhum vídeo foi recebido." });
      if (bytes.byteLength > maxBytes) return res.status(413).json({ message: "O Reel deve ter no máximo 30 MB." });
      const extension = contentType === "video/mp4" ? "mp4" : contentType === "video/quicktime" ? "mov" : "webm";
      const uploaded = await storagePut(`users/${user.id}/reels/${Date.now()}-${Math.random().toString(36).slice(2)}.${extension}`, bytes, contentType);
      return res.status(201).json({ url: uploaded.url, key: uploaded.key, contentType });
    } catch (error) {
      console.error("[Media] Reel upload failed", error);
      return res.status(500).json({ message: "Não foi possível enviar o vídeo. Tente novamente." });
    }
  });
}
