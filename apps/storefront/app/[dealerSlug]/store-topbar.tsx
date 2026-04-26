import Image from "next/image";
import Link from "next/link";
import { getHeaderLogoPreset } from "@repo/ui";

import type { Dealership } from "../storefront-data";
import { getAddressMapHref, getPhoneHref } from "../storefront-data";

type StoreTopbarProps = {
  dealerSlug: string;
  dealership: Dealership;
};

export function StoreTopbar({ dealerSlug, dealership }: StoreTopbarProps) {
  const headerLogoPreset = getHeaderLogoPreset(dealership.business_settings.secondary_logo_url);
  const headerLogoUrl = headerLogoPreset ? null : dealership.logo_url;
  const headerLogoColor = dealership.business_settings.colors.primary || "#c65b2a";

  return (
    <div className="store-topbar">
      <div className="store-topbar-brand">
        <Link
          href={`/${dealerSlug}`}
          className={`store-brandmark ${(headerLogoPreset || headerLogoUrl) ? "store-brandmark--logo" : ""}`}
        >
          {headerLogoPreset ? (
            <headerLogoPreset.Logo
              className="max-h-full w-auto max-w-full object-contain"
              primaryColor={headerLogoColor}
            />
          ) : headerLogoUrl ? (
            <Image
              src={headerLogoUrl}
              alt={`${dealership.name} logo`}
              fill
              className="store-brand-image"
              sizes="140px"
            />
          ) : (
            dealership.name.charAt(0).toUpperCase()
          )}
        </Link>
        <Link href={`/${dealerSlug}`} className="store-topbar-title">
          {dealership.name}
        </Link>
      </div>
      {(dealership.phone || dealership.address) ? (
        <div className="store-contact-bar">
          {dealership.phone ? (
            <a href={getPhoneHref(dealership.phone)} className="store-contact-link">
              {dealership.phone}
            </a>
          ) : null}
          {dealership.address ? (
            <a
              href={getAddressMapHref(dealership.address)}
              target="_blank"
              rel="noreferrer"
              className="store-contact-text"
            >
              {dealership.address}
            </a>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
