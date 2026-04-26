import Image from "next/image";
import Link from "next/link";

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
};

export default async function VehicleDetailPage({ params }: VehicleDetailPageProps) {
  const { dealerSlug, vin } = await params;
  const dealership = await getDealershipBySlug(dealerSlug);
  const vehicle = await getDealerVehicleByVin(dealership.id, vin);
  const gallery = Array.isArray(vehicle.images) ? vehicle.images : [];
  const brandStyle = getBrandThemeStyle(dealership);
  const historyProvider = getHistoryProviderAsset(vehicle.history_provider_id);
  const vehicleTitle = `${vehicle.year} ${vehicle.make} ${vehicle.model}`;

  const specs = [
    { label: "Price", value: formatCurrency(vehicle.price) },
    { label: "Mileage", value: formatMileage(vehicle.mileage) },
    { label: "History", value: formatVehicleHistorySummary(vehicle) },
    { label: "Trim", value: vehicle.trim },
    { label: "Engine", value: vehicle.engine },
    { label: "Horsepower", value: vehicle.horsepower },
    { label: "Transmission", value: vehicle.transmission },
    { label: "Drivetrain", value: vehicle.drivetrain },
    { label: "Fuel Economy", value: vehicle.fuel_economy },
    { label: "Exterior", value: vehicle.exterior_color },
    { label: "Interior", value: vehicle.interior_color },
    { label: "Stock Number", value: vehicle.stock_number },
    { label: "VIN", value: vehicle.vin },
  ].filter((spec) => spec.value !== null && spec.value !== undefined && spec.value !== "");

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
            <Link href={`/${dealerSlug}/inventory`} className="store-button" style={{ background: "var(--brand-soft)", color: "var(--brand-strong)" }}>
              More inventory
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
