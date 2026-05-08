import Link from "next/link";

import {
  formatBatteryCapacity,
  formatBatteryHealth,
  formatCurrency,
  getDealerInventoryFacets,
  formatEfficiencyLabel,
  formatEvRange,
  formatVehicleHistorySummary,
  formatMileage,
  getBrandThemeStyle,
  getDealershipBySlug,
  getDealerInventory,
  getVehicleCardImage,
  inventoryPageSize,
  isElectricVehicle,
  normalizeInventoryEvOnly,
  normalizeInventoryMake,
  normalizeInventoryMaxPrice,
  normalizeInventoryPage,
  normalizeInventoryQuery,
  normalizeInventorySort,
} from "../../storefront-data";
import { StoreTopbar } from "../store-topbar";
import Image from "next/image";

type DealerInventoryPageProps = {
  params: Promise<{
    dealerSlug: string;
  }>;
  searchParams: Promise<{
    q?: string;
    make?: string;
    maxPrice?: string;
    ev?: string;
    sort?: string;
    page?: string;
  }>;
};

export default async function DealerInventoryPage({
  params,
  searchParams,
}: DealerInventoryPageProps) {
  const { dealerSlug } = await params;
  const { sort, page, q, make, maxPrice, ev } = await searchParams;
  const activeSort = normalizeInventorySort(sort);
  const currentPage = normalizeInventoryPage(page);
  const activeQuery = normalizeInventoryQuery(q);
  const activeMake = normalizeInventoryMake(make);
  const activeMaxPrice = normalizeInventoryMaxPrice(maxPrice);
  const activeEvOnly = normalizeInventoryEvOnly(ev);
  const dealership = await getDealershipBySlug(dealerSlug);
  const [inventoryResult, inventoryFacets] = await Promise.all([
    getDealerInventory(dealership.id, activeSort, currentPage, {
      query: activeQuery,
      make: activeMake,
      maxPrice: activeMaxPrice,
      evOnly: activeEvOnly,
    }),
    getDealerInventoryFacets(dealership.id),
  ]);
  const { vehicles: inventory, totalCount } = inventoryResult;
  const brandStyle = getBrandThemeStyle(dealership);
  const totalPages = Math.max(1, Math.ceil(totalCount / inventoryPageSize));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const pageStart = totalCount === 0 ? 0 : (safeCurrentPage - 1) * inventoryPageSize + 1;
  const pageEnd = totalCount === 0 ? 0 : Math.min(pageStart + inventory.length - 1, totalCount);
  const hasPreviousPage = safeCurrentPage > 1;
  const hasNextPage = safeCurrentPage < totalPages;
  const hasActiveFilters = Boolean(
    activeQuery || activeMake || activeMaxPrice !== null || activeEvOnly || activeSort !== "newest",
  );
  const buildInventoryHref = (nextPage: number) => {
    const params = new URLSearchParams();
    if (activeQuery) {
      params.set("q", activeQuery);
    }
    if (activeMake) {
      params.set("make", activeMake);
    }
    if (activeMaxPrice !== null) {
      params.set("maxPrice", String(activeMaxPrice));
    }
    if (activeEvOnly) {
      params.set("ev", "1");
    }
    if (activeSort !== "newest") {
      params.set("sort", activeSort);
    }
    if (nextPage > 1) {
      params.set("page", String(nextPage));
    }
    const serialized = params.toString();
    return serialized ? `/${dealerSlug}/inventory?${serialized}` : `/${dealerSlug}/inventory`;
  };
  const currentInventoryHref = buildInventoryHref(safeCurrentPage);

  return (
    <main className="store-shell" style={brandStyle}>
      <StoreTopbar dealerSlug={dealerSlug} dealership={dealership} />

      <section className="store-section">
        <div className="store-section-header">
          <div>
            <p className="store-section-copy">
              Showing {pageStart}-{pageEnd} of {totalCount}{" "}
              {totalCount === 1 ? "listing" : "listings"}
            </p>
          </div>
        </div>

        <details className="store-inventory-disclosure" open={hasActiveFilters}>
          <summary className="store-inventory-disclosure-summary">
            <span>Filter &amp; sort</span>
            {hasActiveFilters ? (
              <span className="store-inventory-disclosure-state">Active</span>
            ) : null}
          </summary>

          <form className="store-inventory-filters">
            <div className="store-inventory-filter-group store-inventory-filter-group--search">
              <label className="store-sort-label" htmlFor="inventory-query">
                Search
              </label>
              <input
                id="inventory-query"
                name="q"
                defaultValue={activeQuery}
                placeholder="Search make, model, VIN, trim"
                className="store-inventory-input"
              />
            </div>

            <div className="store-inventory-filter-group">
              <label className="store-sort-label" htmlFor="inventory-make">
                Make
              </label>
              <select
                id="inventory-make"
                name="make"
                defaultValue={activeMake}
                className="store-sort-select"
              >
                <option value="">All makes</option>
                {inventoryFacets.makes.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </div>

            <div className="store-inventory-filter-group">
              <label className="store-sort-label" htmlFor="inventory-max-price">
                Max price
              </label>
              <input
                id="inventory-max-price"
                name="maxPrice"
                type="number"
                min="0"
                step="1000"
                defaultValue={activeMaxPrice ?? ""}
                placeholder="Any price"
                className="store-inventory-input"
              />
            </div>

            <div className="store-inventory-filter-group">
              <label className="store-sort-label" htmlFor="inventory-sort">
                Sort
              </label>
              <select
                id="inventory-sort"
                name="sort"
                defaultValue={activeSort}
                className="store-sort-select"
              >
                <option value="newest">Newest arrivals</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="year_desc">Year: Newest First</option>
                <option value="mileage_asc">Mileage: Low to High</option>
              </select>
            </div>

            <label className="store-inventory-toggle">
              <input
                type="checkbox"
                name="ev"
                value="1"
                defaultChecked={activeEvOnly}
              />
              <span>Electric only</span>
            </label>

            <div className="store-inventory-filter-actions">
              <button type="submit" className="store-button store-button--accent">
                Apply
              </button>
              {hasActiveFilters ? (
                <Link href={`/${dealerSlug}/inventory`} className="store-button store-button--ghost">
                  Reset
                </Link>
              ) : null}
            </div>
          </form>
        </details>

        {inventory.length > 0 ? (
          <div className="store-grid">
            {inventory.map((vehicle, index) => {
              const vehicleAnchorId = `vehicle-${vehicle.id}`;
              const returnTo = `${currentInventoryHref}#${vehicleAnchorId}`;
              const detailParams = new URLSearchParams();
              detailParams.set("returnTo", returnTo);
              const vehicleHref = `/${dealerSlug}/inventory/${encodeURIComponent(vehicle.vin)}?${detailParams.toString()}`;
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
                  id={vehicleAnchorId}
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
            {hasActiveFilters
              ? "No vehicles matched the current filters."
              : "No active inventory is published for this dealership yet."}
          </div>
        )}

        {totalCount > inventoryPageSize ? (
          <div className="store-pagination">
            {hasPreviousPage ? (
              <Link
                href={buildInventoryHref(safeCurrentPage - 1)}
                className="store-button store-button--accent store-pagination-link"
              >
                Previous
              </Link>
            ) : (
              <span className="store-pagination-spacer" aria-hidden="true" />
            )}
            <p className="store-pagination-copy">
              Page {safeCurrentPage} of {totalPages}
            </p>
            {hasNextPage ? (
              <Link
                href={buildInventoryHref(safeCurrentPage + 1)}
                className="store-button store-button--accent store-pagination-link"
              >
                Next
              </Link>
            ) : (
              <span className="store-pagination-spacer" aria-hidden="true" />
            )}
          </div>
        ) : null}
      </section>
    </main>
  );
}
