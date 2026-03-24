import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().email("Некорректный email"),
  password: z.string().min(1, "Введите пароль"),
});

export const registerSchema = z.object({
  name: z.string().min(2, "Имя должно быть не менее 2 символов"),
  email: z.string().email("Некорректный email"),
  password: z.string()
    .min(8, "Минимум 8 символов")
    .regex(/[A-ZА-ЯЁ]/, "Нужна хотя бы одна заглавная буква")
    .regex(/[0-9]/, "Нужна хотя бы одна цифра")
    .regex(/[^A-Za-zА-Яа-яЁё0-9]/, "Нужен хотя бы один спецсимвол"),
  confirmPassword: z.string(),
}).refine((d) => d.password === d.confirmPassword, {
  message: "Пароли не совпадают",
  path: ["confirmPassword"],
});

export const betFormSchema = z.object({
  sport: z.string().min(1, "Sport is required"),
  homeTeam: z.string().min(1, "Home team is required"),
  awayTeam: z.string().min(1, "Away team is required"),
  competition: z.string().min(1, "Competition is required"),
  matchDate: z.string().min(1, "Match date is required"),
  betType: z.enum(["winner", "total", "handicap", "btts"]),
  betDetail: z.string().optional(),
  odds: z.number().min(1.01, "Odds must be greater than 1"),
  stake: z.number().min(0.01, "Stake must be positive"),
  status: z.enum(["pending", "won", "lost", "void"]),
  matchId: z.string().optional(),
});

export const betSchema = betFormSchema;

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type BetFormInput = z.infer<typeof betFormSchema>;
export type BetInput = z.infer<typeof betSchema>;
