import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { SportScenes } from "../components/SportScenes";
import { Button, FormError, PasswordInput, TextInput, errorMessage } from "../components/ui";
import { post, type User } from "../lib/api";
import { useMe } from "../lib/auth";

function AuthLayout({ title, intro, children }: { title: string; intro: string; children: React.ReactNode }) {
  const [typing, setTyping] = useState(false);
  return (
    <div className="grid min-h-dvh lg:grid-cols-[3fr_2fr]">
      <main
        className="order-2 flex flex-col bg-surface"
        onFocus={() => setTyping(true)}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setTyping(false);
        }}
      >
        <section aria-labelledby="auth-title" className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center px-5 py-10">
          <h1 id="auth-title" className="font-display text-3xl">
            {title}
          </h1>
          <p className="mt-2 text-ink-soft">{intro}</p>
          <div className="mt-6">{children}</div>
        </section>
        <p className="px-5 pb-6 text-center text-sm text-ink-soft">An undergraduate thesis project for student-athletes at Arellano University.</p>
      </main>
      <div className="order-1">
        <SportScenes hold={typing} />
      </div>
    </div>
  );
}

function useAuthSubmit(path: string) {
  const client = useQueryClient();
  const navigate = useNavigate();
  const location = useLocation();
  const destination = (location.state as { from?: string } | null)?.from ?? "/today";
  return useMutation({
    mutationFn: (payload: Record<string, unknown>) => post<User>(path, payload),
    onSuccess: (user) => {
      client.clear();
      client.setQueryData(["me"], user);
      navigate(destination, { replace: true });
    },
  });
}

export function LoginPage() {
  const me = useMe();
  const login = useAuthSubmit("/auth/login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [tried, setTried] = useState(false);
  if (me.data) return <Navigate to="/today" replace />;
  const missing = tried && (!email || !password);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    setTried(true);
    if (!email || !password) return;
    login.mutate({ email, password });
  };
  return (
    <AuthLayout title="Sign in" intro="Your study plan, built around practice, games and class.">
      <form onSubmit={submit} className="space-y-4" noValidate>
        <FormError message={missing ? "Enter your email and password." : login.isError ? errorMessage(login.error) : null} />
        <TextInput label="Email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <PasswordInput
          label="Password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <Button type="submit" loading={login.isPending} className="w-full">
          Sign in
        </Button>
      </form>
      <p className="mt-4 text-sm">
        <Link to="/forgot-password" className="font-medium text-accent hover:underline">
          Forgot password?
        </Link>
      </p>
      <p className="mt-5">
        New here?{" "}
        <Link to="/register" className="font-medium text-accent hover:underline">
          Create an account
        </Link>
      </p>
    </AuthLayout>
  );
}

export function RegisterPage() {
  const me = useMe();
  const register = useAuthSubmit("/auth/register");
  const [form, setForm] = useState({ name: "", email: "", sport: "", password: "" });
  if (me.data) return <Navigate to="/today" replace />;
  const set = (key: keyof typeof form) => (event: React.ChangeEvent<HTMLInputElement>) =>
    setForm((current) => ({ ...current, [key]: event.target.value }));
  const passwordError = form.password.length > 0 && form.password.length < 8 ? "Use at least 8 characters." : undefined;
  const submit = (event: FormEvent) => {
    event.preventDefault();
    register.mutate({ ...form, sport: form.sport.trim() || null });
  };
  return (
    <AuthLayout title="Create account" intro="Tell us when you train and attend class. It plans study time around both.">
      <form onSubmit={submit} className="space-y-4" noValidate>
        <FormError message={register.isError ? errorMessage(register.error) : null} />
        <TextInput label="Full name" autoComplete="name" required value={form.name} onChange={set("name")} />
        <TextInput label="Email" type="email" autoComplete="email" required value={form.email} onChange={set("email")} />
        <TextInput label="Sport (optional)" value={form.sport} onChange={set("sport")} placeholder="e.g. Basketball" />
        <PasswordInput
          label="Password"
          autoComplete="new-password"
          required
          value={form.password}
          onChange={set("password")}
          hint="At least 8 characters."
          error={passwordError}
        />
        <Button
          type="submit"
          loading={register.isPending}
          className="w-full"
          disabled={!form.name.trim() || !form.email || form.password.length < 8}
        >
          Create account
        </Button>
      </form>
      <p className="mt-5">
        Already have an account?{" "}
        <Link to="/login" className="font-medium text-accent hover:underline">
          Sign in
        </Link>
      </p>
    </AuthLayout>
  );
}

export function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const send = useMutation({ mutationFn: () => post<{ message: string }>("/auth/forgot", { email }) });
  const submit = (event: FormEvent) => {
    event.preventDefault();
    send.mutate();
  };
  return (
    <AuthLayout title="Forgot password" intro="We email you a link to set a new password.">
      {send.isSuccess ? (
        <p role="status">{send.data.message} It works once, for 30 minutes. Check your spam folder too.</p>
      ) : (
        <form onSubmit={submit} className="space-y-4" noValidate>
          <FormError message={send.isError ? errorMessage(send.error) : null} />
          <TextInput label="Email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          <Button type="submit" loading={send.isPending} className="w-full" disabled={!email}>
            Send link
          </Button>
        </form>
      )}
      <p className="mt-5">
        <Link to="/login" className="font-medium text-accent hover:underline">
          Back to sign in
        </Link>
      </p>
    </AuthLayout>
  );
}

export function ResetPasswordPage() {
  const [params] = useSearchParams();
  const token = params.get("token") ?? "";
  const reset = useAuthSubmit("/auth/reset");
  const [password, setPassword] = useState("");
  const passwordError = password.length > 0 && password.length < 8 ? "Use at least 8 characters." : undefined;
  const submit = (event: FormEvent) => {
    event.preventDefault();
    reset.mutate({ token, password });
  };
  return (
    <AuthLayout title="Set a new password" intro="After this, other devices signed in to your account are signed out.">
      {token ? (
        <form onSubmit={submit} className="space-y-4" noValidate>
          <FormError message={reset.isError ? errorMessage(reset.error) : null} />
          <PasswordInput
            label="New password"
            autoComplete="new-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            hint="At least 8 characters."
            error={passwordError}
          />
          <Button type="submit" loading={reset.isPending} className="w-full" disabled={password.length < 8}>
            Save and sign in
          </Button>
        </form>
      ) : (
        <p>This link is incomplete. Open the link from the email again, or ask for a new one.</p>
      )}
      <p className="mt-5">
        <Link to="/forgot-password" className="font-medium text-accent hover:underline">
          Ask for a new link
        </Link>
      </p>
    </AuthLayout>
  );
}
