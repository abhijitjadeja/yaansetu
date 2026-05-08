import Image from "next/image";
import Link from "next/link";

import {
  formatBatteryCapacity,
  formatBatteryHealth,
  formatCurrency,
  formatEfficiencyLabel,
  formatEvRange,
  formatVehicleHistorySummary,
  formatMileage,
  formatWeeklyHours,
  getAddressMapHref,
  getBrandThemeStyle,
  getDealershipBySlug,
  getDealerInventoryCount,
  getDealerFeaturedInventory,
  getPhoneHref,
  getVehicleCardImage,
  isElectricVehicle,
} from "../storefront-data";

type DealerHomePageProps = {
  params: Promise<{
    dealerSlug: string;
  }>;
};

export default async function DealerHomePage({ params }: DealerHomePageProps) {
  const { dealerSlug } = await params;
  const dealership = await getDealershipBySlug(dealerSlug);
  const [inventoryCount, featured] = await Promise.all([
    getDealerInventoryCount(dealership.id),
    getDealerFeaturedInventory(dealership.id),
  ]);
  const brandStyle = getBrandThemeStyle(dealership);
  const storeInformation = dealership.business_settings.store_information.trim();
  const aboutCopy = storeInformation
    ? storeInformation
    : "Current inventory, contact details, and trusted dealership information in one place.";
  const weeklyHours = formatWeeklyHours(dealership.business_settings.hours);

  return (
    <main className="store-shell" style={brandStyle}>
      <section className="store-hero">
        <div className="store-panel store-panel--hero">
          <div className="store-hero-layout">
            <div className="store-hero-main">
              {dealership.logo_url ? (
                <div className="store-hero-logo-banner">
                  <Image
                    src={dealership.logo_url}
                    alt={`${dealership.name} logo`}
                    width={1200}
                    height={400}
                    className="store-hero-logo-banner-image"
                    loading="eager"
                  />
                </div>
              ) : null}
              <h1 className="store-title">{dealership.name}</h1>
              <p className="store-copy store-copy--lead">
                {dealership.business_settings.tagline || "Quality vehicles. Great prices. No hassle."}
              </p>
              <div className="store-actions">
                <Link href={`/${dealerSlug}/inventory`} className="store-button store-button--solid">
                  Browse Inventory ({inventoryCount})
                </Link>
                <Link href="#featured" className="store-button store-button--secondary">
                  Featured Vehicles
                </Link>
              </div>
            </div>

            <div className="store-hero-side">
              <div className="store-hero-info-card">
                <p className="store-kicker store-kicker--hero">About</p>
                <p className="store-copy store-copy--about">{aboutCopy}</p>
              </div>
              {(dealership.address || dealership.phone) ? (
                <div className="store-hero-info-card">
                  <p className="store-kicker store-kicker--hero">Contact</p>
                  <div className="store-hero-contact-list">
                    {dealership.phone ? (
                      <a href={getPhoneHref(dealership.phone)} className="store-hero-contact-link">
                        {dealership.phone}
                      </a>
                    ) : null}
                    {dealership.address ? (
                      <a
                        href={getAddressMapHref(dealership.address)}
                        target="_blank"
                        rel="noreferrer"
                        className="store-hero-contact-link store-hero-contact-link--secondary"
                      >
                        {dealership.address}
                      </a>
                    ) : null}
                  </div>
                </div>
              ) : null}
              {weeklyHours.length > 0 ? (
                <div className="store-hero-info-card store-hero-info-card--hours">
                  <p className="store-kicker store-kicker--hero">Hours</p>
                  <div className="store-hours-list">
                    {weeklyHours.map((entry) => (
                      <div key={entry.label} className="store-hours-row">
                        <span className="store-hours-label">{entry.label}</span>
                        <span className="store-hours-value">{entry.value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </section>

      <section id="featured" className="store-section">
        <div className="store-section-header">
          <div>
            <h2 className="store-section-title">Featured Inventory</h2>
          </div>
        </div>

        {featured.length > 0 ? (
          <div className="store-grid">
            {featured.map((vehicle, index) => {
              const vehicleHref = `/${dealerSlug}/inventory/${encodeURIComponent(vehicle.vin)}`;
              const imageUrl = getVehicleCardImage(vehicle.images?.[0]);
              const vehicleSubtitle = [vehicle.trim, vehicle.transmission].filter(Boolean).join(" ");
              const vehicleTitle = `${vehicle.year} ${vehicle.make} ${vehicle.model}`;
              const isEvCard = isElectricVehicle(vehicle);
              const featuredFacts = [
                vehicle.mileage !== null ? formatMileage(vehicle.mileage) : null,
                formatVehicleHistorySummary(vehicle) || null,
                isEvCard
                  ? formatEvRange(vehicle.ev_range_miles) ?? formatEfficiencyLabel(vehicle.fuel_economy)
                  : formatEfficiencyLabel(vehicle.fuel_economy),
                isEvCard ? formatBatteryHealth(vehicle.battery_health_percent) : null,
                vehicle.drivetrain,
              ].filter(Boolean);
              const featuredHighlights = [
                isEvCard ? formatBatteryCapacity(vehicle.battery_capacity_kwh) : vehicle.engine,
                isEvCard && vehicle.fuel_economy ? `${vehicle.fuel_economy} MPGe` : null,
                vehicle.exterior_color,
                vehicle.history_provider_id ? "History report available" : null,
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
                          loading={index === 0 ? "eager" : undefined}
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
                        <h3 className="vehicle-title">
                          <Link href={vehicleHref} className="vehicle-title-link">
                            {vehicleTitle}
                          </Link>
                        </h3>
                        {vehicleSubtitle ? (
                          <p className="vehicle-listing-subtitle">{vehicleSubtitle}</p>
                        ) : null}
                      </div>
                      <div className="vehicle-listing-priceblock">
                        <div className="vehicle-price">{formatCurrency(vehicle.price)}</div>
                      </div>
                    </div>
                    {featuredFacts.length > 0 ? (
                      <div className="vehicle-fact-list">
                        {featuredFacts.map((value) => (
                          <div key={value} className="vehicle-fact-item">
                            <span className="vehicle-fact-bullet" aria-hidden="true" />
                            <span>{value}</span>
                          </div>
                        ))}
                      </div>
                    ) : null}
                    {featuredHighlights.length > 0 ? (
                      <div className="vehicle-chip-row vehicle-chip-row--soft">
                        {featuredHighlights.map((value) => (
                          <span key={value} className="vehicle-chip vehicle-chip--soft">
                            {value}
                          </span>
                        ))}
                      </div>
                    ) : null}
                    <Link href={vehicleHref} className="store-button store-button--accent vehicle-link">
                      View vehicle
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="store-empty">
            Inventory will appear here as soon as {dealership.name} publishes vehicles.
          </div>
        )}
      </section>
    </main>
  );
}
