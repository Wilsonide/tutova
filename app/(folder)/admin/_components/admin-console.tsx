"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import Link from "next/link";

import { AppShell } from "@/components/app-shell";

import { api, money } from "@/lib/api";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

import { Button } from "@/components/ui/button";

import { Badge } from "@/components/ui/badge";

import { Field } from "@/components/ui/field";

import { Textarea } from "@/components/ui/textarea";

import { useAuth } from "@/components/providers";

import { toast } from "sonner";

import { AlertTriangle, Mail, X } from "lucide-react";

type VerificationStatus =
  | "NOT_SUBMITTED"
  | "PENDING_REVIEW"
  | "CHANGES_REQUESTED"
  | "APPROVED"
  | "REJECTED";

type Verification = {
  [x: string]: any;

  id: string;

  tutor_user_id: string;

  status: VerificationStatus;

  identity_document_type: string | null;

  nda_version: string | null;

  nda_accepted_at: string | null;
  nda_content?: string | null;
  nda_accepted_ip?: string | null;
  nda_accepted_user_agent?: string | null;

  submitted_at: string | null;

  reviewed_at: string | null;

  review_notes: string | null;
};

type Referee = {
  id: string;

  full_name: string;

  email: string;

  job_title: string;

  relationship_to_tutor: string;

  status: "PENDING" | "CONSENTED" | "DECLINED" | "EXPIRED";

  invitation_sent_at: string | null;

  consented_at: string | null;

  responded_at: string | null;
  reference_submitted_at?: string | null;
  consented_name?: string | null;
  consent_statement?: string | null;
  reference_response?: Record<string, unknown> | null;
  reference_ip_address?: string | null;
  safeguarding_review_required?: boolean;
  safeguarding_review_reasons?: string[];
};

type BusinessPayoutConfig = {
  business_legal_name: string;
  payouts_enabled: boolean;
  can_enable: boolean;
  provider: string;
  provider_mode: string;
  ngn_balance_minor: number | null;
  checks: Record<string, boolean>;
  provider_error: string | null;
  message: string;
};
type PayoutStatus = "REQUESTED" | "PROCESSING" | "PAID" | "FAILED" | "REVERSED";

type Payout = {
  id: string;

  tutor_profile_id: string;

  payment_id: string;

  provider_reference: string | null;

  amount_minor: number;

  currency: string;

  status: PayoutStatus;

  failure_reason: string | null;

  paid_at: string | null;

  created_at: string;
};

type ReviewDecision = "APPROVED" | "REJECTED" | "CHANGES_REQUESTED";

type IdentityDocumentDownload = {
  download_url: string;

  expires_in_seconds: number;
};

type AdminTutorBackground = {
  education: Array<Record<string, any>>;
  certifications: Array<Record<string, any>>;
  work_history: Array<Record<string, any>>;
};

type UserStatus = "ACTIVE" | "INACTIVE" | "SUSPENDED" | "PENDING_VERIFICATION";

type AdminTutorProfile = {
  id: string;

  user_id: string;

  bio: string | null;

  monthly_fee: number | null;

  qualifications: string | null;

  years_of_experience: number;

  teaching_languages: string[];

  learner_age_groups: string[];

  tutoring_modes: string[];

  service_area: string | null;

  profile_picture_url: string | null;

  created_at: string;

  updated_at: string;
};

type AdminTutor = {
  user_id: string;

  first_name: string;

  last_name: string;

  email: string;

  phone_number: string | null;

  role: "TUTOR";

  account_type: "TUTOR";

  status: UserStatus;

  is_email_verified: boolean;

  is_phone_verified: boolean;

  must_change_password: boolean;

  created_at: string;

  verification_status: VerificationStatus | null;

  tutor_profile: AdminTutorProfile | null;

  // Backend-computed completion information

  profile_completed: boolean;

  missing_profile_fields: string[];

  verification_completed: boolean;

  missing_verification_fields: string[];

  ready_for_verification: boolean;
};

type TutorPane =
  | "all"
  | "verified"
  | "incomplete_profiles"
  | "incomplete_verification"
  | "pending_verification";

type AdminTutorList = {
  items: AdminTutor[];

  total: number;

  page: number;

  per_page: number;

  total_pages: number;
};

type RefundStatus = "PENDING" | "PROCESSING" | "PROCESSED" | "FAILED";

type Refund = {
  id: string;

  payment_id: string;

  provider_reference: string | null;

  amount_minor: number;

  tutor_share_minor: number;

  platform_share_minor: number;

  currency: string;

  status: RefundStatus;

  reason: string;

  failure_reason: string | null;

  processed_at: string | null;

  created_at: string;
};

type ActiveTutorContract = {
  contract_id: string;
  requester_user_id: string;
  requester_name: string;
  period_start: string;
  period_end: string;
};

type TutorStatusConfirmation = {
  tutor: AdminTutor;
  status: "SUSPENDED" | "INACTIVE";
  activeContracts: ActiveTutorContract[];
};

const PAGE_SIZE = 10;

function formatDate(value: string | null | undefined) {
  if (!value) return "Unavailable";

  const date = new Date(value);

  return Number.isNaN(date.getTime()) ? "Unavailable" : date.toLocaleString();
}

function formatMonthlyFee(value: number | null) {
  if (value === null || value === undefined) return "Not set";

  return `₦${Number(value).toLocaleString("en-NG", {
    minimumFractionDigits: 2,

    maximumFractionDigits: 2,
  })} / month`;
}

function formatList(values: string[] | null | undefined) {
  return values?.length ? values.join(", ") : "Not provided";
}

function statusClass(status: string) {
  switch (status) {
    case "ACTIVE":

    case "APPROVED":

    case "PAID":

    case "PROCESSED":
      return "border-green-200 bg-green-50 text-green-700";

    case "PENDING_REVIEW":

    case "PENDING":

    case "PROCESSING":

    case "REQUESTED":
      return "border-amber-200 bg-amber-50 text-amber-700";

    case "SUSPENDED":

    case "REJECTED":

    case "FAILED":

    case "REVERSED":
      return "border-red-200 bg-red-50 text-red-700";

    default:
      return "border-slate-200 bg-slate-50 text-slate-600";
  }
}

function formatRequirement(value: string) {
  const labels: Record<string, string> = {
    bio: "Biography",

    qualifications: "Qualifications",

    teaching_languages: "Teaching languages",

    learner_age_groups: "Learner age groups",

    tutoring_modes: "Tutoring modes",

    subjects: "Subjects",

    locations: "Teaching locations",

    profile_picture: "Profile picture",

    identity_document: "Identity document",

    identity_document_format: "Identity document format",

    identity_document_type: "Identity document type",

    introduction_video: "Introduction video",

    nda_version: "NDA version",

    nda_accepted_at: "NDA acceptance",

    submitted_at: "Verification submission",

    resubmit_verification: "Verification resubmission",
  };

  return (
    labels[value] ??
    value.replaceAll("_", " ").replace(/^./, (char) => char.toUpperCase())
  );
}

type AdminSection = "tutors" | "verification" | "payments";

