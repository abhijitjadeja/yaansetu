"use client";

import { useActionState, useEffect, useState } from "react";
import { useFormStatus } from "react-dom";

import { preferredContactMethodOptions } from "@repo/db";

import { submitVehicleLead } from "../../../lead-actions";

type LeadFormProps = {
  dealerSlug: string;
  vin: string;
  sourcePath: string;
};

const initialLeadFormState = {
  status: "idle",
  message: "",
} as const;

type LeadFormContentProps = LeadFormProps & {
  onSuccess: (message: string) => void;
};

function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending}
      className="store-button store-button--accent store-button--submit"
    >
      {pending ? "Sending..." : "Send Inquiry"}
    </button>
  );
}

function LeadFormContent({
  dealerSlug,
  vin,
  sourcePath,
  onSuccess,
}: LeadFormContentProps) {
  const [state, formAction] = useActionState(submitVehicleLead, initialLeadFormState);

  useEffect(() => {
    if (state.status === "success") {
      onSuccess(state.message);
    }
  }, [onSuccess, state.message, state.status]);

  return (
    <form action={formAction} className="lead-form-grid">
      <input type="hidden" name="dealerSlug" value={dealerSlug} />
      <input type="hidden" name="vin" value={vin} />
      <input type="hidden" name="sourcePath" value={sourcePath} />
      <input
        type="text"
        name="website"
        tabIndex={-1}
        autoComplete="off"
        className="lead-form-honeypot"
      />

      <label className="lead-form-field">
        <span>Name</span>
        <input name="customer_name" required className="lead-form-input" />
      </label>

      <label className="lead-form-field">
        <span>Email</span>
        <input
          name="customer_email"
          type="email"
          required
          className="lead-form-input"
        />
      </label>

      <label className="lead-form-field">
        <span>Phone</span>
        <input name="customer_phone" type="tel" className="lead-form-input" />
      </label>

      <fieldset className="lead-form-field lead-form-fieldset">
        <legend>Preferred contact method</legend>
        <div className="lead-form-options">
          {preferredContactMethodOptions.map((option, index) => (
            <label key={option.id} className="lead-form-option">
              <input
                type="radio"
                name="preferred_contact_method"
                value={option.id}
                defaultChecked={index === 0}
              />
              <span>{option.label}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <label className="lead-form-field lead-form-field--full">
        <span>Message</span>
        <textarea
          name="message"
          rows={3}
          className="lead-form-textarea"
          placeholder="Tell the dealer what you want to know."
        />
      </label>

      {state.status === "error" ? (
        <p className="lead-form-feedback lead-form-feedback--error">{state.message}</p>
      ) : null}

      <div className="lead-form-actions">
        <SubmitButton />
      </div>
    </form>
  );
}

export function LeadForm({ dealerSlug, vin, sourcePath }: LeadFormProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [formVersion, setFormVersion] = useState(0);
  const [successMessage, setSuccessMessage] = useState("");

  useEffect(() => {
    const openLeadForm = () => {
      setSuccessMessage("");
      setFormVersion((current) => current + 1);
      setIsOpen(true);
    };

    const syncWithHash = () => {
      if (window.location.hash === "#contact-dealer") {
        openLeadForm();
      }
    };

    syncWithHash();
    window.addEventListener("hashchange", syncWithHash);
    window.addEventListener("yaansetu:open-lead-form", openLeadForm);

    return () => {
      window.removeEventListener("hashchange", syncWithHash);
      window.removeEventListener("yaansetu:open-lead-form", openLeadForm);
    };
  }, []);

  if (!isOpen && !successMessage) {
    return <section id="contact-dealer" className="lead-form-anchor" />;
  }

  if (successMessage) {
    return (
      <section id="contact-dealer" className="lead-form-panel">
        <p className="lead-form-feedback lead-form-feedback--success">{successMessage}</p>
      </section>
    );
  }

  return (
    <section id="contact-dealer" className="lead-form-panel">
      <LeadFormContent
        key={formVersion}
        dealerSlug={dealerSlug}
        vin={vin}
        sourcePath={sourcePath}
        onSuccess={(message) => {
          setSuccessMessage(message);
          setIsOpen(false);
        }}
      />
    </section>
  );
}
