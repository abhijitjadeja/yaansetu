import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

import {
  formatCurrency,
  formatVehicleHistorySummary,
  formatMileage,
  getBrandThemeStyle,
  getDealershipBySlug,
  getDealerVehicleByVin,
  getHistoryProviderAsset,
  getPhoneHref,
} from "../../../storefront-data";
import { StoreTopbar } from "../../store-topbar";
import { LeadForm } from "./lead-form";
import { LeadFormLauncher } from "./lead-form-launcher";
import { VehicleCarousel } from "./vehicle-carousel";
import { VehicleDescription } from "./vehicle-description";

type VehicleDetailPageProps = {
  params: Promise<{
    dealerSlug: string;
    vin: string;
  }>;
  searchParams: Promise<{
    returnTo?: string;
  }>;
};

function formatNumber(value: number) {
  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 1,
  }).format(value);
}

function toFiniteNumber(value: number | string | null | undefined) {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : null;
  }

  if (typeof value === "string" && value.trim() !== "") {
    const numericValue = Number(value);
    return Number.isFinite(numericValue) ? numericValue : null;
  }

  return null;
}

function LightningBoltIcon() {
  return (
    <svg className="ev-quick-stat-icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M13 2 4 14h7l-1 8 10-13h-7l1-7Z" />
    </svg>
  );
}

function BatteryIcon() {
  return (
    <svg className="ev-quick-stat-icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M5 7h12a2 2 0 0 1 2 2v1h1.2a.8.8 0 0 1 .8.8v2.4a.8.8 0 0 1-.8.8H19v1a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2Z" />
      <path d="M7 10v4M10 10v4M13 10v4" />
    </svg>
  );
}

export default async function VehicleDetailPage({ params, searchParams }: VehicleDetailPageProps) {
  const { dealerSlug, vin } = await params;
  const { returnTo } = await searchParams;
  const dealership = await getDealershipBySlug(dealerSlug);
  const vehicle = await getDealerVehicleByVin(dealership.id, vin);
  const gallery = Array.isArray(vehicle.images) ? vehicle.images : [];
  const brandStyle = getBrandThemeStyle(dealership);
  const historyProvider = getHistoryProviderAsset(vehicle.history_provider_id);
  const inventoryReturnHref =
    typeof returnTo === "string" && returnTo.startsWith(`/${dealerSlug}/inventory`)
      ? returnTo
      : `/${dealerSlug}/inventory`;
  const vehicleTitle = `${vehicle.year} ${vehicle.make} ${vehicle.model}`;
  const evRangeMiles = toFiniteNumber(vehicle.ev_range_miles);
  const batteryCapacityKwh = toFiniteNumber(vehicle.battery_capacity_kwh);
  const batteryHealthPercent = toFiniteNumber(vehicle.battery_health_percent);
  const evQuickStats: Array<{ label: string; value: string; unit: string; icon: ReactNode }> = [];

  if (evRangeMiles !== null) {
    evQuickStats.push({
      label: "Range",
      value: formatNumber(evRangeMiles),
      unit: "mi",
      icon: <LightningBoltIcon />,
    });
  }

  if (batteryCapacityKwh !== null) {
    evQuickStats.push({
      label: "Capacity",
      value: formatNumber(batteryCapacityKwh),
      unit: "kWh",
      icon: <BatteryIcon />,
    });
  }

  if (batteryHealthPercent !== null) {
    evQuickStats.push({
      label: "Health",
      value: formatNumber(batteryHealthPercent),
      unit: "%",
      icon: <BatteryIcon />,
    });
  }

  const hasEvQuickStats = evQuickStats.length > 0;

  const specs: Array<{ label: string; value: string | number }> = [
    { label: "Price", value: formatCurrency(vehicle.price) },
    { label: "Mileage", value: formatMileage(vehicle.mileage) },
    { label: "History", value: formatVehicleHistorySummary(vehicle) },
    { label: "Trim", value: vehicle.trim ?? "" },
    ...(hasEvQuickStats
      ? []
      : [
          { label: "Engine", value: vehicle.engine ?? "" },
          { label: "Horsepower", value: vehicle.horsepower ?? "" },
          { label: "Transmission", value: vehicle.transmission ?? "" },
        ]),
    { label: "Drivetrain", value: vehicle.drivetrain ?? "" },
    { label: "Fuel Economy", value: vehicle.fuel_economy ?? "" },
    { label: "Exterior", value: vehicle.exterior_color ?? "" },
    { label: "Interior", value: vehicle.interior_color ?? "" },
    { label: "Stock Number", value: vehicle.stock_number ?? "" },
    { label: "VIN", value: vehicle.vin },
  ].filter((spec) => spec.value !== "");

  return (
    <main className="store-shell" style={brandStyle}>
      <StoreTopbar dealerSlug={dealerSlug} dealership={dealership} />

      <section className="vehicle-detail">
        <VehicleCarousel imageUrls={gallery} alt={vehicleTitle} />

        <div className="store-panel vehicle-detail-panel">
          <h1 className="store-title" style={{ color: "var(--text)", fontSize: "clamp(2rem, 3vw, 3.6rem)" }}>
            {vehicleTitle}
          </h1>
          {vehicle.description ? <VehicleDescription description={vehicle.description} /> : null}

          {hasEvQuickStats ? (
            <section className="ev-quick-stats" aria-label="EV Quick Stats">
              <div className="ev-quick-stats-header">
                <p className="ev-quick-stats-kicker">EV Quick Stats</p>
              </div>
              <div className="ev-quick-stats-grid">
                {evQuickStats.map((stat) => (
                  <div key={stat.label} className="ev-quick-stat">
                    <div className="ev-quick-stat-icon-wrap">{stat.icon}</div>
                    <div className="ev-quick-stat-copy">
                      <div className="ev-quick-stat-label">{stat.label}</div>
                      <div className="ev-quick-stat-value">
                        {stat.value}
                        <span>{stat.unit}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          {specs.length > 0 ? (
            <div className="vehicle-specs">
              {specs.map((spec) => (
                <div key={spec.label} className="vehicle-spec">
                  <div className="vehicle-spec-label">{spec.label}</div>
                  <div className="vehicle-spec-value">{spec.value}</div>
                </div>
              ))}
            </div>
          ) : null}

          <div className="store-actions">
            <LeadFormLauncher label="Request Information" />
            {dealership.phone ? (
              <a
                href={getPhoneHref(dealership.phone)}
                className="store-button"
                style={{ background: "var(--brand-soft)", color: "var(--brand-strong)" }}
              >
                Call Dealer
              </a>
            ) : null}
            {vehicle.history_report_url ? (
              <a
                href={vehicle.history_report_url}
                target="_blank"
                rel="noreferrer"
                className="store-history-link"
              >
                <Image
                  src={historyProvider.logoSrc}
                  alt={historyProvider.label}
                  width={120}
                  height={33}
                  className="store-history-logo"
                />
                <span>View {historyProvider.label} Report</span>
              </a>
            ) : null}
            <Link href={inventoryReturnHref} className="store-button" style={{ background: "var(--brand-soft)", color: "var(--brand-strong)" }}>
              Back to inventory
            </Link>
          </div>

          <LeadForm
            dealerSlug={dealerSlug}
            vin={vehicle.vin}
            sourcePath={`/${dealerSlug}/inventory/${vehicle.vin}`}
          />
        </div>
      </section>
    </main>
  );
}
