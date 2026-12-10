import { z } from "zod";

export const registerSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3, "Kullanıcı adı en az 3 karakter olmalıdır.")
    .max(24, "Kullanıcı adı en fazla 24 karakter olabilir.")
    .regex(
      /^[a-zA-Z0-9_çğıöşüÇĞİÖŞÜ]+$/,
      "Kullanıcı adı yalnızca harf, rakam ve alt çizgi içerebilir."
    ),
  email: z.string().trim().email("Geçerli bir e-posta adresi girin."),
  password: z
    .string()
    .min(6, "Şifre en az 6 karakter olmalıdır.")
    .max(72, "Şifre çok uzun."),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Geçerli bir e-posta adresi girin."),
  password: z.string().min(1, "Şifre gereklidir."),
});

export const createCommentSchema = z.object({
  movieId: z.number().int().positive(),
  parentId: z.string().min(1).nullable().optional(),
  rating: z.number().int().min(1).max(10).nullable().optional(),
  content: z
    .string()
    .trim()
    .min(3, "Yorum en az 3 karakter olmalıdır.")
    .max(2000, "Yorum en fazla 2000 karakter olabilir."),
  isSpoiler: z.boolean().default(false),
});

export const reportCommentSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(3, "Lütfen kısa bir bildirim nedeni seçin veya yazın.")
    .max(300, "Bildirim nedeni çok uzun."),
});

export const toggleListSchema = z.object({
  movieId: z.number().int().positive(),
  listType: z.enum(["WATCHLIST", "WATCHED", "FAVORITE"]),
});

export const wizardSchema = z.object({
  mood: z.enum([
    "zihin-acici",
    "gerilimli",
    "duygusal",
    "eglenceli",
    "epiks",
    "karanlik",
  ]),
  maxRuntime: z.enum(["any", "short", "medium", "long"]).default("any"),
  minImdb: z.number().min(0).max(10).default(7.5),
  audience: z.enum(["tek", "arkadas", "aile"]).default("tek"),
  genres: z.array(z.string().trim().min(1)).max(5).optional().default([]),
  era: z
    .enum(["any", "recent", "2020s", "2015s", "classics"])
    .optional()
    .default("any"),
  discoveryMode: z
    .enum(["popular", "hidden_gems", "surprise"])
    .optional()
    .default("popular"),
  mediaPreference: z
    .enum(["movie", "series", "mini", "all"])
    .optional()
    .default("movie"),
  excludeIds: z.array(z.number().int().positive()).max(100).optional().default([]),
  excludeWatched: z.boolean().optional().default(true),
  limit: z.number().int().min(1).max(6).optional().default(3),
  seed: z.number().int().optional().default(0),
});
