"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { parseRole, safeNext } from "@/lib/auth";
import { useAuth } from "@/store/useAuth";
import type { Role } from "@/types/auth";
import { PasswordField } from "./PasswordField";
import { signUpSchema, type SignUpValues } from "./schemas";

const ROLES: { value: Role; title: string; body: string }[] = [
  {
    value: "rider",
    title: "I want to ride",
    body: "Book trips around the city.",
  },
  {
    value: "driver",
    title: "I want to drive",
    body: "Earn by accepting ride requests.",
  },
];

const SUBTITLE: Record<Role, string> = {
  rider: "Book rides in minutes, with the fare and forecast shown up front.",
  driver: "Start earning with RideIn. Tell us about yourself and your car.",
};

export function SignUpView() {
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next");

  const ready = useAuth((s) => s.ready);
  const user = useAuth((s) => s.user);
  const init = useAuth((s) => s.init);
  const signUp = useAuth((s) => s.signUp);
  const [formError, setFormError] = useState<{
    message: string;
    emailTaken: boolean;
  } | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<SignUpValues>({
    resolver: zodResolver(signUpSchema),
    defaultValues: {
      role: parseRole(params.get("role")),
      name: "",
      email: "",
      phone: "",
      password: "",
      confirmPassword: "",
      vehicle: "",
      color: "",
      plate: "",
      // acceptDemo: false,
    },
    mode: "onTouched",
  });
  const role = watch("role");

  useEffect(() => {
    init();
  }, [init]);

  // Someone who is already signed in has no need for this page.
  useEffect(() => {
    if (ready && user) router.replace(safeNext(next, user.role));
  }, [ready, user, next, router]);

  const onSubmit = handleSubmit(async (v) => {
    setFormError(null);
    const result = await signUp({
      role: v.role,
      name: v.name,
      email: v.email,
      phone: v.phone,
      password: v.password,
      ...(v.role === "driver"
        ? { vehicle: v.vehicle, color: v.color, plate: v.plate }
        : {}),
    });
    if (!result.ok) {
      const emailTaken = result.code === "EMAIL_TAKEN";
      if (emailTaken) setError("email", { message: result.error });
      setFormError({ message: result.error, emailTaken });
      return;
    }
    router.replace(safeNext(next, result.user.role));
  });

  if (ready && user) {
    return (
      <p role="status" className="card text-center text-dim">
        Taking you to your dashboard…
      </p>
    );
  }

  const field = (
    id: keyof SignUpValues,
    label: string,
    props: React.InputHTMLAttributes<HTMLInputElement> = {},
  ) => (
    <div>
      <label htmlFor={id} className="field-label">
        {label}
      </label>
      <input
        id={id}
        className="field-input"
        aria-invalid={!!errors[id]}
        {...props}
        {...register(id as "name")}
      />
      {errors[id] && <p className="field-error">{errors[id]?.message}</p>}
    </div>
  );

  const signInHref = `/signin${next ? `?next=${encodeURIComponent(next)}` : ""}`;

  return (
    <div className="card">
      <h1 className="font-display text-3xl font-extrabold">
        Create your account
      </h1>
      <p className="mt-2 text-dim">{SUBTITLE[role]}</p>

      <form onSubmit={onSubmit} noValidate className="mt-6 space-y-5">
        <fieldset>
          <legend className="field-label">I want to…</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            {ROLES.map((r) => (
              <label
                key={r.value}
                className={`cursor-pointer rounded-xl border px-4 py-3 has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-signal ${
                  role === r.value
                    ? "border-signal bg-raised"
                    : "border-line hover:bg-raised/60"
                }`}
              >
                <input
                  type="radio"
                  value={r.value}
                  className="sr-only"
                  {...register("role")}
                />
                <span className="block font-semibold">{r.title}</span>
                <span className="block text-sm text-dim">{r.body}</span>
              </label>
            ))}
          </div>
        </fieldset>

        {field("name", "Full name", { autoComplete: "name" })}
        <div className="grid gap-5 sm:grid-cols-2">
          {field("email", "Email", { type: "email", autoComplete: "email" })}
          {field("phone", "Phone", {
            type: "tel",
            autoComplete: "tel",
            placeholder: "+234 801 234 5678",
          })}
        </div>

        {role === "driver" && (
          <fieldset className="space-y-5 rounded-xl border border-line p-4">
            <legend className="px-2 font-display text-base font-bold">
              Your car
            </legend>
            <div className="grid gap-5 sm:grid-cols-2">
              {field("vehicle", "Make and model", {
                placeholder: "Toyota Corolla",
              })}
              {field("color", "Colour", { placeholder: "Silver" })}
            </div>
            {field("plate", "Plate number", {
              placeholder: "ABC-123DE",
              autoCapitalize: "characters",
            })}
          </fieldset>
        )}

        <div className="grid gap-5 sm:grid-cols-2">
          <PasswordField
            label="Password"
            autoComplete="new-password"
            registration={register("password")}
            error={errors.password?.message}
            hint="At least 8 characters, with a letter and a number."
          />
          <PasswordField
            label="Confirm password"
            autoComplete="new-password"
            registration={register("confirmPassword")}
            error={errors.confirmPassword?.message}
          />
        </div>

        {/* <div>
          <label className="flex cursor-pointer items-start gap-3 text-sm">
            <input type="checkbox" className="mt-0.5 h-4 w-4 accent-signal" aria-invalid={!!errors.acceptDemo} {...register('acceptDemo')} />
            <span>
              I accept all terms and conditions, and understand that this is a demo site with simulated drivers, payments and rides.
            </span>
          </label>
          {errors.acceptDemo && <p className="field-error">{errors.acceptDemo.message}</p>}
        </div> */}

        {formError && (
          <div
            role="alert"
            className="rounded-xl border border-danger/50 bg-danger/10 px-4 py-3 text-sm"
          >
            {formError.message}{" "}
            {formError.emailTaken && (
              <Link
                href={signInHref}
                className="font-semibold text-signal underline"
              >
                Sign in instead
              </Link>
            )}
          </div>
        )}

        <button
          type="submit"
          className="btn-primary w-full"
          disabled={isSubmitting}
        >
          {isSubmitting ? "Creating your account…" : "Create account"}
        </button>
      </form>

      <p className="mt-6 text-center text-dim">
        Already have an account?{" "}
        <Link href={signInHref} className="font-semibold text-signal underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
