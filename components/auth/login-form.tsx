"use client";

import React, { useActionState, useEffect, useRef, useState, useTransition } from "react";
import {
  AlertCircle,
  ArrowRight,
  Briefcase,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  ShieldCheck,
  Zap,
} from "lucide-react";
import { type DemoAccount, type UserRole } from "@/lib/auth-shared";
import {
  demoLoginAction,
  loginAction,
  type LoginActionState,
} from "@/app/login/actions";

interface LoginFormProps {
  nextPath?: string | null;
  demoAccounts?: DemoAccount[];
}

export function LoginForm({ nextPath, demoAccounts = [] }: LoginFormProps) {
  const [state, formAction, isPending] = useActionState<
    LoginActionState | undefined,
    FormData
  >(loginAction, undefined);
  const [demoPendingRole, setDemoPendingRole] = useState<UserRole | null>(null);
  const [isDemoPending, startDemoTransition] = useTransition();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const emailInputRef = useRef<HTMLInputElement>(null);
  const passwordInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (state?.error) {
      emailInputRef.current?.focus();
    }
  }, [state?.error]);

  const handleFillAccount = (account: DemoAccount) => {
    setEmail(account.email);
    setPassword(account.password);
    passwordInputRef.current?.focus();
  };

  const handleDemoSignIn = (role: UserRole) => {
    setDemoPendingRole(role);
    startDemoTransition(async () => {
      await demoLoginAction(role, nextPath);
      setDemoPendingRole(null);
    });
  };

  const busy = isPending || isDemoPending;

  return (
    <div className="min-h-screen w-full bg-[#f8fafc] flex flex-col items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-md space-y-6">
        {/* Brand Header */}
        <div className="flex flex-col items-center text-center">
          <div className="flex items-center justify-center w-12 h-12 rounded-2xl bg-[#083a60] text-white shadow-sm mb-4 relative">
            <div className="flex items-center justify-center w-8 h-8 rounded-xl bg-amber-400 text-slate-950">
              <Zap
                className="w-4 h-4 fill-slate-950 stroke-slate-950"
                aria-hidden="true"
              />
            </div>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Sign in to PTP Connect
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Power To Power · Fleet &amp; Rental Operations Portal
          </p>
        </div>

        {/* Main Sign-In Card */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6">
          <form action={formAction} className="space-y-4">
            {nextPath ? (
              <input type="hidden" name="next" value={nextPath} />
            ) : null}

            {state?.error && (
              <div
                id="login-error"
                role="alert"
                aria-live="polite"
                className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-800"
              >
                <AlertCircle
                  className="w-4 h-4 text-rose-600 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <span>{state.error}</span>
              </div>
            )}

            <div className="space-y-1.5">
              <label
                htmlFor="email"
                className="block text-sm font-semibold text-slate-800"
              >
                Email address{" "}
                <span aria-hidden="true" className="text-rose-600">
                  *
                </span>
              </label>
              <input
                ref={emailInputRef}
                id="email"
                name="email"
                type="email"
                autoComplete="username"
                spellCheck={false}
                autoCapitalize="none"
                autoCorrect="off"
                enterKeyHint="next"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                aria-invalid={state?.error ? "true" : undefined}
                aria-describedby={state?.error ? "login-error" : undefined}
                className="w-full min-h-12 px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 placeholder-slate-400 text-base focus:outline-none focus:ring-2 focus:ring-[#083a60] focus:border-transparent transition-shadow"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="password"
                className="block text-sm font-semibold text-slate-800"
              >
                Password{" "}
                <span aria-hidden="true" className="text-rose-600">
                  *
                </span>
              </label>
              <div className="relative">
                <input
                  ref={passwordInputRef}
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  enterKeyHint="done"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  aria-invalid={state?.error ? "true" : undefined}
                  aria-describedby={state?.error ? "login-error" : undefined}
                  className="w-full min-h-12 pl-3.5 pr-12 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 placeholder-slate-400 text-base focus:outline-none focus:ring-2 focus:ring-[#083a60] focus:border-transparent transition-shadow"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-pressed={showPassword}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 inline-flex items-center justify-center w-10 h-10 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#083a60] cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Eye className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full min-h-12 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#083a60] hover:bg-[#0c4a7e] disabled:opacity-60 disabled:cursor-not-allowed text-white text-sm font-semibold shadow-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#083a60] cursor-pointer"
            >
              {isPending ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  <span>Signing in…</span>
                </>
              ) : (
                <>
                  <span>Sign In</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </>
              )}
            </button>
          </form>

          {/* Dummy Accounts Section (local development only) */}
          {demoAccounts.length > 0 && (
            <div className="pt-5 border-t border-slate-200 space-y-3">
              <div className="flex items-center justify-between">
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <KeyRound className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Demo Accounts</span>
                </div>
                <span className="text-[11px] text-slate-500">
                  Click to fill or sign in
                </span>
              </div>

              <div className="space-y-2.5">
                {demoAccounts.map((account) => {
                  const isRoleAdmin = account.role === "admin";
                  const isThisDemoLoading =
                    isDemoPending && demoPendingRole === account.role;

                  return (
                    <div
                      key={account.id}
                      className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="space-y-0.5 min-w-0">
                          <div className="flex items-center gap-2">
                            <span
                              className={
                                isRoleAdmin
                                  ? "inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-[#083a60] text-white"
                                  : "inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-amber-100 text-amber-900 border border-amber-200"
                              }
                            >
                              {isRoleAdmin ? (
                                <ShieldCheck className="w-3 h-3" aria-hidden="true" />
                              ) : (
                                <Briefcase className="w-3 h-3" aria-hidden="true" />
                              )}
                              <span>{account.roleLabel}</span>
                            </span>
                            <span className="text-xs font-semibold text-slate-800 truncate">
                              {account.name}
                            </span>
                          </div>
                          <p className="text-xs text-slate-500 leading-snug">
                            {account.summary}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <div className="text-[11px] font-mono text-slate-700 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 leading-tight">
                          <div>{account.email}</div>
                          <div className="text-slate-500">
                            Pass: <span className="text-slate-800">{account.password}</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleFillAccount(account)}
                            className="min-h-9 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 disabled:opacity-50 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
                          >
                            Fill
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleDemoSignIn(account.role)}
                            className="min-h-9 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#083a60] hover:bg-[#0c4a7e] disabled:opacity-50 text-white text-xs font-semibold transition-colors cursor-pointer"
                          >
                            {isThisDemoLoading ? (
                              <Loader2
                                className="w-3.5 h-3.5 animate-spin"
                                aria-hidden="true"
                              />
                            ) : null}
                            <span>Sign in</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
