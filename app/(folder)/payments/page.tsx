"use client";

import { useEffect, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { api, money } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { ArrowUpRight, CreditCard, Loader2, ReceiptText, ShieldCheck, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";

type Payment = {
  id: string;
  booking_id: string | null;
  checkout_url: string | null;
  tutoring_request_id: string | null;
  tutor_profile_id: string;
  provider_reference: string;
  amount_minor: number;
  tutoring_amount_minor: number;
  learner_fee_minor: number;
  currency: string;
  status: string;
  created_at: string;
  paid_at: string | null;
  tutor_name?: string | null;
  tutor_profile_picture_url?: string | null;
};

function statusStyle(status: string) {
  switch (status.toUpperCase()) {
    case "PAID": return "border-emerald-200 bg-emerald-50 text-emerald-700";
    case "PENDING": return "border-amber-200 bg-amber-50 text-amber-700";
    case "FAILED": case "ABANDONED": return "border-red-200 bg-red-50 text-red-700";
    default: return "border-slate-200 bg-slate-50 text-slate-600";
  }
}

export default function PaymentsPage() {
  const [rows, setRows] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyPaymentId, setBusyPaymentId] = useState<string | null>(null);
  const [resumePaymentId, setResumePaymentId] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    try {
      const payments = await api<Payment[]>("/payments/mine");
      setRows(payments);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not load payments");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setResumePaymentId(params.get("resume"));
    void load();
  }, []);

  useEffect(() => {
    if (!loading && resumePaymentId) {
      document.getElementById(`payment-${resumePaymentId}`)?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }
  }, [loading, resumePaymentId, rows]);

  async function continuePayment(payment: Payment) {
    if (!payment.booking_id) {
      toast.error("This payment is not linked to a resumable booking. Please contact support.");
      return;
    }
    setBusyPaymentId(payment.id);
    try {
      // The backend reuses an existing PENDING attempt, or creates a fresh
      // attempt if the previous Paystack transaction was marked FAILED.
      const checkout = await api<{ checkout_url: string }>(
        `/payments/bookings/${encodeURIComponent(payment.booking_id)}/initialize`,
        { method: "POST", headers: { "Idempotency-Key": crypto.randomUUID() } },
      );
      if (!checkout.checkout_url) throw new Error("The payment provider did not return a checkout link.");
      window.location.assign(checkout.checkout_url);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not continue this payment");
      setBusyPaymentId(null);
      await load();
    }
  }

  return (
    <AppShell
      title="Payments"
      description="View your payment history and resume or retry any payment that has not been completed."
    >
      <div className="grid gap-4 sm:grid-cols-3">
        <Card><CardContent className="flex items-center gap-3 p-5"><div className="grid h-11 w-11 place-items-center rounded-xl bg-blue-50 text-[#1769D2]"><Wallet className="h-5 w-5" /></div><div><p className="text-xs font-medium text-slate-500">Payment records</p><p className="mt-1 text-2xl font-bold text-[#102A56]">{rows.length}</p></div></CardContent></Card>
        <Card><CardContent className="flex items-center gap-3 p-5"><div className="grid h-11 w-11 place-items-center rounded-xl bg-emerald-50 text-emerald-700"><ShieldCheck className="h-5 w-5" /></div><div><p className="text-xs font-medium text-slate-500">Successful payments</p><p className="mt-1 text-2xl font-bold text-[#102A56]">{rows.filter((row) => row.status === "PAID").length}</p></div></CardContent></Card>
        <Card><CardContent className="flex items-center gap-3 p-5"><div className="grid h-11 w-11 place-items-center rounded-xl bg-amber-50 text-amber-700"><CreditCard className="h-5 w-5" /></div><div><p className="text-xs font-medium text-slate-500">Awaiting confirmation</p><p className="mt-1 text-2xl font-bold text-[#102A56]">{rows.filter((row) => row.status === "PENDING").length}</p></div></CardContent></Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2"><ReceiptText className="h-5 w-5 text-[#1769D2]" /><CardTitle>Payment history</CardTitle></div>
          <p className="text-sm leading-6 text-slate-500">Each record shows the tutor, tutoring contract amount, learner platform charge and total. A booking is confirmed only after successful payment confirmation.</p>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-3">{[1,2,3].map((item) => <div key={item} className="h-24 animate-pulse rounded-xl bg-slate-100" />)}</div>
          ) : rows.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 px-5 py-12 text-center">
              <Wallet className="mx-auto h-8 w-8 text-slate-300" />
              <p className="mt-3 font-semibold text-slate-800">No payments yet</p>
              <p className="mt-1 text-sm text-slate-500">When you arrange a tutoring contract, your payment details will appear here.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {rows.map((payment) => {
                const name = payment.tutor_name || "Tutova tutor";
                const initials = name.split(" ").filter(Boolean).slice(0,2).map((part) => part[0]).join("").toUpperCase();
                return (
                  <article id={`payment-${payment.id}`} key={payment.id} className={`app-card-hover rounded-2xl border p-4 sm:p-5 ${resumePaymentId === payment.id ? "border-blue-400 bg-blue-50/30 ring-1 ring-blue-200" : "border-slate-100"}`}>
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        {payment.tutor_profile_picture_url ? (
                          <img
                            src={payment.tutor_profile_picture_url}
                            alt={name}
                            className="h-12 w-12 shrink-0 rounded-full object-cover"
                          />
                        ) : (
                          <div className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-blue-50 text-sm font-bold text-[#1769D2]">{initials || "T"}</div>
                        )}
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-[#102A56]">{name}</p>
                          <p className="mt-0.5 text-xs text-slate-500">{new Date(payment.created_at).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" })} · Ref {payment.provider_reference}</p>
                        </div>
                      </div>
                      <Badge className={`border ${statusStyle(payment.status)}`}>{payment.status.replaceAll("_", " ")}</Badge>
                    </div>
                    <div className="mt-4 grid gap-3 rounded-xl bg-slate-50 p-3 sm:grid-cols-3">
                      <div><p className="text-xs text-slate-500">Tutoring contract</p><p className="mt-1 font-semibold text-slate-800">{money(payment.tutoring_amount_minor, payment.currency)}</p></div>
                      <div><p className="text-xs text-slate-500">Tutova platform charge</p><p className="mt-1 font-semibold text-slate-800">{money(payment.learner_fee_minor, payment.currency)}</p></div>
                      <div><p className="text-xs text-slate-500">Total amount</p><p className="mt-1 text-lg font-bold text-[#102A56]">{money(payment.amount_minor, payment.currency)}</p></div>
                    </div>
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
                      <span>{payment.booking_id ? (payment.status === "PAID" ? "Booking confirmed" : "Booking awaiting successful payment") : payment.tutoring_request_id ? "Booking will be created after payment is confirmed" : "Payment record"}</span>
                      {payment.paid_at && <span>Paid {new Date(payment.paid_at).toLocaleString("en-NG")}</span>}
                    </div>
                    {payment.booking_id && ["PENDING", "FAILED"].includes(payment.status.toUpperCase()) && (
                      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-100 bg-amber-50/70 p-3">
                        <div>
                          <p className="text-sm font-semibold text-slate-800">{payment.status.toUpperCase() === "PENDING" ? "Payment not completed" : "Payment attempt unsuccessful"}</p>
                          <p className="mt-1 text-xs text-slate-600">{payment.status.toUpperCase() === "PENDING" ? "Continue to Paystack to resume this payment." : "Start another secure payment attempt. Your previous attempt remains in the payment history."}</p>
                        </div>
                        <Button size="sm" disabled={busyPaymentId === payment.id} onClick={() => void continuePayment(payment)}>
                          {busyPaymentId === payment.id ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Preparing…</> : payment.status.toUpperCase() === "PENDING" ? "Resume payment" : "Try payment again"}
                        </Button>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </AppShell>
  );
}
