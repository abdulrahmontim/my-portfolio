"use client";

import { useState, useId, useEffect, useRef } from "react";
import { EMAIL_SYNTAX_REGEX } from "@/lib/contact";

interface FormState {
  name: string;
  email: string;
  subject: string;
  message: string;
  _hp: string;
}

const INITIAL_FORM: FormState = {
  name: "",
  email: "",
  subject: "",
  message: "",
  _hp: "",
};

function formatCooldownNotice(seconds: number): string {
  if (seconds >= 60) {
    const minutes = Math.ceil(seconds / 60);
    return ` Please wait ${minutes} minute${minutes === 1 ? "" : "s"} before trying again.`;
  }
  return ` Please wait ${seconds} second${seconds === 1 ? "" : "s"} before trying again.`;
}

interface TurnstileWaiter {
  resolve: (token: string) => void;
  reject: (reason: Error) => void;
  timeout: ReturnType<typeof setTimeout>;
}

// Give Turnstile's automatic retries room before reporting a failure.
const TURNSTILE_MAX_ERRORS = 3;
const TURNSTILE_RETRY_INTERVAL_MS = 2000;
const TURNSTILE_WAIT_MS = 45000;

export default function ContactForm() {
  const [form, setForm] = useState<FormState>(INITIAL_FORM);
  const [status, setStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);

  const nameId = useId();
  const emailId = useId();
  const subjectId = useId();
  const messageId = useId();
  const hpId = useId();
  const turnstileContainerId = useId();

  const nameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const messageRef = useRef<HTMLTextAreaElement>(null);
  const successPanelRef = useRef<HTMLDivElement>(null);

  // Rate limiting cooldown timer state & synchronous submit guard
  const [cooldownSeconds, setCooldownSeconds] = useState<number | null>(null);
  const cooldownEndRef = useRef<number | null>(null);
  const isSubmittingRef = useRef<boolean>(false);

  // Turnstile widget state. Tokens are single-use and expire after 300s, so a
  // token is fetched ahead of time (when the visitor starts filling the form),
  // held until submit, then discarded and the widget reset.
  const widgetIdRef = useRef<string | null>(null);
  const turnstileTokenRef = useRef<string | null>(null);
  const turnstileRunningRef = useRef<boolean>(false);
  const turnstileErrorCountRef = useRef<number>(0);
  const turnstileWaitersRef = useRef<TurnstileWaiter[]>([]);

  // Live countdown timer and sessionStorage synchronization
  useEffect(() => {
    if (typeof window === "undefined") return;

    try {
      const storedUntil = window.sessionStorage?.getItem("portfolio_contact_cooldown_until");
      if (storedUntil) {
        const remainingMs = parseInt(storedUntil, 10) - Date.now();
        if (remainingMs > 0) {
          const remainingSec = Math.ceil(remainingMs / 1000);
          cooldownEndRef.current = parseInt(storedUntil, 10);
          setTimeout(() => {
            setCooldownSeconds(remainingSec);
            setServerError(
              `Too many requests. Please wait a while before sending another message.${formatCooldownNotice(remainingSec)}`
            );
          }, 0);
        } else {
          window.sessionStorage.removeItem("portfolio_contact_cooldown_until");
        }
      }
    } catch {
      // ignore sessionStorage access errors
    }
  }, []);

  useEffect(() => {
    if (cooldownSeconds === null || cooldownSeconds <= 0) return;

    const interval = setInterval(() => {
      if (cooldownEndRef.current) {
        const remainingMs = cooldownEndRef.current - Date.now();
        const remainingSec = Math.max(0, Math.ceil(remainingMs / 1000));
        if (remainingSec <= 0) {
          setCooldownSeconds(null);
          cooldownEndRef.current = null;
          try {
            window.sessionStorage?.removeItem("portfolio_contact_cooldown_until");
          } catch {
            // ignore sessionStorage error
          }
          setServerError(null);
        } else {
          setCooldownSeconds(remainingSec);
          setServerError(
            `Too many requests. Please wait a while before sending another message.${formatCooldownNotice(remainingSec)}`
          );
        }
      } else {
        setCooldownSeconds(null);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [cooldownSeconds]);

  useEffect(() => {
    if (status === "success") {
      successPanelRef.current?.focus();
    }
  }, [status]);

  const turnstileSiteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
  const isSuccess = status === "success";

  // Hand a token (or a final error) to every submit waiting on the challenge.
  const settleTurnstileWaiters = (token: string | null, error?: Error) => {
    const waiters = turnstileWaitersRef.current;
    turnstileWaitersRef.current = [];
    for (const waiter of waiters) {
      clearTimeout(waiter.timeout);
      if (token) waiter.resolve(token);
      else waiter.reject(error ?? new Error("Turnstile challenge failed"));
    }
  };

  const clearTurnstilePending = () => {
    settleTurnstileWaiters(null, new Error("Turnstile verification cancelled"));
    turnstileRunningRef.current = false;
  };

  const resetTurnstile = () => {
    turnstileTokenRef.current = null;
    turnstileRunningRef.current = false;
    turnstileErrorCountRef.current = 0;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const cf = typeof window !== "undefined" ? (window as any).turnstile : undefined;
    if (cf && widgetIdRef.current) {
      try {
        cf.reset(widgetIdRef.current);
      } catch {
        // ignore reset error
      }
    }
  };

  const renderTurnstileWidget = () => {
    if (!turnstileSiteKey || typeof window === "undefined") return;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const cf = (window as any).turnstile;
    const el = document.getElementById(turnstileContainerId);
    if (cf && el && !widgetIdRef.current) {
      try {
        widgetIdRef.current = cf.render(el, {
          sitekey: turnstileSiteKey,
          // Turnstile has no "invisible" size: passing it makes execute() throw
          // and no token is ever issued. Invisible/managed behaviour is chosen
          // per site key in the Cloudflare dashboard; "interaction-only" keeps
          // the widget hidden unless Cloudflare needs the visitor to interact.
          appearance: "interaction-only",
          execution: "execute",
          // A first attempt often fails transiently (error 600010 and friends).
          // Let Turnstile retry quickly instead of failing the submission on
          // the first error.
          retry: "auto",
          "retry-interval": TURNSTILE_RETRY_INTERVAL_MS,
          "refresh-expired": "manual",
          callback: (token: string) => {
            turnstileRunningRef.current = false;
            turnstileErrorCountRef.current = 0;
            turnstileTokenRef.current = token;
            settleTurnstileWaiters(token);
          },
          "error-callback": (errorCode?: string) => {
            turnstileErrorCountRef.current += 1;
            console.warn(
              `Turnstile challenge error ${errorCode ?? "unknown"} (attempt ${turnstileErrorCountRef.current})`
            );
            // Only give up after several failed attempts; Turnstile keeps
            // retrying, and a token that arrives later is kept for the next try.
            if (turnstileErrorCountRef.current >= TURNSTILE_MAX_ERRORS) {
              settleTurnstileWaiters(null, new Error("Turnstile challenge failed"));
            }
            // Returning true tells Turnstile the error was handled.
            return true;
          },
          "expired-callback": () => {
            turnstileTokenRef.current = null;
            resetTurnstile();
          },
          "timeout-callback": () => {
            turnstileTokenRef.current = null;
            resetTurnstile();
          },
        });
      } catch (err) {
        console.error("Turnstile render failed:", err);
      }
    }
  };

  // Start a challenge unless one is running or a token is already waiting.
  const startTurnstile = () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const cf = typeof window !== "undefined" ? (window as any).turnstile : undefined;
    const widgetId = widgetIdRef.current;
    if (!cf || !widgetId || turnstileRunningRef.current || turnstileTokenRef.current) return;
    turnstileRunningRef.current = true;
    turnstileErrorCountRef.current = 0;
    try {
      cf.execute(widgetId);
    } catch (err) {
      turnstileRunningRef.current = false;
      console.error("Turnstile execute failed:", err);
      settleTurnstileWaiters(null, err instanceof Error ? err : new Error(String(err)));
    }
  };

  // Called when the visitor first focuses a field, so the token is usually
  // ready before they press Send.
  const prefetchTurnstileToken = () => {
    if (!turnstileSiteKey || isSuccess) return;
    renderTurnstileWidget();
    startTurnstile();
  };

  // Cloudflare Invisible Turnstile integration
  useEffect(() => {
    if (!turnstileSiteKey || typeof window === "undefined" || isSuccess) return;

    let isMounted = true;
    const scriptId = "cf-turnstile-script";

    const onScriptLoad = () => {
      if (isMounted) renderTurnstileWidget();
    };

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    if ((window as any).turnstile) {
      renderTurnstileWidget();
    } else {
      let script = document.getElementById(scriptId) as HTMLScriptElement | null;
      if (!script) {
        script = document.createElement("script");
        script.id = scriptId;
        script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
        script.async = true;
        script.defer = true;
        script.addEventListener("load", onScriptLoad);
        document.head.appendChild(script);
      } else {
        // Re-attach listener if script is still loading (e.g. React StrictMode remount)
        script.addEventListener("load", onScriptLoad);
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        if ((window as any).turnstile) {
          renderTurnstileWidget();
        }
      }
    }

    return () => {
      isMounted = false;
      clearTurnstilePending();
      const script = document.getElementById(scriptId);
      if (script) {
        script.removeEventListener("load", onScriptLoad);
      }
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const cf = (window as any).turnstile;
      if (widgetIdRef.current && cf) {
        try {
          cf.remove(widgetIdRef.current);
        } catch {
          // ignore cleanup errors
        }
        widgetIdRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [turnstileSiteKey, turnstileContainerId, isSuccess]);

  const obtainTurnstileToken = async (): Promise<string | undefined> => {
    if (!turnstileSiteKey) return undefined;

    // Wait briefly if Turnstile script is still loading or widget is not yet rendered
    const deadline = Date.now() + 5000;
    while (Date.now() < deadline) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const cf = typeof window !== "undefined" ? (window as any).turnstile : undefined;
      if (cf && !widgetIdRef.current) {
        renderTurnstileWidget();
      }
      if (cf && widgetIdRef.current) {
        break;
      }
      await new Promise((r) => setTimeout(r, 100));
    }

    if (!widgetIdRef.current) {
      throw new Error("Turnstile verification timed out. Please try again.");
    }

    // A token fetched while the visitor was typing: use it straight away.
    if (turnstileTokenRef.current) {
      const token = turnstileTokenRef.current;
      turnstileTokenRef.current = null;
      return token;
    }

    const token = await new Promise<string>((resolve, reject) => {
      const waiter: TurnstileWaiter = {
        resolve,
        reject,
        // Safety timeout so the form is never indefinitely locked. Long
        // enough for retries and for a visitor to tick an interactive check.
        timeout: setTimeout(() => {
          turnstileWaitersRef.current = turnstileWaitersRef.current.filter((w) => w !== waiter);
          reject(new Error("Turnstile verification timed out. Please try again."));
        }, TURNSTILE_WAIT_MS),
      };
      turnstileWaitersRef.current.push(waiter);
      startTurnstile();
    });
    // Tokens are single-use: never hand the same one out twice.
    turnstileTokenRef.current = null;
    return token;
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));

    // Clear field-specific error when the user edits that field
    if (fieldErrors[name]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (status === "submitting" || isSubmittingRef.current || (cooldownSeconds !== null && cooldownSeconds > 0)) {
      return;
    }

    // Client-side validation: reject empty or whitespace-only values
    const errors: Record<string, string> = {};
    if (!form.name.trim()) {
      errors.name = "Please enter your name.";
    }
    const trimmedEmail = form.email.trim();
    if (!trimmedEmail || !EMAIL_SYNTAX_REGEX.test(trimmedEmail)) {
      errors.email = "Please enter a valid email address.";
    }
    if (!form.message.trim()) {
      errors.message = "Please enter a message.";
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setServerError(null);

      // Focus the first invalid field
      if (errors.name) {
        nameRef.current?.focus();
      } else if (errors.email) {
        emailRef.current?.focus();
      } else if (errors.message) {
        messageRef.current?.focus();
      }
      return;
    }

    isSubmittingRef.current = true;
    setStatus("submitting");
    setFieldErrors({});
    setServerError(null);

    let token: string | undefined;
    try {
      token = await obtainTurnstileToken();
    } catch (err) {
      isSubmittingRef.current = false;
      setStatus("error");
      resetTurnstile();
      setServerError(
        err instanceof Error && err.message.includes("timed out")
          ? "Verification challenge timed out. Please check your connection and try again."
          : "Bot verification was unsuccessful. Please try again or reach out by email."
      );
      return;
    }

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...form,
          turnstileToken: token || undefined,
        }),
      });

      const data = await response.json().catch(() => null);

      if (!response.ok || !data?.success) {
        isSubmittingRef.current = false;
        setStatus("error");
        resetTurnstile();
        if (data?.fieldErrors) {
          setFieldErrors(data.fieldErrors);
          if (data.fieldErrors.name) nameRef.current?.focus();
          else if (data.fieldErrors.email) emailRef.current?.focus();
          else if (data.fieldErrors.message) messageRef.current?.focus();
        }

        // Check if rate limited with Retry-After header
        if (response.status === 429) {
          const retryAfter = response.headers.get("Retry-After");
          const retrySeconds = retryAfter ? parseInt(retryAfter, 10) : 600;
          const validCooldownSec = !isNaN(retrySeconds) && retrySeconds > 0 ? retrySeconds : 600;

          cooldownEndRef.current = Date.now() + validCooldownSec * 1000;
          setCooldownSeconds(validCooldownSec);
          try {
            window.sessionStorage?.setItem(
              "portfolio_contact_cooldown_until",
              String(cooldownEndRef.current)
            );
          } catch {
            // ignore sessionStorage error
          }

          setServerError(
            (data?.error ||
              "Too many requests. Please wait a while before sending another message.") +
              formatCooldownNotice(validCooldownSec)
          );
          return;
        }

        setServerError(
          data?.error ||
            "Unable to deliver your message at this time. Please try again or reach out by email."
        );
        return;
      }

      // Success: clear form fields
      isSubmittingRef.current = false;
      setStatus("success");
      setForm(INITIAL_FORM);
      resetTurnstile();
    } catch {
      isSubmittingRef.current = false;
      setStatus("error");
      resetTurnstile();
      setServerError(
        "Network connection error. Please check your internet connection or email directly."
      );
    }
  };

  const handleReset = () => {
    setStatus("idle");
    if (!cooldownSeconds || cooldownSeconds <= 0) {
      setServerError(null);
    }
    setFieldErrors({});
    setForm(INITIAL_FORM);
    resetTurnstile();
    setTimeout(() => {
      nameRef.current?.focus();
    }, 0);
  };

  if (status === "success") {
    return (
      <div className="space-y-6">
        <div
          role="status"
          aria-live="polite"
          tabIndex={-1}
          ref={successPanelRef}
          className="success-panel-enter border border-border bg-surface rounded-lg p-6 sm:p-7 space-y-5 focus:outline-none focus:ring-1 focus:ring-primary/40"
        >
          <div className="flex items-start gap-4">
            <div
              className="w-10 h-10 rounded-full bg-primary/10 border border-primary/25 flex items-center justify-center text-primary shrink-0"
              aria-hidden="true"
            >
              <svg
                className="w-5 h-5"
                viewBox="0 0 20 20"
                fill="currentColor"
                aria-hidden="true"
              >
                <path
                  fillRule="evenodd"
                  d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                  clipRule="evenodd"
                />
              </svg>
            </div>
            <div className="space-y-1.5 pt-0.5">
              <h3 className="text-[18px] sm:text-[20px] font-semibold text-text leading-snug">
                Message sent!
              </h3>
              <p className="text-base text-muted leading-[1.65]">
                Thanks for reaching out. Your message has been sent successfully.
              </p>
            </div>
          </div>

          <div className="pt-1">
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 border border-border bg-bg text-text rounded text-sm font-medium hover:border-primary hover:text-primary transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-primary focus-visible:outline-offset-2"
            >
              <span aria-hidden="true">&larr;</span> Send another message
            </button>
          </div>
        </div>

        <p className="text-sm text-muted">
          Prefer email?{" "}
          <a
            href="mailto:abdulrahmonsulaimon60@gmail.com"
            className="text-text underline decoration-border underline-offset-[3px] hover:text-primary hover:decoration-primary transition-colors break-words"
          >
            abdulrahmonsulaimon60@gmail.com
          </a>
        </p>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      onFocus={prefetchTurnstileToken}
      noValidate
      className="space-y-5"
    >
      {serverError && (
        <div
          role="alert"
          aria-live="polite"
          className="p-3.5 border border-[#b91c1c]/40 dark:border-[#f87171]/40 bg-surface rounded text-sm font-medium text-[#b91c1c] dark:text-[#f87171]"
        >
          {serverError}
        </div>
      )}

      {/* Honeypot field for anti-spam bot trap */}
      <div
        className="hidden"
        aria-hidden="true"
        style={{
          display: "none",
          position: "absolute",
          left: "-9999px",
          width: "1px",
          height: "1px",
          opacity: 0,
          pointerEvents: "none",
        }}
      >
        <label htmlFor={hpId}>Do not fill this field</label>
        <input
          id={hpId}
          type="text"
          name="_hp"
          value={form._hp}
          onChange={handleChange}
          tabIndex={-1}
          autoComplete="off"
        />
      </div>

      {/* Name & Email Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label
            htmlFor={nameId}
            className="block font-mono text-[12px] uppercase text-muted tracking-wider"
          >
            Name
          </label>
          <input
            ref={nameRef}
            id={nameId}
            type="text"
            name="name"
            required
            aria-required="true"
            aria-invalid={Boolean(fieldErrors.name)}
            aria-describedby={fieldErrors.name ? `${nameId}-error` : undefined}
            disabled={status === "submitting"}
            autoComplete="name"
            maxLength={100}
            placeholder="Your name"
            value={form.name}
            onChange={handleChange}
            className={`w-full bg-bg border ${
              fieldErrors.name
                ? "border-[#b91c1c] dark:border-[#f87171] focus:border-[#b91c1c] dark:focus:border-[#f87171] focus:ring-1 focus:ring-[#b91c1c] dark:focus:ring-[#f87171]"
                : "border-border focus:border-primary focus:ring-1 focus:ring-primary"
            } rounded px-3.5 py-2 text-base text-text placeholder:text-muted focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed transition-colors`}
          />
          {fieldErrors.name && (
            <p
              id={`${nameId}-error`}
              role="alert"
              className="text-sm font-medium text-[#b91c1c] dark:text-[#f87171] pt-1.5"
            >
              {fieldErrors.name}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor={emailId}
            className="block font-mono text-[12px] uppercase text-muted tracking-wider"
          >
            Email
          </label>
          <input
            ref={emailRef}
            id={emailId}
            type="email"
            name="email"
            required
            aria-required="true"
            aria-invalid={Boolean(fieldErrors.email)}
            aria-describedby={fieldErrors.email ? `${emailId}-error` : undefined}
            disabled={status === "submitting"}
            autoComplete="email"
            maxLength={254}
            placeholder="you@example.com"
            value={form.email}
            onChange={handleChange}
            className={`w-full bg-bg border ${
              fieldErrors.email
                ? "border-[#b91c1c] dark:border-[#f87171] focus:border-[#b91c1c] dark:focus:border-[#f87171] focus:ring-1 focus:ring-[#b91c1c] dark:focus:ring-[#f87171]"
                : "border-border focus:border-primary focus:ring-1 focus:ring-primary"
            } rounded px-3.5 py-2 text-base text-text placeholder:text-muted focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed transition-colors`}
          />
          {fieldErrors.email && (
            <p
              id={`${emailId}-error`}
              role="alert"
              className="text-sm font-medium text-[#b91c1c] dark:text-[#f87171] pt-1.5"
            >
              {fieldErrors.email}
            </p>
          )}
        </div>
      </div>

      {/* Subject Field */}
      <div className="space-y-1.5">
        <label
          htmlFor={subjectId}
          className="block font-mono text-[12px] uppercase text-muted tracking-wider"
        >
          Subject (Optional)
        </label>
        <input
          id={subjectId}
          type="text"
          name="subject"
          disabled={status === "submitting"}
          maxLength={150}
          placeholder="Subject of your message"
          value={form.subject}
          onChange={handleChange}
          className={`w-full bg-bg border ${
            fieldErrors.subject
              ? "border-[#b91c1c] dark:border-[#f87171] focus:border-[#b91c1c] dark:focus:border-[#f87171] focus:ring-1 focus:ring-[#b91c1c] dark:focus:ring-[#f87171]"
              : "border-border focus:border-primary focus:ring-1 focus:ring-primary"
          } rounded px-3.5 py-2 text-base text-text placeholder:text-muted focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed transition-colors`}
        />
        {fieldErrors.subject && (
          <p
            id={`${subjectId}-error`}
            role="alert"
            className="text-sm font-medium text-[#b91c1c] dark:text-[#f87171] pt-1.5"
          >
            {fieldErrors.subject}
          </p>
        )}
      </div>

      {/* Message Field */}
      <div className="space-y-1.5">
        <label
          htmlFor={messageId}
          className="block font-mono text-[12px] uppercase text-muted tracking-wider"
        >
          Message
        </label>
        <textarea
          ref={messageRef}
          id={messageId}
          name="message"
          rows={5}
          required
          aria-required="true"
          aria-invalid={Boolean(fieldErrors.message)}
          aria-describedby={fieldErrors.message ? `${messageId}-error` : undefined}
          disabled={status === "submitting"}
          maxLength={5000}
          placeholder="Write your message here..."
          value={form.message}
          onChange={handleChange}
          className={`w-full bg-bg border ${
            fieldErrors.message
              ? "border-[#b91c1c] dark:border-[#f87171] focus:border-[#b91c1c] dark:focus:border-[#f87171] focus:ring-1 focus:ring-[#b91c1c] dark:focus:ring-[#f87171]"
              : "border-border focus:border-primary focus:ring-1 focus:ring-primary"
          } rounded px-3.5 py-2 text-base text-text placeholder:text-muted focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed transition-colors resize-y`}
        />
        {fieldErrors.message && (
          <p
            id={`${messageId}-error`}
            role="alert"
            className="text-sm font-medium text-[#b91c1c] dark:text-[#f87171] pt-1.5"
          >
            {fieldErrors.message}
          </p>
        )}
      </div>

      {/* Turnstile container: empty unless Cloudflare needs an interactive check */}
      {turnstileSiteKey && (
        <div id={turnstileContainerId} />
      )}

      {/* Submit Button & Secondary Direct Contact */}
      <div className="pt-2 space-y-4">
        <button
          type="submit"
          disabled={status === "submitting" || (cooldownSeconds !== null && cooldownSeconds > 0)}
          className="inline-flex items-center justify-center px-5 py-2.5 bg-primary text-on-primary font-medium rounded hover:opacity-90 transition-opacity focus-visible:outline-2 focus-visible:outline-primary focus-visible:outline-offset-2 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer text-base"
        >
          {cooldownSeconds !== null && cooldownSeconds > 0 ? (
            <span>
              Please wait ({cooldownSeconds >= 60 ? `${Math.ceil(cooldownSeconds / 60)}m` : `${cooldownSeconds}s`})
            </span>
          ) : status === "submitting" ? (
            <span className="inline-flex items-center gap-2">
              <svg
                className="animate-spin h-4 w-4"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                />
              </svg>
              <span>Sending...</span>
            </span>
          ) : (
            <span>Send Message &rarr;</span>
          )}
        </button>

        <p className="text-sm text-muted">
          Prefer email?{" "}
          <a
            href="mailto:abdulrahmonsulaimon60@gmail.com"
            className="text-text underline decoration-border underline-offset-[3px] hover:text-primary hover:decoration-primary transition-colors break-words"
          >
            abdulrahmonsulaimon60@gmail.com
          </a>
        </p>
      </div>
    </form>
  );
}
