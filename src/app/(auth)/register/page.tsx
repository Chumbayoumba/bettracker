"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { register as registerAction } from "@/actions/auth";
import { registerSchema, type RegisterInput } from "@/lib/validators";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useState } from "react";
import { TrendingUp, Mail, Lock, User, Loader2, Check, X, Eye, EyeOff } from "lucide-react";

const PASSWORD_RULES = [
  { label: "Минимум 8 символов", test: (p: string) => p.length >= 8 },
  { label: "Заглавная буква", test: (p: string) => /[A-ZА-ЯЁ]/.test(p) },
  { label: "Цифра", test: (p: string) => /[0-9]/.test(p) },
  { label: "Спецсимвол (!@#$...)", test: (p: string) => /[^A-Za-zА-Яа-яЁё0-9]/.test(p) },
];

export default function RegisterPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [showPwd, setShowPwd] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const { register, handleSubmit, watch, formState: { errors } } = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
  });

  const pwd = watch("password") || "";

  async function onSubmit(data: RegisterInput) {
    setLoading(true);
    const result = await registerAction(data);
    setLoading(false);
    if (result?.error) toast.error(result.error);
    else { toast.success("Аккаунт создан! Войдите."); router.push("/login"); }
  }

  return (
    <div className="w-full max-w-md space-y-8">
      <div className="flex flex-col items-center gap-3 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-lg">
          <TrendingUp className="h-7 w-7" />
        </div>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Bet Tracker</h1>
          <p className="text-sm text-muted-foreground mt-1">Создайте аккаунт для начала работы</p>
        </div>
      </div>

      <Card>
        <CardHeader className="pb-4">
          <CardTitle>Регистрация</CardTitle>
          <CardDescription>Заполните данные для создания аккаунта</CardDescription>
        </CardHeader>
        <form onSubmit={handleSubmit(onSubmit)}>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Имя</Label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input id="name" placeholder="Иван Иванов" className="pl-9" {...register("name")} />
              </div>
              {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input id="email" type="email" placeholder="you@example.com" className="pl-9" {...register("email")} />
              </div>
              {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Пароль</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input id="password" type={showPwd ? "text" : "password"} placeholder="Придумайте пароль" className="pl-9 pr-9" {...register("password")} />
                <button type="button" tabIndex={-1} onClick={() => setShowPwd(!showPwd)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                  {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {errors.password && <p className="text-xs text-destructive">{errors.password.message}</p>}
              {/* Password requirements indicator */}
              {pwd.length > 0 && (
                <div className="grid grid-cols-2 gap-1.5 pt-1">
                  {PASSWORD_RULES.map((rule) => {
                    const ok = rule.test(pwd);
                    return (
                      <div key={rule.label} className={`flex items-center gap-1.5 text-[11px] ${ok ? "text-emerald-500" : "text-muted-foreground"}`}>
                        {ok ? <Check className="h-3 w-3" /> : <X className="h-3 w-3" />}
                        {rule.label}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="confirmPassword">Повторите пароль</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input id="confirmPassword" type={showConfirm ? "text" : "password"} placeholder="Повторите пароль" className="pl-9 pr-9" {...register("confirmPassword")} />
                <button type="button" tabIndex={-1} onClick={() => setShowConfirm(!showConfirm)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                  {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {errors.confirmPassword && <p className="text-xs text-destructive">{errors.confirmPassword.message}</p>}
            </div>

            <div className="pt-2">
              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Создаём...</> : "Создать аккаунт"}
              </Button>
            </div>
          </CardContent>
        </form>
        <div className="px-6 pb-6 pt-2 text-center">
          <p className="text-sm text-muted-foreground">
            Уже есть аккаунт?{" "}
            <Link href="/login" className="text-primary font-medium underline underline-offset-4 hover:text-primary/80">Войти</Link>
          </p>
        </div>
      </Card>
    </div>
  );
}
