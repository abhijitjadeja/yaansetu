import Link from "next/link";

import {
  formatBatteryCapacity,
  formatBatteryHealth,
  formatCurrency,
  formatEfficiencyLabel,
  formatEvRange,
  formatVehicleHistorySummary,
  formatMileage,
  getBrandThemeStyle,
  getDealershipBySlug,
  getDealerInventory,
  getVehicleCardImage,
  isElectricVehicle,
} from "../../storefront-data";
import { StoreTopbar } from "../store-topbar";
import Image from "next/image";

type DealerInventoryPageProps = {
  params: Promise<{
    dealerSlug: string;
  }>;
};

export default async function DealerInventoryPage({
  params,
}: DealerInventoryPageProps) {
  const { dealerSlug } = await params;
  const dealership = await getDealershipBySlug(dealerSlug);
  const inventory = await getDealerInventory(dealership.id);
  const brandStyle = getBrandThemeStyle(dealership);

  return (
    <main className="store-shell" style={brandStyle}>
      <StoreTopbar dealerSlug={dealerSlug} dealership={dealership} />

      <section className="store-section">
        <div className="store-section-header">
          <div>
            <p className="store-section-copy">
              {inventory.length} {inventory.length === 1 ? "listing" : "listings"}
            </p>
          </div>
        </div>

        {inventory.length > 0 ? (
          <div className="store-grid">
            {inventory.map((vehicle) => {
              const vehicleHref = `/${dealerSlug}/inventory/${encodeURIComponent(vehicle.vin)}`;
              const imageUrl = getVehicleCardImage(vehicle.images?.[0]);
              const vehicleSubtitle = [vehicle.trim, vehicle.transmission].filter(Boolean).join(" ");
              const vehicleTitle = `${vehicle.year} ${vehicle.make} ${vehicle.model}`;
              const isEvCard = isElectricVehicle(vehicle);
              const vehicleFacts = [
                vehicle.mileage !== null ? formatMileage(vehicle.mileage) : null,
                formatVehicleHistorySummary(vehicle) || null,
                isEvCard
                  ? formatEvRange(vehicle.ev_range_miles) ?? formatEfficiencyLabel(vehicle.fuel_economy)
                  : formatEfficiencyLabel(vehicle.fuel_economy),
                isEvCard ? formatBatteryHealth(vehicle.battery_health_percent) : null,
                vehicle.drivetrain,
                vehicle.exterior_color,
              ].filter(Boolean);
              const vehicleHighlights = [
                isEvCard ? formatBatteryCapacity(vehicle.battery_capacity_kwh) : vehicle.engine,
                isEvCard && vehicle.fuel_economy ? `${vehicle.fuel_economy} MPGe` : null,
                vehicle.interior_color ? `${vehicle.interior_color} interior` : null,
                vehicle.history_provider_id ? "History report available" : null,
                vehicle.status === "pending" ? "Pending sale" : null,
              ].filter(Boolean);

              return (
                <article
                  key={vehicle.id}
                  className={`vehicle-card vehicle-card--listing ${isEvCard ? "vehicle-card--ev" : ""}`}
                >
                  <div className="vehicle-card-media">
                    {imageUrl ? (
                      <Link href={vehicleHref} aria-label={`View ${vehicle.year} ${vehicle.make} ${vehicle.model}`}>
                        <Image
                          src={imageUrl}
                          alt={`${vehicle.year} ${vehicle.make} ${vehicle.model}`}
                          width={960}
                          height={720}
                          className="vehicle-card-image"
                        />
                      </Link>
                    ) : null}
                  </div>
                  <div className="vehicle-card-body">
                    <div className="vehicle-listing-header">
                      <div className="vehicle-listing-titleblock">
                        {isEvCard ? (
                          <div className="vehicle-badge-row">
                            <span className="vehicle-badge vehicle-badge--ev">Electric Vehicle</span>
                          </div>
                        ) : null}
                        <h2 className="vehicle-title">
                          <Link href={vehicleHref} className="vehicle-title-link">
                            {vehicleTitle}
                          </Link>
                        </h2>
                        {vehicleSubtitle ? (
                          <p className="vehicle-listing-subtitle">{vehicleSubtitle}</p>
                        ) : null}
                      </div>
                      <div className="vehicle-listing-priceblock">
                        <div className="vehicle-price">{formatCurrency(vehicle.price)}</div>
                        {vehicle.status === "pending" ? (
                          <p className="vehicle-listing-price-note">Pending</p>
                        ) : null}
                      </div>
                    </div>
                    {vehicleFacts.length > 0 ? (
                      <div className="vehicle-fact-list">
                        {vehicleFacts.map((value) => (
                          <div key={value} className="vehicle-fact-item">
                            <span className="vehicle-fact-bullet" aria-hidden="true" />
                            <span>{value}</span>
                          </div>
                        ))}
                      </div>
                    ) : null}
                    {vehicleHighlights.length > 0 ? (
                      <div className="vehicle-chip-row vehicle-chip-row--soft">
                        {vehicleHighlights.map((value) => (
                          <span key={value} className="vehicle-chip vehicle-chip--soft">
                            {value}
                          </span>
                        ))}
                      </div>
                    ) : null}
                    <Link href={vehicleHref} className="store-button store-button--accent vehicle-link">
                      View details
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="store-empty">
            No active inventory is published for this dealership yet.
          </div>
        )}
      </section>
    </main>
  );
}
