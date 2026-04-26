"use client";

type LeadFormLauncherProps = {
  label: string;
};

export function LeadFormLauncher({ label }: LeadFormLauncherProps) {
  return (
    <button
      type="button"
      className="store-button store-button--accent"
      onClick={() => {
        window.dispatchEvent(new CustomEvent("yaansetu:open-lead-form"));
        document
          .getElementById("contact-dealer")
          ?.scrollIntoView({ behavior: "smooth", block: "start" });
      }}
    >
      {label}
    </button>
  );
}