export default function AdminConsole({ section }: { section: AdminSection }) {
  const { user } = useAuth();

  const [checks, setChecks] = useState<Verification[]>([]);

  const [refereesByVerification, setRefereesByVerification] = useState<
    Record<string, Referee[]>
  >({});

  const [loadingReferees, setLoadingReferees] = useState<string | null>(null);
  const [backgroundByVerification, setBackgroundByVerification] = useState<Record<string, AdminTutorBackground>>({});
  const [loadingBackground, setLoadingBackground] = useState<string | null>(null);
  const [openingBackgroundDocument, setOpeningBackgroundDocument] = useState<string | null>(null);

  const [payouts, setPayouts] = useState<Payout[]>([]);
  const [payoutsEnabled, setPayoutsEnabled] = useState(false);
  const [payoutReadinessMessage, setPayoutReadinessMessage] = useState(
    "Checking business payout configuration…",
  );

  const [payoutPeriodStart, setPayoutPeriodStart] = useState("");
  const [businessPayoutConfig, setBusinessPayoutConfig] = useState<BusinessPayoutConfig | null>(null);
  const [businessPayoutBusy, setBusinessPayoutBusy] = useState(false);
  const [businessLegalName, setBusinessLegalName] = useState("Tutova Learning Ltd");
  const [businessConfirmations, setBusinessConfirmations] = useState({
    registered_business_confirmed: false,
    transfers_enabled_confirmed: false,
    settlement_account_confirmed: false,
    webhook_configured_confirmed: false,
  });

  const [preparingMonthlyPayouts, setPreparingMonthlyPayouts] = useState(false);

  const [allTutors, setAllTutors] = useState<AdminTutor[]>([]);

  const [refunds, setRefunds] = useState<Refund[]>([]);

  const [tutorSearch, setTutorSearch] = useState("");

  const [tutorStatusFilter, setTutorStatusFilter] = useState("");

  const [tutorPage, setTutorPage] = useState(1);

  const [tutorPane, setTutorPane] = useState<TutorPane>("all");

  const filteredTutors = useMemo(() => {
    const query = tutorSearch.trim().toLowerCase();

    return allTutors.filter((tutor) => {
      const matchesSearch =
        !query ||
        `${tutor.first_name} ${tutor.last_name}`
          .toLowerCase()
          .includes(query) ||
        tutor.email.toLowerCase().includes(query) ||
        (tutor.phone_number || "").toLowerCase().includes(query);

      const matchesStatus =
        !tutorStatusFilter || tutor.status === tutorStatusFilter;
      const matchesPane =
        tutorPane === "all"
          ? true
          : tutorPane === "verified"
            ? tutor.verification_status === "APPROVED"
            : tutorPane === "incomplete_profiles"
              ? !tutor.profile_completed
              : tutorPane === "incomplete_verification"
                ? tutor.profile_completed && !tutor.verification_completed
                : tutor.profile_completed &&
                  tutor.verification_completed &&
                  tutor.ready_for_verification;

      return matchesSearch && matchesStatus && matchesPane;
    });
  }, [allTutors, tutorPane, tutorSearch, tutorStatusFilter]);

  const tutorTotal = filteredTutors.length;
  const tutorTotalPages = Math.max(1, Math.ceil(tutorTotal / PAGE_SIZE));
  const tutors = useMemo(
    () =>
      filteredTutors.slice((tutorPage - 1) * PAGE_SIZE, tutorPage * PAGE_SIZE),
    [filteredTutors, tutorPage],
  );

  const [statusConfirmation, setStatusConfirmation] =
    useState<TutorStatusConfirmation | null>(null);
  const [statusReason, setStatusReason] = useState("");

  const [refundPaymentId, setRefundPaymentId] = useState("");

  const [refundAmount, setRefundAmount] = useState("");

  const [refundReason, setRefundReason] = useState("");

  const [notes, setNotes] = useState<Record<string, string>>({});

  const [otpValues, setOtpValues] = useState<Record<string, string>>({});

  const [loading, setLoading] = useState(true);

  const [refreshing, setRefreshing] = useState(false);

  const [busyVerification, setBusyVerification] = useState<string | null>(null);

  const [busyPayout, setBusyPayout] = useState<string | null>(null);

  const [busyTutor, setBusyTutor] = useState<string | null>(null);
  const [remindingTutor, setRemindingTutor] = useState<string | null>(null);
  const [bulkReminderType, setBulkReminderType] = useState<
    "incomplete_profiles" | "incomplete_verification" | null
  >(null);

  const [busyRefund, setBusyRefund] = useState<string | null>(null);

  const [creatingRefund, setCreatingRefund] = useState(false);

  const [openingDocument, setOpeningDocument] = useState<string | null>(null);

  const isAdmin = user?.role === "ADMIN" || user?.role === "SUPER_ADMIN";

  const load = useCallback(
    async (showRefreshState = false) => {
      if (showRefreshState) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      try {
        const [
          verificationResult,
          payoutResult,
          refundResult,
          tutorDirectoryResult,
          payoutReadinessResult,
        ] = await Promise.allSettled([
          section === "verification"
            ? api<Verification[]>("/verification/admin/pending?limit=100")
            : Promise.resolve([] as Verification[]),
          section === "payments"
            ? api<Payout[]>("/payments/admin/payouts")
            : Promise.resolve([] as Payout[]),
          section === "payments"
            ? api<Refund[]>("/payments/admin/refunds")
            : Promise.resolve([] as Refund[]),
          section === "tutors"
            ? api<AdminTutorList>(`/admin/tutors?page=1&per_page=100`)
            : Promise.resolve({ items: [], total: 0, page: 1, per_page: 100, total_pages: 0 } as AdminTutorList),
          section === "payments"
            ? api<{ payouts_enabled: boolean; message: string }>("/payments/payout-readiness")
            : Promise.resolve({ payouts_enabled: false, message: "" }),
        ]);

        const errors: string[] = [];

        if (verificationResult.status === "fulfilled") {
          setChecks(verificationResult.value);
        } else {
          errors.push("verification queue");
        }

        if (payoutResult.status === "fulfilled") {
          setPayouts(payoutResult.value);
        } else {
          errors.push("payout records");
        }

        if (refundResult.status === "fulfilled") {
          setRefunds(refundResult.value);
        } else {
          errors.push("refund records");
        }

        if (payoutReadinessResult.status === "fulfilled") {
          setPayoutsEnabled(payoutReadinessResult.value.payouts_enabled);
          setPayoutReadinessMessage(payoutReadinessResult.value.message);
        } else {
          setPayoutsEnabled(false);
          setPayoutReadinessMessage("Payout configuration could not be verified. Transfers remain disabled.");
          errors.push("payout readiness");
        }

        if (tutorDirectoryResult.status === "fulfilled") {
          try {
            const firstPage = tutorDirectoryResult.value;
            const directory = [...firstPage.items];
            const totalPages = Math.max(1, firstPage.total_pages || 1);

            if (totalPages > 1) {
              const remainingPages = await Promise.all(
                Array.from({ length: totalPages - 1 }, (_, index) =>
                  api<AdminTutorList>(
                    `/admin/tutors?page=${index + 2}&per_page=100`,
                  ),
                ),
              );
              for (const page of remainingPages) directory.push(...page.items);
            }

            setAllTutors(directory);
          } catch {
            errors.push("complete tutor directory");
          }
        } else {
          errors.push("tutor directory");
        }

        if (errors.length) {
          toast.error(`Could not load: ${errors.join(", ")}.`);
        }
      } finally {
        setLoading(false);

        setRefreshing(false);
      }
    },

    [section],
  );

  useEffect(() => {
    if (isAdmin) {
      void load();
    } else {
      setLoading(false);
    }
  }, [isAdmin, load]);

  const loadBusinessPayoutConfig = useCallback(async () => {
    if (!isAdmin || section !== "payments") return;
    try {
      const result = await api<BusinessPayoutConfig>("/payments/admin/payout-configuration");
      setBusinessPayoutConfig(result);
      setBusinessLegalName(result.business_legal_name);
      setBusinessConfirmations({
        registered_business_confirmed: result.checks.registered_business_confirmed,
        transfers_enabled_confirmed: result.checks.transfers_enabled_confirmed,
        settlement_account_confirmed: result.checks.settlement_account_confirmed,
        webhook_configured_confirmed: result.checks.webhook_configured_confirmed,
      });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not load business payout setup");
    }
  }, [isAdmin, section]);

  useEffect(() => {
    void loadBusinessPayoutConfig();
  }, [loadBusinessPayoutConfig]);

  async function saveBusinessPayoutConfig(enable: boolean) {
    setBusinessPayoutBusy(true);
    try {
      await api("/payments/admin/payout-configuration", {
        method: "PUT",
        body: JSON.stringify({
          business_legal_name: businessLegalName,
          ...businessConfirmations,
          payouts_enabled: enable,
        }),
      });
      toast.success(enable ? "Business tutor payouts enabled" : "Business tutor payouts disabled");
      await loadBusinessPayoutConfig();
      await load(true);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update payout configuration");
    } finally {
      setBusinessPayoutBusy(false);
    }
  }

  async function review(id: string, decision: ReviewDecision) {
    const reviewNotes = (notes[id] || "").trim();

    if (
      (decision === "REJECTED" || decision === "CHANGES_REQUESTED") &&
      !reviewNotes
    ) {
      toast.error("Review notes are required for this decision.");

      return;
    }

    setBusyVerification(id);

    try {
      await api(`/verification/admin/${id}/review`, {
        method: "POST",

        body: JSON.stringify({
          decision,

          review_notes: reviewNotes || null,
        }),
      });

      toast.success(
        decision === "APPROVED"
          ? "Tutor verification approved"
          : decision === "REJECTED"
            ? "Tutor verification rejected"
            : "Changes requested successfully",
      );

      setNotes((current) => {
        const updated = { ...current };

        delete updated[id];

        return updated;
      });

      await load(true);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Review failed");
    } finally {
      setBusyVerification(null);
    }
  }

  async function loadReferees(verificationId: string) {
    setLoadingReferees(verificationId);

    try {
      const result = await api<Referee[]>(
        `/verification/admin/${verificationId}/referees`,
      );

      setRefereesByVerification((current) => ({
        ...current,
        [verificationId]: result,
      }));
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Could not load referee records",
      );
    } finally {
      setLoadingReferees(null);
    }
  }

  async function loadTutorBackground(verificationId: string) {
    setLoadingBackground(verificationId);
    try {
      const result = await api<AdminTutorBackground>(
        `/tutors/profile/admin/verification/${verificationId}/background`,
      );
      setBackgroundByVerification((current) => ({ ...current, [verificationId]: result }));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not load tutor background documents.");
    } finally {
      setLoadingBackground(null);
    }
  }

  async function openBackgroundDocument(recordType: "education" | "certification", recordId: string) {
    const key = `${recordType}:${recordId}`;
    setOpeningBackgroundDocument(key);
    try {
      const result = await api<IdentityDocumentDownload>(
        `/tutors/profile/admin/background-documents/${recordType}/${recordId}`,
      );
      if (!result.download_url) throw new Error("The secure document link was not returned.");
      window.open(result.download_url, "_blank", "noopener,noreferrer");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not open background document.");
    } finally {
      setOpeningBackgroundDocument(null);
    }
  }

  async function openIdentityDocument(verificationId: string) {
    setOpeningDocument(verificationId);

    try {
      const result = await api<IdentityDocumentDownload>(
        `/verification/admin/${verificationId}/identity-document`,
      );

      if (!result.download_url) {
        throw new Error("The document download link was not returned.");
      }

      window.open(result.download_url, "_blank", "noopener,noreferrer");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Could not open identity document",
      );
    } finally {
      setOpeningDocument(null);
    }
  }

  async function sendOnboardingReminder(tutor: AdminTutor) {
    setRemindingTutor(tutor.user_id);
    try {
      const result = await api<{ message?: string }>(
        `/admin/tutors/${encodeURIComponent(tutor.user_id)}/send-onboarding-reminder`,
        { method: "POST" },
      );
      toast.success(result.message || "Onboarding reminder queued for delivery.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not send onboarding reminder.");
    } finally {
      setRemindingTutor(null);
    }
  }

  async function sendAllTutorReminders(
    reminderType: "incomplete_profiles" | "incomplete_verification",
  ) {
    if (bulkReminderType) return;

    const confirmationMessage =
      reminderType === "incomplete_profiles"
        ? "Send an onboarding reminder email to every tutor with an incomplete profile?"
        : "Send a verification reminder email to every tutor with incomplete verification?";

    if (!window.confirm(confirmationMessage)) return;

    setBulkReminderType(reminderType);
    try {
      const result = await api<{ queued: number; message: string }>(
        "/admin/tutors/send-bulk-reminders",
        {
          method: "POST",
          body: JSON.stringify({ reminder_type: reminderType }),
        },
      );

      if (result.queued > 0) {
        toast.success(result.message || `Reminder emails queued for ${result.queued} tutor(s).`);
      } else {
        toast.info(result.message || "There are no eligible tutors to remind.");
      }
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Could not queue the bulk reminder emails.",
      );
    } finally {
      setBulkReminderType(null);
    }
  }

  async function updateTutorStatus(
    tutor: AdminTutor,
    status: UserStatus,
    reason?: string,
    confirmActiveContracts = false,
  ) {
    if (tutor.status === status) return;

    setBusyTutor(tutor.user_id);

    try {
      await api(`/admin/tutors/${tutor.user_id}/status`, {
        method: "PATCH",

        body: JSON.stringify({
          status,
          ...(status === "SUSPENDED" || status === "INACTIVE"
            ? {
                reason: reason?.trim(),
                confirm_active_contracts: confirmActiveContracts,
              }
            : {}),
        }),
      });

      toast.success(
        status === "ACTIVE"
          ? "Tutor account activated."
          : status === "SUSPENDED"
            ? "Tutor account suspended."
            : "Tutor account deactivated.",
      );

      setStatusConfirmation(null);

      await load(true);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Could not update tutor status",
      );
    } finally {
      setBusyTutor(null);
    }
  }

  async function requestTutorStatusChange(
    tutor: AdminTutor,
    status: "SUSPENDED" | "INACTIVE",
  ) {
    if (tutor.status === status) return;

    setStatusReason("");
    try {
      const result = await api<{ contracts: ActiveTutorContract[] }>(
        `/admin/tutors/${encodeURIComponent(tutor.user_id)}/active-contracts`,
      );
      setStatusConfirmation({
        tutor,
        status,
        activeContracts: result.contracts || [],
      });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not check the tutor's active contracts.");
    }
  }

  async function confirmTutorStatusChange() {
    if (!statusConfirmation) return;

    if (!statusReason.trim()) {
      toast.error("Provide a clear reason for this account action.");
      return;
    }

    await updateTutorStatus(
      statusConfirmation.tutor,
      statusConfirmation.status,
      statusReason,
      statusConfirmation.activeContracts.length > 0,
    );
  }

  async function prepareMonthlyPayouts() {
    if (!payoutPeriodStart) {
      toast.error("Select the start date of the earning month.");
      return;
    }
    setPreparingMonthlyPayouts(true);
    try {
      const result = await api<{ created_count: number; skipped_count: number }>(
        `/payments/admin/payouts/prepare-month?period_start=${encodeURIComponent(payoutPeriodStart)}`,
        { method: "POST" },
      );
      toast.success(`${result.created_count} monthly payout(s) prepared; ${result.skipped_count} skipped for review.`);
      await load(true);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not prepare monthly payouts");
    } finally {
      setPreparingMonthlyPayouts(false);
    }
  }

  async function processPayout(payout: Payout) {
    if (payout.status !== "REQUESTED") return;

    setBusyPayout(payout.id);

    try {
      await api(`/payments/admin/payouts/${payout.id}/process`, {
        method: "POST",
      });

      toast.success("Payout processing request submitted.");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not process payout",
      );
    } finally {
      await load(true);

      setBusyPayout(null);
    }
  }

  async function retryPayout(payout: Payout) {
    if (payout.status !== "FAILED" && payout.status !== "REVERSED") {
      return;
    }

    setBusyPayout(payout.id);

    try {
      await api(`/payments/admin/payouts/${payout.id}/retry`, {
        method: "POST",
      });

      toast.success("Payout retry submitted.");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Payout retry failed",
      );
    } finally {
      await load(true);

      setBusyPayout(null);
    }
  }

  async function verifyPayout(payout: Payout) {
    if (payout.status !== "PROCESSING") return;

    setBusyPayout(payout.id);

    try {
      await api(`/payments/admin/payouts/${payout.id}/verify`, {
        method: "POST",
      });

      toast.success("Payout status verified.");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not verify payout",
      );
    } finally {
      await load(true);

      setBusyPayout(null);
    }
  }

  async function finalizePayout(payout: Payout) {
    const otp = (otpValues[payout.id] || "").trim();

    if (!otp) {
      toast.error("Enter the OTP to finalize this payout.");

      return;
    }

    if (otp.length < 4 || otp.length > 12) {
      toast.error("The OTP must contain between 4 and 12 characters.");

      return;
    }

    if (payout.status !== "PROCESSING") return;

    setBusyPayout(payout.id);

    try {
      await api(`/payments/admin/payouts/${payout.id}/finalize`, {
        method: "POST",

        body: JSON.stringify({ otp }),
      });

      toast.success("Payout finalization submitted.");

      setOtpValues((current) => {
        const updated = { ...current };

        delete updated[payout.id];

        return updated;
      });
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not finalize payout",
      );
    } finally {
      await load(true);

      setBusyPayout(null);
    }
  }

  async function createRefund(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const paymentId = refundPaymentId.trim();

    const amount = Number(refundAmount);

    const reason = refundReason.trim();

    if (!paymentId) {
      toast.error("Enter the payment ID.");

      return;
    }

    if (!Number.isSafeInteger(amount) || amount <= 0) {
      toast.error("Enter a valid refund amount in kobo.");

      return;
    }

    if (reason.length < 3 || reason.length > 500) {
      toast.error("The reason must contain between 3 and 500 characters.");

      return;
    }

    setCreatingRefund(true);

    try {
      await api(`/payments/admin/${paymentId}/refund`, {
        method: "POST",

        body: JSON.stringify({
          amount_minor: amount,

          reason,
        }),
      });

      toast.success("Refund request submitted.");

      setRefundPaymentId("");

      setRefundAmount("");

      setRefundReason("");

      await load(true);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not initiate refund",
      );

      await load(true);
    } finally {
      setCreatingRefund(false);
    }
  }

  async function verifyRefund(refund: Refund) {
    if (refund.status !== "PENDING" && refund.status !== "PROCESSING") {
      return;
    }

    setBusyRefund(refund.id);

    try {
      await api(`/payments/admin/refunds/${refund.id}/verify`, {
        method: "POST",
      });

      toast.success("Refund status verification submitted.");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not verify refund",
      );
    } finally {
      await load(true);

      setBusyRefund(null);
    }
  }

  if (!isAdmin) {
    return (
      <AppShell title="Admin" description="Restricted area">
        <p className="text-sm text-slate-500">
          Your account does not have the administrator role.
        </p>
      </AppShell>
    );
  }

  const confirmationTutor = statusConfirmation?.tutor;

  const confirmationStatus = statusConfirmation?.status;

  const confirmationBusy = confirmationTutor
    ? busyTutor === confirmationTutor.user_id
    : false;

  return (
    <AppShell
      title={section === "payments" ? "Payments & payouts" : section === "verification" ? "Tutor verification" : "Tutor management"}
      description={section === "payments"
        ? "Monitor tutor payouts, transfer readiness and payment refunds."
        : section === "verification"
          ? "Review tutor identity, qualifications and safeguarding requirements."
          : "Manage tutor accounts, profile completion and account status."}
    >
      {/* Tutor status confirmation modal */}

      {statusConfirmation && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !confirmationBusy) {
              setStatusConfirmation(null);
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="tutor-status-dialog-title"
            aria-describedby="tutor-status-dialog-description"
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-amber-50 text-amber-600">
                <AlertTriangle size={22} />
              </div>

              <button
                type="button"
                aria-label="Close confirmation"
                disabled={confirmationBusy}
                onClick={() => setStatusConfirmation(null)}
                className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
              >
                <X size={19} />
              </button>
            </div>

            <h2
              id="tutor-status-dialog-title"
              className="mt-4 text-lg font-bold text-[#102A56]"
            >
              {confirmationStatus === "SUSPENDED"
                ? "Suspend this tutor?"
                : "Deactivate this tutor?"}
            </h2>

            <p
              id="tutor-status-dialog-description"
              className="mt-2 text-sm leading-6 text-slate-600"
            >
              You are about to{" "}
              {confirmationStatus === "SUSPENDED" ? "suspend" : "deactivate"}{" "}
              <strong className="text-slate-800">
                {confirmationTutor?.first_name} {confirmationTutor?.last_name}
              </strong>
              's account.
              {confirmationStatus === "SUSPENDED"
                ? " The account will be marked as suspended."
                : " The account will be marked as inactive."}{" "}
              You can reactivate the account later from tutor management.
            </p>

            {statusConfirmation.activeContracts.length > 0 && (
              <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3">
                <p className="text-sm font-bold text-amber-900">
                  This tutor has {statusConfirmation.activeContracts.length} active contract{statusConfirmation.activeContracts.length === 1 ? "" : "s"}
                </p>
                <p className="mt-1 text-xs leading-5 text-amber-800">
                  The following parent(s) or learner(s) will be notified by email if you continue:
                </p>
                <ul className="mt-2 space-y-2">
                  {statusConfirmation.activeContracts.map((contract) => (
                    <li key={contract.contract_id} className="rounded-lg bg-white/80 px-3 py-2 text-xs text-amber-950">
                      <span className="font-semibold">{contract.requester_name}</span>
                      <span className="block text-amber-800">
                        Contract: {new Date(contract.period_start).toLocaleDateString()} – {new Date(contract.period_end).toLocaleDateString()}
                      </span>
                    </li>
                  ))}
                </ul>
                <p className="mt-2 text-xs font-semibold text-amber-900">
                  Confirm below to proceed with {statusConfirmation.status === "SUSPENDED" ? "suspension" : "deactivation"}.
                </p>
              </div>
            )}

            <div className="mt-5">
              <label
                htmlFor="tutor-status-reason"
                className="mb-2 block text-sm font-semibold text-slate-800"
              >
                Reason for this action
              </label>
              <textarea
                id="tutor-status-reason"
                value={statusReason}
                onChange={(event) => setStatusReason(event.target.value)}
                rows={4}
                maxLength={1000}
                placeholder="Explain why this tutor account is being suspended or deactivated. This explanation will be included in the tutor's email."
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
              />
              <p className="mt-1 text-xs text-slate-500">
                This reason is saved with the account status and sent to the tutor by email.
              </p>
            </div>

            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="outline"
                disabled={confirmationBusy}
                onClick={() => setStatusConfirmation(null)}
              >
                Cancel
              </Button>

              <Button
                type="button"
                disabled={confirmationBusy || statusReason.trim().length < 5}
                onClick={() => void confirmTutorStatusChange()}
                className={
                  confirmationStatus === "SUSPENDED"
                    ? "bg-amber-600 text-white hover:bg-amber-700"
                    : "bg-red-600 text-white hover:bg-red-700"
                }
              >
                {confirmationBusy
                  ? "Updating..."
                  : confirmationStatus === "SUSPENDED"
                    ? "Yes, suspend tutor"
                    : "Yes, deactivate tutor"}
              </Button>
            </div>
          </div>
        </div>
      )}

      <div className="mb-5 flex items-center justify-between gap-3">
        <p className="text-xs font-medium text-slate-500">{section === "verification" ? "Verification review queue" : section === "tutors" ? "Tutor directory" : "Financial operations"}</p>
        <Button
          variant="outline"
          size="sm"
          disabled={loading || refreshing}
          onClick={() => void load(true)}
        >
          {refreshing ? "Refreshing..." : "Refresh data"}
        </Button>
      </div>

      {/* Tutor management */}

      {/* Tutor management */}

      {section === "tutors" && (
        <section id="tutors" className="scroll-mt-24">
          <Card className="overflow-hidden rounded-2xl border-[#E4EAF2] shadow-[0_8px_30px_rgba(16,42,86,0.045)]">
            <CardHeader className="border-b border-slate-100 bg-[#FBFCFE] px-5 py-5 sm:px-7">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <CardTitle className="text-[17px]">Tutor directory</CardTitle>
                  <p className="mt-1 text-sm text-slate-500">Find tutor accounts, monitor onboarding and manage account access.</p>
                </div>

                <Badge>{tutorTotal} tutors</Badge>
              </div>
            </CardHeader>

            <CardContent className="px-5 py-5 sm:px-7 sm:py-6">
              {/* Tutor completion panes */}

              <div className="mb-5 grid gap-2 sm:grid-cols-2 xl:grid-cols-5">
                <button
                  type="button"
                  onClick={() => { setTutorPage(1); setTutorPane("all"); }}
                  className={`rounded-xl border p-3 text-left transition-colors ${
                    tutorPane === "all" ? "border-[#1769D2] bg-[#EDF4FF]" : "border-slate-200 bg-white hover:bg-slate-50"
                  }`}
                >
                  <p className="text-sm font-semibold text-[#102A56]">All tutors</p>
                  <p className="mt-1 text-xs text-slate-500">Every tutor account, regardless of verification status</p>
                </button>

                <button
                  type="button"
                  onClick={() => { setTutorPage(1); setTutorPane("verified"); }}
                  className={`rounded-xl border p-3 text-left transition-colors ${
                    tutorPane === "verified" ? "border-[#1769D2] bg-[#EDF4FF]" : "border-slate-200 bg-white hover:bg-slate-50"
                  }`}
                >
                  <p className="text-sm font-semibold text-[#102A56]">Verified tutors</p>
                  <p className="mt-1 text-xs text-slate-500">Approved tutors you can manage at any time</p>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setTutorPage(1);

                    setTutorPane("incomplete_profiles");
                  }}
                  className={`rounded-xl border p-3 text-left transition-colors ${
                    tutorPane === "incomplete_profiles"
                      ? "border-[#1769D2] bg-[#EDF4FF]"
                      : "border-slate-200 bg-white hover:bg-slate-50"
                  }`}
                >
                  <p className="text-sm font-semibold text-[#102A56]">
                    Incomplete profiles
                  </p>

                  <p className="mt-1 text-xs text-slate-500">
                    Step 1 profile details are missing
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setTutorPage(1);

                    setTutorPane("incomplete_verification");
                  }}
                  className={`rounded-xl border p-3 text-left transition-colors ${
                    tutorPane === "incomplete_verification"
                      ? "border-[#1769D2] bg-[#EDF4FF]"
                      : "border-slate-200 bg-white hover:bg-slate-50"
                  }`}
                >
                  <p className="text-sm font-semibold text-[#102A56]">
                    Incomplete verification
                  </p>

                  <p className="mt-1 text-xs text-slate-500">
                    Profile complete, verification outstanding
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setTutorPage(1);

                    setTutorPane("pending_verification");
                  }}
                  className={`rounded-xl border p-3 text-left transition-colors ${
                    tutorPane === "pending_verification"
                      ? "border-[#1769D2] bg-[#EDF4FF]"
                      : "border-slate-200 bg-white hover:bg-slate-50"
                  }`}
                >
                  <p className="text-sm font-semibold text-[#102A56]">
                    Ready for verification
                  </p>

                  <p className="mt-1 text-xs text-slate-500">
                    Complete submissions awaiting review
                  </p>
                </button>
              </div>

              {/* Search and account filters */}

              <div className="mb-5 grid gap-3 md:grid-cols-[1fr_220px_auto]">
                <Field label="Search tutors">
                  <input
                    value={tutorSearch}
                    onChange={(event) => {
                      setTutorSearch(event.target.value);

                      setTutorPage(1);
                    }}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        void load(true);
                      }
                    }}
                    placeholder="Name, email or phone number"
                    className="h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm outline-none focus:border-[#1769D2] focus:ring-2 focus:ring-[#1769D2]/10"
                  />
                </Field>

                <Field label="Account status">
                  <select
                    value={tutorStatusFilter}
                    onChange={(event) => {
                      setTutorStatusFilter(event.target.value);

                      setTutorPage(1);
                    }}
                    className="h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm outline-none focus:border-[#1769D2]"
                  >
                    <option value="">All statuses</option>

                    <option value="ACTIVE">Active</option>

                    <option value="INACTIVE">Inactive</option>

                    <option value="SUSPENDED">Suspended</option>

                    <option value="PENDING_VERIFICATION">
                      Pending verification
                    </option>
                  </select>
                </Field>

                <div className="flex items-end">
                  <Button
                    variant="outline"
                    disabled={loading || refreshing}
                    onClick={() => void load(true)}
                  >
                    Search
                  </Button>
                </div>
              </div>

              {/* Current pane description */}

              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-[#102A56]">
                    {tutorPane === "all"
                      ? "All tutor accounts"
                      : tutorPane === "verified"
                        ? "Verified tutors"
                        : tutorPane === "incomplete_profiles"
                          ? "Profiles requiring completion"
                          : tutorPane === "incomplete_verification"
                            ? "Verification requirements outstanding"
                            : "Tutors ready for administrator review"}
                  </p>

                  <p className="mt-1 text-xs text-slate-500">
                    {tutorTotal} matching tutor{tutorTotal === 1 ? "" : "s"}
                  </p>
                </div>

                {tutorPane === "incomplete_profiles" && (
                  <Button
                    size="sm"
                    disabled={loading || refreshing || bulkReminderType !== null}
                    onClick={() => void sendAllTutorReminders("incomplete_profiles")}
                  >
                    <Mail className="mr-2 h-4 w-4" />
                    {bulkReminderType === "incomplete_profiles"
                      ? "Queuing reminders..."
                      : "Send All Reminder Emails"}
                  </Button>
                )}

                {tutorPane === "incomplete_verification" && (
                  <Button
                    size="sm"
                    disabled={loading || refreshing || bulkReminderType !== null}
                    onClick={() => void sendAllTutorReminders("incomplete_verification")}
                  >
                    <Mail className="mr-2 h-4 w-4" />
                    {bulkReminderType === "incomplete_verification"
                      ? "Queuing reminders..."
                      : "Send All Reminder Emails"}
                  </Button>
                )}

                {tutorPane === "pending_verification" && (
                  <Button asChild size="sm" variant="outline">
                    <Link href="/admin/verification">
                      Open verification queue
                    </Link>
                  </Button>
                )}
              </div>

              {loading ? (
                <p className="py-5 text-sm text-slate-500">Loading tutors...</p>
              ) : tutors.length ? (
                <div className="space-y-4">
                  {tutors.map((tutor) => {
                    const busy = busyTutor === tutor.user_id;

                    const profile = tutor.tutor_profile;

                    return (
                      <div
                        key={tutor.user_id}
                        className="rounded-xl border border-slate-200 p-4"
                      >
                        {/* Tutor identity */}

                        <div className="flex flex-wrap items-start justify-between gap-4">
                          <div className="flex min-w-0 items-start gap-3">
                            {profile?.profile_picture_url ? (
                              <img
                                src={profile.profile_picture_url}
                                alt={`${tutor.first_name} ${tutor.last_name}`}
                                className="h-14 w-14 shrink-0 rounded-xl object-cover"
                              />
                            ) : (
                              <div className="grid h-14 w-14 shrink-0 place-items-center rounded-xl bg-[#EDF4FF] text-lg font-bold text-[#1769D2]">
                                {tutor.first_name.charAt(0)}

                                {tutor.last_name.charAt(0)}
                              </div>
                            )}

                            <div className="min-w-0">
                              <p className="font-semibold text-[#102A56]">
                                {tutor.first_name} {tutor.last_name}
                              </p>

                              <p className="mt-1 break-all text-sm text-slate-500">
                                {tutor.email}
                              </p>

                              <p className="mt-1 text-xs text-slate-500">
                                {tutor.phone_number || "No phone number"}
                              </p>

                              <p className="mt-1 text-xs text-slate-400">
                                Joined {formatDate(tutor.created_at)}
                              </p>
                            </div>
                          </div>

                          <div className="flex flex-wrap gap-2">
                            <Badge className={statusClass(tutor.status)}>
                              {tutor.status.replaceAll("_", " ")}
                            </Badge>

                            <Badge
                              className={statusClass(
                                tutor.verification_status || "NOT_SUBMITTED",
                              )}
                            >
                              {(
                                tutor.verification_status || "NOT SUBMITTED"
                              ).replaceAll("_", " ")}
                            </Badge>
                          </div>
                        </div>

                        {/* Profile information */}

                        <div className="mt-4 grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
                          <div>
                            <p className="text-xs text-slate-400">
                              Monthly tutoring fee
                            </p>

                            <p className="mt-1 font-medium text-slate-700">
                              {formatMonthlyFee(profile?.monthly_fee ?? null)}
                            </p>
                          </div>

                          <div>
                            <p className="text-xs text-slate-400">Experience</p>

                            <p className="mt-1 font-medium text-slate-700">
                              {profile
                                ? `${profile.years_of_experience} years`
                                : "Profile not created"}
                            </p>
                          </div>

                          <div>
                            <p className="text-xs text-slate-400">
                              Teaching modes
                            </p>

                            <p className="mt-1 font-medium text-slate-700">
                              {formatList(profile?.tutoring_modes)}
                            </p>
                          </div>

                          <div>
                            <p className="text-xs text-slate-400">
                              Teaching languages
                            </p>

                            <p className="mt-1 font-medium text-slate-700">
                              {formatList(profile?.teaching_languages)}
                            </p>
                          </div>

                          <div>
                            <p className="text-xs text-slate-400">
                              Learner age groups
                            </p>

                            <p className="mt-1 font-medium text-slate-700">
                              {formatList(profile?.learner_age_groups)}
                            </p>
                          </div>

                          <div>
                            <p className="text-xs text-slate-400">
                              Qualifications
                            </p>

                            <p className="mt-1 line-clamp-2 font-medium text-slate-700">
                              {profile?.qualifications || "Not provided"}
                            </p>
                          </div>
                        </div>

                        {/* Profile completion */}

                        {tutor.missing_profile_fields.length > 0 ? (
                          <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <p className="text-sm font-semibold text-amber-800">
                                Profile incomplete
                              </p>

                              <Badge className="border-amber-200 bg-white text-amber-700">
                                {tutor.missing_profile_fields.length}{" "}
                                outstanding
                              </Badge>
                            </div>

                            <ul className="mt-2 list-inside list-disc space-y-1 text-sm text-amber-800">
                              {tutor.missing_profile_fields.map((field) => (
                                <li key={field}>{formatRequirement(field)}</li>
                              ))}
                            </ul>
                          </div>
                        ) : (
                          <div className="mt-4 rounded-lg border border-green-200 bg-green-50 p-3">
                            <p className="text-sm font-semibold text-green-800">
                              Profile requirements complete
                            </p>
                          </div>
                        )}

                        {/* Verification completion */}

                        {tutor.profile_completed &&
                          tutor.missing_verification_fields.length > 0 && (
                            <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-3">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <p className="text-sm font-semibold text-slate-700">
                                  Verification requirements outstanding
                                </p>

                                <Badge className="border-slate-200 bg-white text-slate-600">
                                  {tutor.missing_verification_fields.length}{" "}
                                  outstanding
                                </Badge>
                              </div>

                              <ul className="mt-2 list-inside list-disc space-y-1 text-sm text-slate-600">
                                {tutor.missing_verification_fields.map(
                                  (field) => (
                                    <li key={field}>
                                      {formatRequirement(field)}
                                    </li>
                                  ),
                                )}
                              </ul>
                            </div>
                          )}

                        {tutor.ready_for_verification && (
                          <div className="mt-3 rounded-lg border border-green-200 bg-green-50 p-3">
                            <p className="text-sm font-semibold text-green-800">
                              Ready for administrator review
                            </p>

                            <p className="mt-1 text-xs text-green-700">
                              The tutor has completed the profile and
                              verification submission requirements.
                            </p>
                          </div>
                        )}

                        {/* Existing tutor actions */}

                        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
                          {!tutor.profile_completed && (
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={remindingTutor === tutor.user_id}
                              onClick={() => void sendOnboardingReminder(tutor)}
                            >
                              <Mail className="mr-2 h-4 w-4" />
                              {remindingTutor === tutor.user_id ? "Sending..." : "Send completion reminder"}
                            </Button>
                          )}
                          {tutor.status !== "ACTIVE" && (
                            <Button
                              size="sm"
                              disabled={busy}
                              onClick={() =>
                                void updateTutorStatus(tutor, "ACTIVE")
                              }
                            >
                              {busy ? "Updating..." : "Activate"}
                            </Button>
                          )}

                          {tutor.status === "ACTIVE" && (
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={busy}
                              onClick={() =>
                                requestTutorStatusChange(tutor, "SUSPENDED")
                              }
                            >
                              Suspend
                            </Button>
                          )}

                          {tutor.status !== "INACTIVE" && (
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={busy}
                              onClick={() =>
                                requestTutorStatusChange(tutor, "INACTIVE")
                              }
                            >
                              Deactivate
                            </Button>
                          )}
                        </div>
                      </div>
                    );
                  })}

                  {/* Pagination */}

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                    <p className="text-xs text-slate-500">
                      Page {tutorPage} of {tutorTotalPages} · {tutorTotal}{" "}
                      tutors
                    </p>

                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={tutorPage <= 1 || loading}
                        onClick={() => setTutorPage((page) => page - 1)}
                      >
                        Previous
                      </Button>

                      <Button
                        size="sm"
                        variant="outline"
                        disabled={tutorPage >= tutorTotalPages || loading}
                        onClick={() => setTutorPage((page) => page + 1)}
                      >
                        Next
                      </Button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-slate-200 px-4 py-10 text-center">
                  <p className="font-medium text-slate-700">
                    {tutorPane === "all"
                      ? "No tutor accounts found"
                      : tutorPane === "verified"
                        ? "No verified tutors found"
                        : tutorPane === "incomplete_profiles"
                          ? "No incomplete tutor profiles"
                          : tutorPane === "incomplete_verification"
                            ? "No outstanding verification requirements"
                            : "No tutors awaiting verification review"}
                  </p>

                  <p className="mt-1 text-sm text-slate-500">
                    There are no tutors matching this pane and the selected
                    filters.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </section>
      )}

      {/* Verification queue */}

      {section === "verification" && (
        <section id="verification" className="scroll-mt-24">
          <Card className="overflow-hidden rounded-2xl border-[#E4EAF2] shadow-[0_8px_30px_rgba(16,42,86,0.045)]">
            <CardHeader className="border-b border-slate-100 bg-[#FBFCFE] px-5 py-5 sm:px-7">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <CardTitle className="text-[17px]">Pending tutor verification</CardTitle>
                  <p className="mt-1 text-sm text-slate-500">Work through submitted applications and record a clear review decision.</p>
                </div>

                <Badge>{checks.length} pending</Badge>
              </div>
            </CardHeader>

            <CardContent className="px-5 py-5 sm:px-7 sm:py-6">
              {loading ? (
                <p className="py-8 text-sm text-slate-500">
                  Loading verification records...
                </p>
              ) : checks.length ? (
                checks.map((verification) => {
                  const isBusy = busyVerification === verification.id;

                  return (
                    <div
                      key={verification.id}
                      className="border-b border-slate-100 py-5 last:border-0"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-3">
                          {(() => {
                            const tutor = allTutors.find(
                              (item) =>
                                item.user_id === verification.tutor_user_id,
                            );
                            const fullName = tutor
                              ? `${tutor.first_name} ${tutor.last_name}`
                              : "Tutor details unavailable";
                            const picture =
                              tutor?.tutor_profile?.profile_picture_url;

                            return (
                              <>
                                {picture ? (
                                  <img
                                    src={picture}
                                    alt={fullName}
                                    className="h-12 w-12 shrink-0 rounded-full object-cover"
                                  />
                                ) : (
                                  <div className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-[#EDF4FF] text-sm font-bold text-[#1769D2]">
                                    {tutor
                                      ? `${tutor.first_name.charAt(0)}${tutor.last_name.charAt(0)}`
                                      : "TU"}
                                  </div>
                                )}
                                <div className="min-w-0">
                                  <p className="font-semibold text-[#102A56]">
                                    {fullName}
                                  </p>
                                  {tutor?.email && (
                                    <p className="mt-1 break-all text-xs text-slate-500">
                                      {tutor.email}
                                    </p>
                                  )}
                                </div>
                              </>
                            );
                          })()}
                        </div>

                        <div className="min-w-0">
                          <p className="mt-1 text-xs text-slate-500">
                            {verification.identity_document_type ||
                              "Document type unavailable"}

                            {" · "}

                            {formatDate(verification.submitted_at)}
                          </p>

                          <p className="mt-1 break-all text-xs text-slate-500">
                            Verification ID: {verification.id}
                          </p>
                        </div>

                        <Badge className={statusClass(verification.status)}>
                          {verification.status}
                        </Badge>
                      </div>

                      <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
                        <div className="mb-2">
                          <p className="text-sm font-semibold text-[#102A56]">
                            Tutor introduction video
                          </p>
                          <p className="text-xs text-slate-500">
                            Review the tutor’s introduction before making a
                            verification decision.
                          </p>
                        </div>
                        {verification?.introduction_video_url ? (
                          <video
                            key={verification.introduction_video_url}
                            src={verification.introduction_video_url}
                            controls
                            playsInline
                            preload="metadata"
                            className="max-h-[420px] w-full rounded-lg bg-black"
                          >
                            Your browser does not support video playback.
                          </video>
                        ) : (
                          <p className="rounded-lg border border-dashed border-slate-300 bg-white px-3 py-4 text-sm text-slate-500">
                            Introduction video is not included in the
                            verification response.
                          </p>
                        )}
                      </div>

                      <div className="mt-4">
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={openingDocument === verification.id}
                          onClick={() =>
                            void openIdentityDocument(verification.id)
                          }
                        >
                          {openingDocument === verification.id
                            ? "Opening document..."
                            : "View identity document"}
                        </Button>
                      </div>

                      <div className="mt-4 rounded-xl border border-slate-200 bg-white p-4">
                        <p className="text-sm font-semibold text-[#102A56]">Tutor NDA acceptance</p>
                        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                          <span>Version: {verification.nda_version || "Not recorded"}</span>
                          <span>Accepted: {verification.nda_accepted_at ? new Date(verification.nda_accepted_at).toLocaleString() : "Not accepted"}</span>
                          {verification.nda_accepted_ip && <span>IP: {verification.nda_accepted_ip}</span>}
                        </div>
                        {verification.nda_content ? (
                          <details className="mt-3">
                            <summary className="cursor-pointer text-sm font-medium text-[#1769D2]">Read the complete NDA accepted by this tutor</summary>
                            <div className="mt-2 max-h-[360px] overflow-y-auto whitespace-pre-wrap rounded-lg bg-slate-50 p-3 text-xs leading-6 text-slate-700">{verification.nda_content}</div>
                          </details>
                        ) : (
                          <p className="mt-2 text-sm text-amber-700">No NDA text snapshot is stored for this verification record.</p>
                        )}
                        {verification.nda_accepted_user_agent && <p className="mt-2 break-all text-[11px] text-slate-400">Browser: {verification.nda_accepted_user_agent}</p>}
                      </div>

                      <div className="mt-4">
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={loadingBackground === verification.id}
                          onClick={() => void loadTutorBackground(verification.id)}
                        >
                          {loadingBackground === verification.id ? "Loading submitted documents…" : "View education, certifications and work history"}
                        </Button>
                        {backgroundByVerification[verification.id] && (
                          <div className="mt-3 space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
                            <div>
                              <p className="font-semibold text-sm text-[#102A56]">Education history</p>
                              {backgroundByVerification[verification.id].education.length ? backgroundByVerification[verification.id].education.map((record) => (
                                <div key={record.id} className="mt-2 rounded-lg border border-slate-200 bg-white p-3 text-sm">
                                  <p className="font-medium">{record.institution_name} · {record.country_code}</p>
                                  <p className="text-slate-600">{record.course_of_study}{record.specialty ? ` · ${record.specialty}` : ""}</p>
                                  <p className="text-xs text-slate-500">{record.qualification_type} · {record.grade || "Grade not supplied"} · {record.start_date} – {record.currently_enrolled ? "Present" : record.end_date}</p>
                                  {record.document_name && <Button className="mt-2" size="sm" variant="outline" disabled={openingBackgroundDocument === `education:${record.id}`} onClick={() => void openBackgroundDocument("education", record.id)}>{openingBackgroundDocument === `education:${record.id}` ? "Opening…" : `View ${record.document_name}`}</Button>}
                                </div>
                              )) : <p className="mt-1 text-sm text-slate-500">No education records submitted.</p>}
                            </div>
                            <div>
                              <p className="font-semibold text-sm text-[#102A56]">Professional certifications</p>
                              {backgroundByVerification[verification.id].certifications.length ? backgroundByVerification[verification.id].certifications.map((record) => (
                                <div key={record.id} className="mt-2 rounded-lg border border-slate-200 bg-white p-3 text-sm">
                                  <p className="font-medium">{record.name}</p>
                                  <p className="text-xs text-slate-500">{record.issuing_organization || "Issuer not supplied"} · Obtained: {record.date_obtained || "Not supplied"} · Expires: {record.expiry_date || "Not supplied"}</p>
                                  {record.document_name && <Button className="mt-2" size="sm" variant="outline" disabled={openingBackgroundDocument === `certification:${record.id}`} onClick={() => void openBackgroundDocument("certification", record.id)}>{openingBackgroundDocument === `certification:${record.id}` ? "Opening…" : `View ${record.document_name}`}</Button>}
                                </div>
                              )) : <p className="mt-1 text-sm text-slate-500">No certifications submitted.</p>}
                            </div>
                            <div>
                              <p className="font-semibold text-sm text-[#102A56]">Work history</p>
                              {backgroundByVerification[verification.id].work_history.length ? backgroundByVerification[verification.id].work_history.map((record) => (
                                <div key={record.id} className="mt-2 rounded-lg border border-slate-200 bg-white p-3 text-sm">
                                  <p className="font-medium">{record.job_title} · {record.organization}</p>
                                  <p className="text-xs text-slate-500">{record.employment_type || "Employment type not supplied"} · {record.start_date} – {record.currently_working ? "Present" : record.end_date}</p>
                                  {record.description && <p className="mt-1 whitespace-pre-wrap text-slate-600">{record.description}</p>}
                                </div>
                              )) : <p className="mt-1 text-sm text-slate-500">No work history submitted.</p>}
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="mt-3">
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={loadingReferees === verification.id}
                          onClick={() => void loadReferees(verification.id)}
                        >
                          {loadingReferees === verification.id
                            ? "Loading referees…"
                            : "View referee responses and consent records"}
                        </Button>

                        {refereesByVerification[verification.id] && (
                          <div className="mt-3 space-y-2 rounded-xl bg-slate-50 p-3">
                            {refereesByVerification[verification.id].map(
                              (referee) => (
                                <div
                                  key={referee.id}
                                  className="flex flex-wrap items-center justify-between gap-2 text-sm"
                                >
                                  <div>
                                    <p className="font-medium text-slate-800">
                                      {referee.full_name}
                                    </p>
                                    <p className="text-xs text-slate-500">
                                      {referee.email} · {referee.job_title} ·{" "}
                                      {referee.relationship_to_tutor}
                                    </p>
                                    {referee.responded_at && (
                                      <p className="mt-1 text-[11px] text-slate-400">
                                        Responded{" "}
                                        {new Date(
                                          referee.responded_at,
                                        ).toLocaleString()}
                                      </p>
                                    )}
                                  </div>

                                  <Badge
                                    className={
                                      referee.status === "CONSENTED"
                                        ? "bg-emerald-50 text-emerald-700"
                                        : referee.status === "DECLINED" ||
                                            referee.status === "EXPIRED"
                                          ? "bg-rose-50 text-rose-700"
                                          : "bg-amber-50 text-amber-700"
                                    }
                                  >
                                    {referee.status}
                                  </Badge>
                                  {referee.reference_response && (
                                    <div className="mt-3 w-full rounded-lg border border-slate-200 bg-white p-3">
                                      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-[#102A56]">Complete referee form responses</p>
                                      {referee.consented_name && <p className="mb-1 text-sm text-slate-700">Submitted by: <strong>{referee.consented_name}</strong></p>}
                                      {referee.consent_statement && <p className="mb-2 rounded-md bg-blue-50 p-2 text-xs leading-5 text-blue-900">{referee.consent_statement}</p>}
                                      <dl className="grid gap-2 sm:grid-cols-2">
                                        {Object.entries(referee.reference_response).map(([field, value]) => (
                                          <div key={field} className="rounded-md bg-slate-50 p-2">
                                            <dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{field.replaceAll("_", " ")}</dt>
                                            <dd className="mt-1 whitespace-pre-wrap break-words text-sm text-slate-800">{typeof value === "string" ? value : value == null ? "—" : JSON.stringify(value)}</dd>
                                          </div>
                                        ))}
                                      </dl>
                                      {referee.reference_submitted_at && <p className="mt-2 text-xs text-slate-500">Form submitted: {new Date(referee.reference_submitted_at).toLocaleString()}</p>}
                                      {referee.reference_ip_address && <p className="text-xs text-slate-500">Submission IP: {referee.reference_ip_address}</p>}
                                      {referee.safeguarding_review_required && <p className="mt-2 text-xs font-medium text-rose-700">Safeguarding review required: {(referee.safeguarding_review_reasons ?? []).join(", ")}</p>}
                                    </div>
                                  )}
                                </div>
                              ),
                            )}
                          </div>
                        )}
                      </div>

                      {verification.review_notes && (
                        <div className="mt-3 rounded-lg bg-slate-50 p-3">
                          <p className="text-xs font-semibold text-slate-600">
                            Previous review notes
                          </p>

                          <p className="mt-1 whitespace-pre-wrap text-sm text-slate-600">
                            {verification.review_notes}
                          </p>
                        </div>
                      )}

                      <div className="mt-4">
                        <Field label="Review notes">
                          <Textarea
                            rows={3}
                            maxLength={3000}
                            placeholder="Add feedback or explain the reason for your decision..."
                            value={notes[verification.id] || ""}
                            onChange={(event) =>
                              setNotes((current) => ({
                                ...current,

                                [verification.id]: event.target.value,
                              }))
                            }
                          />
                        </Field>

                        <p className="mt-1 text-right text-xs text-slate-400">
                          {(notes[verification.id] || "").length}/3000
                        </p>
                      </div>

                      <div className="mt-3 flex flex-wrap gap-2">
                        <Button
                          size="sm"
                          disabled={isBusy}
                          onClick={() =>
                            void review(verification.id, "APPROVED")
                          }
                        >
                          {isBusy ? "Processing..." : "Approve"}
                        </Button>

                        <Button
                          size="sm"
                          variant="outline"
                          disabled={isBusy}
                          onClick={() =>
                            void review(verification.id, "CHANGES_REQUESTED")
                          }
                        >
                          Request changes
                        </Button>

                        <Button
                          size="sm"
                          variant="outline"
                          disabled={isBusy}
                          onClick={() =>
                            void review(verification.id, "REJECTED")
                          }
                        >
                          Reject
                        </Button>
                      </div>
                    </div>
                  );
                })
              ) : (
                <p className="py-5 text-sm text-slate-500">
                  No pending verification records.
                </p>
              )}
            </CardContent>
          </Card>
        </section>
      )}

      {/* Payouts */}

      {section === "payments" && (
        <section id="payouts" className="scroll-mt-24 space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Business payout configuration</CardTitle>
              <p className="text-sm text-slate-500">Complete and explicitly activate Tutova's Paystack transfer setup. This is separate from tutors adding their own receiving bank accounts.</p>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-lg bg-slate-50 p-3"><p className="text-xs text-slate-500">Provider</p><p className="font-semibold">{businessPayoutConfig?.provider || "Checking…"}</p></div>
                <div className="rounded-lg bg-slate-50 p-3"><p className="text-xs text-slate-500">Paystack key mode</p><p className="font-semibold">{businessPayoutConfig?.provider_mode || "Unknown"}</p></div>
                <div className="rounded-lg bg-slate-50 p-3"><p className="text-xs text-slate-500">Available NGN balance</p><p className="font-semibold">{businessPayoutConfig?.ngn_balance_minor == null ? "Unavailable" : money(businessPayoutConfig.ngn_balance_minor, "NGN")}</p></div>
              </div>
              <Field label="Registered business legal name">
                <input value={businessLegalName} onChange={(event) => setBusinessLegalName(event.target.value)} className="h-11 w-full rounded-lg border border-slate-200 px-3 text-sm" maxLength={180} />
              </Field>
              <div className="space-y-3">
                {([
                  ["registered_business_confirmed", "Tutova's Paystack business profile is registered (not a starter business)."],
                  ["transfers_enabled_confirmed", "Paystack has enabled Transfers for this integration and there is no payout hold."],
                  ["settlement_account_confirmed", "Tutova's business settlement bank account is correctly configured in Paystack."],
                  ["webhook_configured_confirmed", "The production Paystack webhook points to the deployed Tutova API /payments/webhook endpoint."],
                ] as const).map(([key, label]) => (
                  <label key={key} className="flex items-start gap-3 text-sm text-slate-700">
                    <input type="checkbox" checked={businessConfirmations[key]} onChange={(event) => setBusinessConfirmations((current) => ({ ...current, [key]: event.target.checked }))} className="mt-1" />
                    <span>{label}</span>
                  </label>
                ))}
              </div>
              <div className="rounded-lg border border-slate-200 p-3 text-sm">
                <p className="font-semibold text-[#102A56]">Live checks</p>
                {Object.entries(businessPayoutConfig?.checks || {}).map(([key, passed]) => (
                  <div key={key} className="flex items-center justify-between gap-3 py-1">
                    <span className="text-slate-600">{key.replaceAll("_", " ")}</span>
                    <Badge>{passed ? "Passed" : "Not passed"}</Badge>
                  </div>
                ))}
                {businessPayoutConfig?.provider_error && <p className="mt-2 text-sm text-red-700">{businessPayoutConfig.provider_error}</p>}
                <p className="mt-2 text-xs text-slate-500">{businessPayoutConfig?.message || "Checking provider configuration…"}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button type="button" variant="outline" disabled={businessPayoutBusy} onClick={() => void loadBusinessPayoutConfig()}>Refresh Paystack checks</Button>
                {businessPayoutConfig?.payouts_enabled ? (
                  <Button type="button" variant="destructive" disabled={businessPayoutBusy} onClick={() => void saveBusinessPayoutConfig(false)}>Disable tutor payouts</Button>
                ) : (
                  <Button type="button" disabled={
                    businessPayoutBusy ||
                    !businessPayoutConfig?.checks.provider_configured ||
                    !businessPayoutConfig?.checks.provider_api_reachable ||
                    !businessPayoutConfig?.checks.bank_directory_available ||
                    !businessPayoutConfig?.checks.ngn_balance_available ||
                    !businessPayoutConfig?.checks.deployment_payouts_gate ||
                    !Object.values(businessConfirmations).every(Boolean)
                  } onClick={() => void saveBusinessPayoutConfig(true)}>Explicitly enable tutor payouts</Button>
                )}
              </div>
              <p className="text-xs text-slate-500">Enabling is blocked unless the deployment kill switch, Paystack API checks and all four business confirmations pass. The admin confirmation does not replace Paystack's own business approval.</p>
            </CardContent>
          </Card>
          {!payoutsEnabled && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900">
              <p className="font-semibold">Tutor bank disbursements are not enabled</p>
              <p className="mt-1">{payoutReadinessMessage}</p>
              <p className="mt-1 text-xs text-amber-800">
                Payment collection, verification, refunds and earnings records remain separate from tutor transfers.
              </p>
            </div>
          )}
          <Card>
            <CardHeader><CardTitle>Prepare monthly tutor payouts</CardTitle></CardHeader>
            <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="flex-1">
                <label className="mb-1 block text-sm font-medium text-slate-700" htmlFor="payout-period-start">Select any date in the earning month</label>
                <input id="payout-period-start" type="date" value={payoutPeriodStart} onChange={(event) => setPayoutPeriodStart(event.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              </div>
              <Button type="button" disabled={!payoutsEnabled || preparingMonthlyPayouts || !payoutPeriodStart} onClick={() => void prepareMonthlyPayouts()}>
                {preparingMonthlyPayouts ? "Preparing…" : "Prepare eligible monthly payouts"}
              </Button>
            </CardContent>
            <p className="px-6 pb-5 text-xs text-slate-500">This prepares admin-reviewable payout records for contract months in the selected calendar month that have ended and whose lessons are completed, learner-acknowledged and clear of unresolved disputes, refunds and reviews. It does not transfer funds automatically.</p>
          </Card>
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle>Tutor payouts</CardTitle>

                <Badge>{payouts.length} records</Badge>
              </div>
            </CardHeader>

            <CardContent>
              {loading ? (
                <p className="py-5 text-sm text-slate-500">
                  Loading payout records...
                </p>
              ) : payouts.length ? (
                payouts.map((payout) => {
                  const isBusy = busyPayout === payout.id;

                  return (
                    <div
                      key={payout.id}
                      className="border-b border-slate-100 py-5 last:border-0"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-lg font-semibold text-[#102A56]">
                            {money(payout.amount_minor, payout.currency)}
                          </p>

                          <p className="mt-1 break-all text-xs text-slate-500">
                            Provider reference:{" "}
                            {payout.provider_reference || "Unavailable"}
                          </p>

                          <p className="mt-1 break-all text-xs text-slate-500">
                            Payout ID: {payout.id}
                          </p>

                          <p className="mt-1 break-all text-xs text-slate-500">
                            Payment ID: {payout.payment_id}
                          </p>

                          <p className="mt-1 text-xs text-slate-500">
                            Created: {formatDate(payout.created_at)}
                          </p>

                          {payout.paid_at && (
                            <p className="mt-1 text-xs text-slate-500">
                              Paid: {formatDate(payout.paid_at)}
                            </p>
                          )}
                        </div>

                        <Badge className={statusClass(payout.status)}>
                          {payout.status}
                        </Badge>
                      </div>

                      {payout.failure_reason && (
                        <div className="mt-3 rounded-lg border border-red-100 bg-red-50 p-3">
                          <p className="text-xs font-semibold text-red-700">
                            Failure reason
                          </p>

                          <p className="mt-1 whitespace-pre-wrap text-sm text-red-700">
                            {payout.failure_reason}
                          </p>
                        </div>
                      )}

                      <div className="mt-4 flex flex-wrap gap-2">
                        {payout.status === "REQUESTED" && (
                          <Button
                            size="sm"
                            disabled={!payoutsEnabled || isBusy}
                            onClick={() => void processPayout(payout)}
                          >
                            {isBusy ? "Processing..." : "Process payout"}
                          </Button>
                        )}

                        {payout.status === "PROCESSING" && (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={isBusy}
                            onClick={() => void verifyPayout(payout)}
                          >
                            {isBusy ? "Verifying..." : "Verify payout"}
                          </Button>
                        )}

                        {(payout.status === "FAILED" ||
                          payout.status === "REVERSED") && (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={!payoutsEnabled || isBusy}
                            onClick={() => void retryPayout(payout)}
                          >
                            {isBusy ? "Retrying..." : "Retry payout"}
                          </Button>
                        )}

                        {payout.status === "PAID" && (
                          <span className="text-sm font-medium text-green-700">
                            Payout completed
                          </span>
                        )}
                      </div>

                      {payout.status === "PROCESSING" && (
                        <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-4">
                          <p className="text-sm font-semibold text-[#102A56]">
                            Finalize payout
                          </p>

                          <p className="mt-1 text-xs text-slate-500">
                            If this transfer is awaiting OTP confirmation, enter
                            the OTP to finalize it. You can also verify its
                            provider status before taking further action.
                          </p>

                          <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-end">
                            <div className="flex-1">
                              <Field label="Transfer OTP">
                                <input
                                  type="text"
                                  inputMode="numeric"
                                  autoComplete="one-time-code"
                                  maxLength={12}
                                  placeholder="Enter OTP"
                                  value={otpValues[payout.id] || ""}
                                  onChange={(event) =>
                                    setOtpValues((current) => ({
                                      ...current,

                                      [payout.id]: event.target.value,
                                    }))
                                  }
                                  className="h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm outline-none focus:border-[#1769D2]"
                                />
                              </Field>
                            </div>

                            <Button
                              size="sm"
                              disabled={
                                isBusy || !(otpValues[payout.id] || "").trim()
                              }
                              onClick={() => void finalizePayout(payout)}
                            >
                              {isBusy ? "Finalizing..." : "Finalize payout"}
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })
              ) : (
                <p className="py-5 text-sm text-slate-500">
                  No payout requests.
                </p>
              )}
            </CardContent>
          </Card>
        </section>
      )}

      {/* Refund management */}

      {section === "payments" && (
        <section id="refunds" className="mt-6 scroll-mt-24">
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle>Payment refunds</CardTitle>

                <Badge>{refunds.length} records</Badge>
              </div>
            </CardHeader>

            <CardContent>
              <form
                onSubmit={createRefund}
                className="mb-6 rounded-xl border border-slate-200 bg-slate-50 p-4"
              >
                <h3 className="font-semibold text-[#102A56]">
                  Initiate a refund
                </h3>

                <p className="mt-1 text-xs leading-5 text-slate-500">
                  Enter the payment ID and refund amount in kobo. The payment
                  service validates the refundable balance and payout
                  restrictions.
                </p>

                <div className="mt-4 grid gap-3 md:grid-cols-2">
                  <Field label="Payment ID">
                    <input
                      value={refundPaymentId}
                      onChange={(event) =>
                        setRefundPaymentId(event.target.value)
                      }
                      placeholder="Enter payment ID"
                      className="h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm outline-none focus:border-[#1769D2]"
                      required
                    />
                  </Field>

                  <Field label="Refund amount (kobo)">
                    <input
                      type="number"
                      min="1"
                      step="1"
                      value={refundAmount}
                      onChange={(event) => setRefundAmount(event.target.value)}
                      placeholder="e.g. 150000"
                      className="h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm outline-none focus:border-[#1769D2]"
                      required
                    />
                  </Field>

                  <div className="md:col-span-2">
                    <Field label="Reason">
                      <Textarea
                        rows={3}
                        minLength={3}
                        maxLength={500}
                        value={refundReason}
                        onChange={(event) =>
                          setRefundReason(event.target.value)
                        }
                        placeholder="Explain why this payment is being refunded..."
                        required
                      />
                    </Field>

                    <p className="mt-1 text-right text-xs text-slate-400">
                      {refundReason.length}/500
                    </p>
                  </div>
                </div>

                <div className="mt-4">
                  <Button type="submit" disabled={creatingRefund}>
                    {creatingRefund
                      ? "Submitting refund..."
                      : "Initiate refund"}
                  </Button>
                </div>
              </form>

              <div className="space-y-4">
                {loading ? (
                  <p className="py-5 text-sm text-slate-500">
                    Loading refund records...
                  </p>
                ) : refunds.length ? (
                  refunds.map((refund) => {
                    const isBusy = busyRefund === refund.id;

                    const canVerify =
                      refund.status === "PENDING" ||
                      refund.status === "PROCESSING";

                    return (
                      <div
                        key={refund.id}
                        className="rounded-xl border border-slate-200 p-4"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <p className="text-lg font-semibold text-[#102A56]">
                              {money(refund.amount_minor, refund.currency)}
                            </p>

                            <p className="mt-1 break-all text-xs text-slate-500">
                              Refund ID: {refund.id}
                            </p>

                            <p className="mt-1 break-all text-xs text-slate-500">
                              Payment ID: {refund.payment_id}
                            </p>

                            <p className="mt-1 break-all text-xs text-slate-500">
                              Provider reference:{" "}
                              {refund.provider_reference || "Unavailable"}
                            </p>

                            <p className="mt-1 text-xs text-slate-500">
                              Created: {formatDate(refund.created_at)}
                            </p>

                            {refund.processed_at && (
                              <p className="mt-1 text-xs text-slate-500">
                                Processed: {formatDate(refund.processed_at)}
                              </p>
                            )}
                          </div>

                          <Badge className={statusClass(refund.status)}>
                            {refund.status}
                          </Badge>
                        </div>

                        <div className="mt-4 grid gap-3 sm:grid-cols-2">
                          <div>
                            <p className="text-xs text-slate-400">
                              Tutor share
                            </p>

                            <p className="mt-1 text-sm font-medium text-slate-700">
                              {money(refund.tutor_share_minor, refund.currency)}
                            </p>
                          </div>

                          <div>
                            <p className="text-xs text-slate-400">
                              Platform share
                            </p>

                            <p className="mt-1 text-sm font-medium text-slate-700">
                              {money(
                                refund.platform_share_minor,

                                refund.currency,
                              )}
                            </p>
                          </div>
                        </div>

                        <div className="mt-3 rounded-lg bg-slate-50 p-3">
                          <p className="text-xs font-semibold text-slate-600">
                            Reason
                          </p>

                          <p className="mt-1 whitespace-pre-wrap text-sm text-slate-600">
                            {refund.reason}
                          </p>
                        </div>

                        {refund.failure_reason && (
                          <div className="mt-3 rounded-lg border border-red-100 bg-red-50 p-3">
                            <p className="text-xs font-semibold text-red-700">
                              Failure reason
                            </p>

                            <p className="mt-1 whitespace-pre-wrap text-sm text-red-700">
                              {refund.failure_reason}
                            </p>
                          </div>
                        )}

                        {canVerify && (
                          <div className="mt-4">
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={isBusy}
                              onClick={() => void verifyRefund(refund)}
                            >
                              {isBusy ? "Verifying..." : "Verify refund"}
                            </Button>
                          </div>
                        )}
                      </div>
                    );
                  })
                ) : (
                  <p className="py-5 text-sm text-slate-500">
                    No refund records found.
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
        </section>
      )}
    </AppShell>
  );
}
