"use client";

import Link from "next/link";
import { useState, useRef } from "react";
import { Loader2, Phone, Mail, Lock, ShieldCheck, ArrowLeft, CheckCircle2, Eye, EyeOff } from "lucide-react";

export default function PhoneRegisterPage() {
  const [step, setStep] = useState<"DETAILS" | "OTP" | "SUCCESS">("DETAILS");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [otpMessage, setOtpMessage] = useState("");

  const otpInputsRef = useRef<Array<HTMLInputElement | null>>([]);

  const validateDetails = () => {
    if (!firstName.trim() || firstName.trim().length < 2) {
      setError("Please enter a valid First Name (at least 2 characters).");
      return false;
    }
    if (!lastName.trim()) {
      setError("Please enter your Last Name.");
      return false;
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Please enter a valid email address.");
      return false;
    }
    const cleanPhone = phone.replace(/[^0-9]/g, "");
    if (!cleanPhone || cleanPhone.length < 10) {
      setError("Please enter a valid 10-digit mobile number.");
      return false;
    }
    if (password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return false;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return false;
    }
    return true;
  };

  const handleGenerateOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setOtpMessage("");

    if (!validateDetails()) return;

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/auth/send-email-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), phone: phone.trim() }),
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        setError(data.message || "Failed to send OTP.");
        setIsSubmitting(false);
        return;
      }

      setOtpMessage(data.message);
      setOtp(["", "", "", "", "", ""]);
      setStep("OTP");
    } catch (err) {
      setError("Network error while sending OTP.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOtpChange = (index: number, value: string) => {
    if (!/^\d*$/.test(value)) return;

    const updated = [...otp];
    updated[index] = value.slice(-1);
    setOtp(updated);

    if (value && index < 5) {
      otpInputsRef.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !otp[index] && index > 0) {
      otpInputsRef.current[index - 1]?.focus();
    }
  };

  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const fullOtp = otp.join("");
    if (fullOtp.length !== 6) {
      setError("Please enter the complete 6-digit OTP code.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/register/phone", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          email: email.trim(),
          phone: phone.trim(),
          password: password,
          otp: fullOtp,
        }),
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.message || "Registration failed.");
      }

      setStep("SUCCESS");
      setTimeout(() => {
        window.location.href = "/login?registered=1";
      }, 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to register account.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const passwordFields = (
    <>
      <label className="block space-y-2">
        <span className="text-sm font-medium text-zinc-300">Password</span>
        <div className="relative">
          <input
            type={showPassword ? "text" : "password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="At least 8 characters"
            required
            className="w-full rounded-xl border border-zinc-700 bg-zinc-950 py-3 pl-4 pr-12 text-white outline-none transition placeholder:text-zinc-600 focus:border-sky-400"
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white transition"
            aria-label={showPassword ? "Hide password" : "Show password"}
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
      </label>

      <label className="block space-y-2">
        <span className="text-sm font-medium text-zinc-300">Confirm Password</span>
        <div className="relative">
          <input
            type={showConfirmPassword ? "text" : "password"}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Re-enter password"
            required
            className="w-full rounded-xl border border-zinc-700 bg-zinc-950 py-3 pl-4 pr-12 text-white outline-none transition placeholder:text-zinc-600 focus:border-sky-400"
          />
          <button
            type="button"
            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white transition"
            aria-label={showConfirmPassword ? "Hide password" : "Show password"}
          >
            {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
      </label>
    </>
  );

  return (
    <main className="min-h-screen bg-zinc-950 px-5 py-10 text-white">
      <div className="mx-auto grid min-h-[calc(100vh-80px)] max-w-6xl items-center gap-10 lg:grid-cols-[1.05fr_0.95fr]">
        <section className="hidden lg:block">
          <p className="text-sm font-medium uppercase tracking-[0.24em] text-zinc-500">
            Resume Intelligence Platform
          </p>
          <h1 className="mt-5 max-w-2xl text-5xl font-semibold leading-tight tracking-tight">
            Create your account quickly using your mobile number.
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-8 text-zinc-400">
            No email address required. Receive a real-time OTP on your phone to register and build professional resumes.
          </p>

          <div className="mt-10 grid max-w-xl gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5">
              <p className="text-sm font-semibold text-white">Instant mobile verification</p>
              <p className="mt-2 text-sm leading-6 text-zinc-500">
                Register in seconds with real-time 6-digit SMS OTP verification.
              </p>
            </div>
            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5">
              <p className="text-sm font-semibold text-white">ATS-focused output</p>
              <p className="mt-2 text-sm leading-6 text-zinc-500">
                Build ATS-ready resumes tailored for automated screening.
              </p>
            </div>
          </div>
        </section>

        <section className="mx-auto w-full max-w-md rounded-3xl border border-zinc-800 bg-zinc-900/80 p-6 shadow-2xl shadow-black/20 sm:p-8">
          {step === "DETAILS" && (
            <div>
              <p className="text-sm uppercase tracking-[0.22em] text-zinc-500">
                Phone Registration
              </p>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight">
                Create new account
              </h2>
              <p className="mt-2 text-sm leading-6 text-zinc-400">
                Enter your details and mobile number to receive a 6-digit OTP.
              </p>

              <form onSubmit={handleGenerateOtp} className="mt-8 space-y-5" noValidate>
                {error && (
                  <div role="alert" className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm leading-6 text-red-300">
                    {error}
                  </div>
                )}

                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="mb-2 block text-sm font-medium text-zinc-300">First Name</span>
                    <div className="relative">
                      <input
                        type="text"
                        value={firstName}
                        onChange={(e) => setFirstName(e.target.value)}
                        placeholder="Vaibhav"
                        className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-4 py-3 text-white outline-none transition placeholder:text-zinc-600 focus:border-sky-400"
                      />
                    </div>
                  </label>

                  <label className="block">
                    <span className="mb-2 block text-sm font-medium text-zinc-300">Last Name</span>
                    <div className="relative">
                      <input
                        type="text"
                        value={lastName}
                        onChange={(e) => setLastName(e.target.value)}
                        placeholder="Singh"
                        className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-4 py-3 text-white outline-none transition placeholder:text-zinc-600 focus:border-sky-400"
                      />
                    </div>
                  </label>
                </div>

                <label className="block">
                  <span className="mb-2 block text-sm font-medium text-zinc-300">Email Address</span>
                  <div className="relative">
                    <div className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500">
                      <Mail className="h-4 w-4" />
                    </div>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@example.com"
                      className="w-full rounded-xl border border-zinc-700 bg-zinc-950 py-3 pl-11 pr-4 text-white outline-none transition placeholder:text-zinc-600 focus:border-sky-400"
                    />
                  </div>
                </label>

                <label className="block">
                  <span className="mb-2 block text-sm font-medium text-zinc-300">Mobile Number</span>
                  <div className="relative">
                    <div className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500">
                      <Phone className="h-4 w-4" />
                    </div>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="9876543210"
                      className="w-full rounded-xl border border-zinc-700 bg-zinc-950 py-3 pl-11 pr-4 text-white outline-none transition placeholder:text-zinc-600 focus:border-sky-400"
                    />
                  </div>
                </label>

                {passwordFields}
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-sky-500 px-5 py-3 font-semibold text-white transition hover:bg-sky-400 disabled:opacity-60"
                >
                  {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : "Generate OTP"}
                </button>
              </form>

              <p className="mt-7 text-center text-sm text-zinc-500">
                Already have an account?{" "}
                <Link href="/login" className="font-medium text-white underline-offset-4 hover:underline">
                  Sign in
                </Link>
              </p>
            </div>
          )}

          {step === "OTP" && (
            <div className="space-y-6">
              <button
                type="button"
                onClick={() => setStep("DETAILS")}
                className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white transition"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Back to details
              </button>

              <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-sky-500/20 bg-sky-500/10 text-sky-400">
                <ShieldCheck className="h-6 w-6" />
              </div>

              <div>
                <h2 className="text-2xl font-semibold tracking-tight text-white">Verify Email OTP</h2>
                <p className="mt-2 text-sm leading-6 text-zinc-400">
                  Enter the 6-digit code sent via email to <span className="font-semibold text-sky-300">{email}</span>.
                </p>
              </div>

              {error && (
                <div role="alert" className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm leading-6 text-red-300">
                  {error}
                </div>
              )}
              {otpMessage && (
                <div className="rounded-xl border border-sky-500/40 bg-sky-500/10 px-4 py-3 text-sm leading-6 text-sky-300">
                  {otpMessage}
                </div>
              )}

              <form onSubmit={handleCreateAccount} className="space-y-6">
                <div className="flex justify-between gap-2 my-4">
                  {otp.map((digit, i) => (
                    <input
                      key={i}
                      ref={(el) => {
                        otpInputsRef.current[i] = el;
                      }}
                      type="text"
                      maxLength={1}
                      value={digit}
                      onChange={(e) => handleOtpChange(i, e.target.value)}
                      onKeyDown={(e) => handleOtpKeyDown(i, e)}
                      className="h-12 w-12 rounded-xl border border-zinc-700 bg-zinc-950 text-center text-xl font-bold text-white outline-none transition focus:border-sky-400"
                    />
                  ))}
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-sky-500 px-5 py-3 font-semibold text-white transition hover:bg-sky-400 disabled:opacity-60"
                >
                  {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : "Verify & Create Account"}
                </button>
              </form>
            </div>
          )}

          {step === "SUCCESS" && (
            <div className="space-y-6 text-center py-6">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                <CheckCircle2 className="h-8 w-8" />
              </div>

              <div>
                <h2 className="text-2xl font-semibold tracking-tight text-white">Account Created!</h2>
                <p className="mt-2 text-sm leading-6 text-zinc-400">
                  Your phone-based account has been created. Redirecting to sign in page...
                </p>
              </div>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
