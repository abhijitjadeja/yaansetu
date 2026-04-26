export default function StorefrontIndexPage() {
  return (
    <main className="store-shell">
      <div className="store-topbar">
        <div className="store-badge">
          <span className="store-brandmark">Y</span>
          Path-Based Dealer Storefront
        </div>
      </div>

      <section className="store-hero">
        <div className="store-panel store-panel--hero">
          <p className="store-kicker">Yaansetu Storefront</p>
          <h1 className="store-title">Every dealer gets their own public showroom.</h1>
          <p className="store-copy">
            This storefront is now route-driven by dealership slug. Visit a dealer path such as
            <strong> /your-dealer-slug</strong> to see their live inventory and vehicle detail
            pages.
          </p>
        </div>

        <div className="store-panel store-summary">
          <div className="store-summary-card">
            <p className="store-summary-label">Live Routing</p>
            <p className="store-summary-value">`/[dealerSlug]`</p>
          </div>
          <div className="store-summary-card">
            <p className="store-summary-label">Inventory Page</p>
            <p className="store-summary-value">`/[dealerSlug]/inventory`</p>
          </div>
          <div className="store-summary-card">
            <p className="store-summary-label">Vehicle Detail</p>
            <p className="store-summary-value">`/[dealerSlug]/inventory/[vin]`</p>
          </div>
        </div>
      </section>
    </main>
  );
}
