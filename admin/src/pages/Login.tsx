import { useState, type FormEvent } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { AlertCircle, ShieldCheck } from "lucide-react";
import { useAuth } from "@/auth/AuthContext";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { BrandMark } from "@/components/layout/BrandMark";

function messageFor(code: string): string {
  switch (code) {
    case "invalid_credentials":
      return "البريد الإلكتروني أو كلمة المرور غير صحيحة.";
    case "too_many_attempts":
      return "محاولات كثيرة. الرجاء المحاولة بعد قليل.";
    case "auth_not_configured":
      return "المصادقة غير مهيأة على الخادم.";
    default:
      return "تعذّر تسجيل الدخول. حاولي مرة أخرى.";
  }
}

export default function Login() {
  const { status, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation() as { state?: { from?: { pathname?: string } } };
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (status === "authenticated") return <Navigate to="/dashboard" replace />;

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await login(email, password);
      void navigate(location.state?.from?.pathname ?? "/dashboard", { replace: true });
    } catch (err) {
      setError(messageFor((err as Error).message));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="relative grid min-h-screen place-items-center overflow-hidden bg-bg p-4">
      {/* Soft brand glow behind the card */}
      <div
        aria-hidden
        className="pointer-events-none absolute -top-40 left-1/2 h-[480px] w-[720px] -translate-x-1/2 rounded-full bg-brand-soft blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-48 -left-24 h-[360px] w-[360px] rounded-full bg-gold-soft/70 blur-3xl"
      />

      <div className="relative w-full max-w-[400px]">
        <div className="rounded-3xl border border-line bg-surface p-8 shadow-pop sm:p-10">
          <div className="mb-8 flex flex-col items-center gap-3 text-center">
            <BrandMark size={52} />
            <div>
              <h1 className="text-xl font-semibold tracking-tight text-ink">مرحبا بك في Bellevia</h1>
              <p className="mt-1 text-sm text-muted">سجّلي الدخول إلى لوحة التحكم</p>
            </div>
          </div>

          {error && (
            <div className="mb-5 flex items-center gap-2 rounded-xl border border-danger/15 bg-danger-soft px-3 py-2.5 text-sm font-medium text-danger">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {error}
            </div>
          )}

          <form onSubmit={submit} className="space-y-4">
            <Input
              label="البريد الإلكتروني"
              type="email"
              dir="ltr"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="username"
              placeholder="name@example.com"
              className="text-start"
            />
            <Input
              label="كلمة المرور"
              type="password"
              dir="ltr"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
              placeholder="••••••••"
              className="text-start"
            />
            <Button type="submit" size="lg" className="mt-2 w-full" disabled={busy}>
              {busy ? "جارٍ الدخول…" : "تسجيل الدخول"}
            </Button>
          </form>
        </div>

        <p className="mt-5 flex items-center justify-center gap-1.5 text-xs text-faint">
          <ShieldCheck className="h-3.5 w-3.5" />
          اتصال آمن — مخصص لفريق Bellevia فقط
        </p>
      </div>
    </div>
  );
}
