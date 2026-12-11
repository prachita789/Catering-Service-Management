import { Link } from "react-router-dom";

const currency = (amount) => `₹${amount.toLocaleString("en-IN")}`;

export default function MenuSelectionSummary({
  menuIds,
  menus,
  catalogReady,
  removeDish,
  replaceMenuIds,
  clearDraft,
}) {
  if (menuIds.length === 0) return null;

  // Derive prices and availability from the fetched catalogue
  const dishesById = new Map(menus.map((dish) => [dish._id, dish]));

  const selectedDishes = catalogReady
    ? menuIds.map((id) => dishesById.get(id)).filter(Boolean)
    : [];

  const unavailableCount = catalogReady
    ? menuIds.length - selectedDishes.length
    : 0;

  const perGuest = selectedDishes.reduce((sum, dish) => sum + dish.price, 0);

  const canContinue =
    catalogReady && unavailableCount === 0 && selectedDishes.length > 0;

  const countLabel = `${menuIds.length} ${
    menuIds.length === 1 ? "dish" : "dishes"
  } selected`;

  const focusSearch = () => document.getElementById("dish-search")?.focus();

  const reviewMenu = () => {
    const heading = document.getElementById("selected-menu-heading");

    if (!heading) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    heading.focus({ preventScroll: true });

    heading.scrollIntoView({
      behavior: prefersReducedMotion ? "instant" : "smooth",
      block: "start",
    });
  };

  return (
    <>
      {/* Selected Menu Review */}
      <section
        className="page-container pb-10 sm:pb-14"
        aria-labelledby="selected-menu-heading"
      >
        <div className="surface-card card-padding">
          {/* Section Heading */}
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div>
              <p className="text-secondary text-xs uppercase tracking-widest font-semibold mb-2">
                Your selections
              </p>

              <h2
                id="selected-menu-heading"
                tabIndex={-1}
                className="section-heading scroll-mt-24"
              >
                Review your menu
              </h2>
            </div>

            <button
              type="button"
              className="btn btn-outline"
              onClick={() => {
                focusSearch();
                clearDraft();
              }}
            >
              Clear all
            </button>
          </div>

          {!catalogReady ? (
            <p role="status" className="body-text">
              Load the menu successfully to review current prices and
              availability.
            </p>
          ) : (
            <>
              {/* Unavailable Dishes Warning */}
              {unavailableCount > 0 && (
                <div className="highlight-card card-padding mb-5" role="status">
                  <p className="body-text mb-3">
                    {unavailableCount} selected{" "}
                    {unavailableCount === 1 ? "dish is" : "dishes are"} no
                    longer available. Remove unavailable selections before
                    continuing.
                  </p>

                  <button
                    type="button"
                    className="btn btn-outline"
                    onClick={() => {
                      if (selectedDishes.length === 0) {
                        focusSearch();
                      }

                      replaceMenuIds(selectedDishes.map((dish) => dish._id));
                    }}
                  >
                    Remove unavailable dishes
                  </button>
                </div>
              )}

              {/* Selected Dish List */}
              <ul className="divide-y divide-outline">
                {selectedDishes.map((dish) => (
                  <li
                    key={dish._id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-ink">{dish.title}</p>

                      <p className="muted-text">
                        {currency(dish.price)} / guest
                      </p>
                    </div>

                    <button
                      type="button"
                      className="btn btn-outline"
                      aria-label={`Remove ${dish.title}`}
                      onClick={() => {
                        if (menuIds.length === 1) {
                          focusSearch();
                        }

                        removeDish(dish._id);
                      }}
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>

              {/* Price Summary */}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-t border-outline pt-5 mt-3">
                <div>
                  <p className="muted-text">
                    Estimated price for available selections
                  </p>

                  <p className="text-primary text-2xl font-semibold tabular-nums">
                    {currency(perGuest)}

                    <span className="text-sm font-normal text-muted">
                      {" "}
                      / guest
                    </span>
                  </p>

                  <p className="muted-text mt-1">
                    Your booking total depends on the guest count and current
                    dish prices.
                  </p>
                </div>

                {canContinue ? (
                  <Link to="/booking" className="btn btn-primary shrink-0">
                    Continue to booking
                    <span aria-hidden="true">→</span>
                  </Link>
                ) : (
                  <button
                    type="button"
                    className="btn btn-primary shrink-0"
                    disabled
                  >
                    Continue to booking
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </section>

      {/* Sticky Selection Summary */}
      <div className="sticky bottom-0 z-30 bg-surface border-t border-outline shadow-[0_-4px_16px_rgba(56,47,41,0.08)]">
        <div className="page-container py-3 flex flex-wrap items-center justify-between gap-3">
          <div role="status" className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-ink">{countLabel}</p>

            <p className="text-lg font-semibold text-primary tabular-nums">
              {!catalogReady ? (
                <span className="text-sm text-muted">
                  Menu prices unavailable
                </span>
              ) : unavailableCount > 0 ? (
                <span className="text-sm text-muted">
                  Review unavailable dishes
                </span>
              ) : (
                <>
                  {currency(perGuest)}
                  <span className="text-sm font-normal text-muted">
                    {" "}
                    / guest
                  </span>
                </>
              )}
            </p>
          </div>

          <button
            type="button"
            className="btn btn-primary shrink-0"
            onClick={reviewMenu}
          >
            Review menu
            <span aria-hidden="true">→</span>
          </button>
        </div>
      </div>
    </>
  );
}
