"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function VerifyEmailPage() {
  const [status, setStatus] = useState<"loading" | "success" | "error">("loading");
  const [message, setMessage] = useState("Confirming your email address…");
  const [resending, setResending] = useState(false);
  const [resent, setResent] = useState(false);
  const [email, setEmail] = useState("");

  async function resendConfirmation() {
    setResending(true);
    try {
      const result = await api<{ message: string }>(
        "/auth/resend-verification",
        { method: "POST", body: JSON.stringify({ email }) },
        { auth: false, retry: false },
      );
      setResent(true);
      toast.success(result.message || "A new confirmation email has been requested.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not request a new confirmation email.");
    } finally {
      setResending(false);
    }
  }

  useEffect(() => {
    const token = new URLSearchParams(window.location.search).get("token");
    if (!token) {
      setStatus("error");
      setMessage("This confirmation link is missing its token.");
      return;
    }
    api<{ message: string }>(
      "/auth/verify-email",
      { method: "POST", body: JSON.stringify({ token }) },
      { auth: false, retry: false },
    )
      .then((result) => {
        setStatus("success");
        setMessage(result.message || "Your email address has been confirmed.");
      })
      .catch((error: unknown) => {
        setStatus("error");
        setMessage(error instanceof Error ? error.message : "This confirmation link is invalid or has expired.");
      });
  }, []);

  return (
    <main className="flex min-h-[70vh] items-center justify-center px-5 py-12">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-slate-50 text-2xl">
          {status === "loading" ? "…" : status === "success" ? "✓" : "!"}
        </div>
        <h1 className="mt-5 text-2xl font-bold text-[#102A56]">
          {status === "success" ? "Email confirmed" : status === "error" ? "Confirmation unsuccessful" : "Confirming your email"}
        </h1>
        <p className="mt-3 text-sm leading-6 text-slate-600">{message}</p>
        {status === "error" && (
          <div className="mt-6 flex flex-col gap-3 text-left">
            <label htmlFor="confirmation-email" className="text-sm font-medium text-slate-700">Account email address</label>
            <Input
              id="confirmation-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
            />
            <Button onClick={resendConfirmation} disabled={resending || resent || !email.trim()}>
              {resending ? "Sending…" : resent ? "Request received" : "Resend confirmation email"}
            </Button>
            <p className="text-xs text-slate-500">For security, the same message appears whether or not the email address needs confirmation.</p>
          </div>
        )}
        {status !== "loading" && (
          <Link href="/login" className="mt-3 inline-block">
            <Button variant="outline">{status === "success" ? "Continue to sign in" : "Back to sign in"}</Button>
          </Link>
        )}
      </div>
    </main>
  );
}
