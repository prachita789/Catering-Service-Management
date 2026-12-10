import React, {
  useEffect,
  useState,
  useMemo,
  useCallback,
} from "react";

import api from "../api/axios";

import {
  Search,
  ChevronLeft,
  ChevronRight,
  UtensilsCrossed,
  X,
  Tag,
  WifiOff,
  RefreshCw,
} from "lucide-react";

import { useMenuDraft } from "../context/MenuDraftContext";
import DishImage from "../components/DishImage";
import MenuSelectionSummary from "../components/MenuSelectionSummary";

const ITEMS_PER_PAGE = 6;

// ── Select Dish Button ─────────────────────────

function SelectDishButton({ dish, selected, onToggle }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      aria-label={`Select ${dish.title}`}
      onClick={() => onToggle(dish._id)}
      className={`btn w-full ${
        selected ? "btn-secondary" : "btn-primary"
      }`}
    >
      <span aria-hidden="true">
        {selected ? "✓" : "+"}
      </span>

      {selected ? "Selected" : "Select dish"}
    </button>
  );
}

// ── Dish Detail Modal ─────────────────────────

function DishModal({
  dish,
  similar,
  onClose,
  onViewDish,
  canSelect,
  selected,
  onToggle,
}) {
  const dialogRef = React.useRef(null);
  const closeButtonRef = React.useRef(null);

  // Open modal and restore focus when closed
  useEffect(() => {
    const dialog = dialogRef.current;
    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;

    dialog.showModal();
    document.body.style.overflow = "hidden";

    return () => {
      dialog.close();
      document.body.style.overflow = previousOverflow;

      if (
        previousFocus instanceof HTMLElement &&
        previousFocus.isConnected
      ) {
        previousFocus.focus({ preventScroll: true });
      }
    };
  }, []);

  // Reset scroll and focus when viewing another dish
  useEffect(() => {
    dialogRef.current.scrollTop = 0;
    closeButtonRef.current?.focus({
      preventScroll: true,
    });
  }, [dish._id]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="dish-modal-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 m-auto w-[92vw] max-w-4xl max-h-[90dvh] overflow-y-auto rounded-2xl bg-surface text-ink p-0 shadow-xl backdrop:bg-black/60 backdrop:backdrop-blur-sm"
    >
      <div>
        {/* Modal Header */}
        <div className="sticky top-0 z-10 bg-surface border-b border-outline flex items-center justify-between px-5 sm:px-6 py-3">
          <p className="text-secondary text-xs uppercase tracking-widest font-semibold">
            Dish Details
          </p>

          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Close dish details"
            className="w-11 h-11 flex items-center justify-center rounded-full bg-secondary-light text-ink hover:bg-primary hover:text-white transition-colors motion-reduce:transition-none"
          >
            <X
              className="w-5 h-5"
              aria-hidden="true"
            />
          </button>
        </div>

        {/* Main Dish Details */}
        <div className="p-5 sm:p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8 items-center">
            {/* Dish Image */}
            <div className="aspect-3/2 rounded-xl overflow-hidden bg-secondary-light">
              <DishImage
                src={dish.image}
                alt={dish.title}
                className="w-full h-full object-contain"
              />
            </div>

            {/* Dish Information */}
            <div className="min-w-0">
              <div className="inline-flex items-center gap-1.5 bg-secondary-light text-secondary rounded-full px-3 py-1.5 text-xs font-semibold mb-4">
                <Tag
                  className="w-3.5 h-3.5"
                  aria-hidden="true"
                />

                {dish.category}
              </div>

              <h2
                id="dish-modal-title"
                className="font-heading text-2xl sm:text-3xl font-semibold text-ink mb-3"
              >
                {dish.title}
              </h2>

              <p className="text-primary text-2xl font-semibold mb-4">
                ₹{dish.price.toLocaleString("en-IN")}

                <span className="text-sm font-normal text-muted">
                  {" "}/ guest
                </span>
              </p>

              <p className="body-text text-muted mb-6">
                {dish.description ||
                  "Description unavailable."}
              </p>

              {canSelect && (
                <SelectDishButton
                  dish={dish}
                  selected={selected}
                  onToggle={onToggle}
                />
              )}
            </div>
          </div>

          {/* Similar Dishes */}
          {similar.length > 0 && (
            <section className="mt-6 pt-6 border-t border-outline">
              <h3 className="font-heading text-xl font-semibold text-ink mb-4">
                You May Also Like
              </h3>

              <div className="flex gap-3 sm:gap-4 overflow-x-auto p-1 pb-3">
                {similar.map((s) => (
                  <button
                    key={s._id}
                    type="button"
                    onClick={() => onViewDish(s)}
                    aria-label={`View details for ${s.title}`}
                    className="shrink-0 w-36 sm:w-40 text-left group surface-card overflow-hidden hover:border-primary transition-colors motion-reduce:transition-none"
                  >
                    <DishImage
                      src={s.image}
                      alt={s.title}
                      className="w-full h-24 object-cover"
                    />

                    <div className="p-3">
                      <p className="text-xs font-semibold text-ink line-clamp-2 group-hover:text-primary">
                        {s.title}
                      </p>

                      <p className="text-sm text-primary font-semibold mt-2">
                        ₹{s.price.toLocaleString("en-IN")}

                        <span className="text-xs font-normal text-muted">
                          {" "}/ guest
                        </span>
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </dialog>
  );
}

// ── Loading Skeleton ─────────────────────────

function SkeletonCard() {
  return (
    <div
      className="surface-card overflow-hidden animate-pulse motion-reduce:animate-none"
      aria-hidden="true"
    >
      <div className="aspect-4/3 bg-secondary-light" />

      <div className="card-padding space-y-4">
        <div className="h-3 w-20 bg-secondary-light rounded" />

        <div className="h-5 w-3/4 bg-outline rounded" />

        <div className="h-3 w-full bg-outline rounded" />

        <div className="h-3 w-2/3 bg-outline rounded" />

        <div className="h-6 w-16 bg-primary-light rounded" />

        <div className="h-11 w-full bg-primary-light rounded-lg" />
      </div>
    </div>
  );
}

// ── Menu Page ─────────────────────────

const Menu = () => {
  const {
    menuIds,
    canSelect,
    toggleDish,
    removeDish,
    replaceMenuIds,
    clearDraft,
  } = useMenuDraft();

  // Catalogue state
  const [menus, setMenus] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [retry, setRetry] = useState(0);

  // Search, filters and pagination
  const [activeCategory, setActiveCategory] =
    useState("All");

  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  // Dish details modal
  const [selectedDish, setSelectedDish] =
    useState(null);

  // Dynamic categories
  const categories = useMemo(() => {
    const uniqueCategories = [
      ...new Set(
        menus
          .map((dish) => dish.category?.trim())
          .filter(Boolean)
      ),
    ];

    return ["All", ...uniqueCategories.sort()];
  }, [menus]);

  // Similar dishes
  const similarDishes = useMemo(() => {
    if (!selectedDish) return [];

    return menus
      .filter(
        (dish) =>
          dish.category === selectedDish.category &&
          dish._id !== selectedDish._id
      )
      .slice(0, 5);
  }, [selectedDish, menus]);

  const openDish = useCallback((dish) => {
    setSelectedDish(dish);
  }, []);

  const closeDish = useCallback(() => {
    setSelectedDish(null);
  }, []);

  // Fetch available dishes
  useEffect(() => {
    const controller = new AbortController();

    const fetchMenus = async () => {
      try {
        setLoading(true);
        setError(null);

        const response = await api.get("/menus", {
          params: {
            available: true,
          },
          signal: controller.signal,
        });

        if (!Array.isArray(response.data)) {
          throw new Error("Invalid menu response");
        }

        if (!controller.signal.aborted) {
          setMenus(response.data);
          setCurrentPage(1);
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          console.error(
            "Error fetching menus:",
            err
          );

          setError(
            "Something went wrong while loading our dishes. Please try again."
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchMenus();

    return () => controller.abort();
  }, [retry]);

  // Reset page when search or category changes
  useEffect(() => {
    setCurrentPage(1);
  }, [activeCategory, searchQuery]);

  // Search and category filtering
  const filtered = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return menus.filter((dish) => {
      const matchesCategory =
        activeCategory === "All" ||
        dish.category?.trim() === activeCategory;

      const matchesSearch =
        !query ||
        dish.title?.toLowerCase().includes(query) ||
        dish.description
          ?.toLowerCase()
          .includes(query);

      return matchesCategory && matchesSearch;
    });
  }, [menus, activeCategory, searchQuery]);

  // Pagination
  const totalPages = Math.ceil(
    filtered.length / ITEMS_PER_PAGE
  );

  const paginated = filtered.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  const goToPage = (page) => {
    if (
      page < 1 ||
      page > totalPages ||
      page === currentPage
    ) {
      return;
    }

    setCurrentPage(page);

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    document
      .getElementById("menu-section")
      ?.scrollIntoView({
        behavior: prefersReducedMotion
          ? "instant"
          : "smooth",
        block: "start",
      });
  };

  return (
    <div className="bg-canvas min-h-screen text-ink">
      {/* ── Catalogue Header ── */}

      <section className="border-b border-outline">
        <div className="page-container py-8 sm:py-10">
          <p className="text-secondary text-xs uppercase tracking-widest font-semibold mb-3">
            Curate your celebration
          </p>

          <h1 className="page-heading mb-3">
            Explore our menu.
          </h1>

          <p className="body-text text-muted max-w-2xl">
            {canSelect
              ? "Discover dishes and build a menu for your occasion."
              : "Discover dishes for your next occasion."}
          </p>
        </div>
      </section>

      {/* ── Search and Category Filters ── */}

      <section
        id="menu-section"
        className="page-container pt-6 sm:pt-8 scroll-mt-20"
      >
        {/* Search Bar */}
        <div className="relative max-w-xl mb-5">
          <label
            htmlFor="dish-search"
            className="sr-only"
          >
            Search dishes
          </label>

          <Search
            className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-secondary pointer-events-none"
            aria-hidden="true"
          />

          <input
            id="dish-search"
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Search dishes..."
            className="form-input pl-12 pr-12"
          />

          {searchQuery && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setCurrentPage(1);
              }}
              aria-label="Clear search"
              className="absolute right-1 top-1/2 -translate-y-1/2 min-h-11 min-w-11 inline-flex items-center justify-center text-muted hover:text-primary"
            >
              <X
                className="w-5 h-5"
                aria-hidden="true"
              />
            </button>
          )}
        </div>

        {/* Dynamic Categories */}
        <div
          role="group"
          aria-label="Filter dishes by category"
          className="flex flex-wrap gap-2 mb-5"
        >
          {categories.map((category) => (
            <button
              key={category}
              type="button"
              onClick={() => {
                setActiveCategory(category);
                setCurrentPage(1);
              }}
              aria-pressed={
                activeCategory === category
              }
              className={`btn border ${
                activeCategory === category
                  ? "bg-primary text-white border-primary"
                  : "bg-surface text-ink border-outline hover:border-secondary hover:bg-secondary-light"
              }`}
            >
              {category}
            </button>
          ))}
        </div>

        {/* Results Count */}
        {!loading && !error && (
          <p
            role="status"
            className="text-sm text-muted border-t border-outline pt-4"
          >
            {filtered.length === 0
              ? "No matching dishes found"
              : `Showing ${
                  (currentPage - 1) *
                    ITEMS_PER_PAGE +
                  1
                }–${Math.min(
                  currentPage * ITEMS_PER_PAGE,
                  filtered.length
                )} of ${filtered.length} dishes`}
          </p>
        )}
      </section>

      {/* ── Menu Grid ── */}

      <section
        className="page-container pt-5 pb-10 sm:pb-14"
        aria-labelledby="dishes-heading"
      >
        <h2
          id="dishes-heading"
          className="sr-only"
        >
          {activeCategory === "All"
            ? "Available dishes"
            : activeCategory}
        </h2>

        {/* Loading State */}
        {loading && (
          <div role="status">
            <span className="sr-only">
              Loading menu dishes...
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {Array.from({
                length: ITEMS_PER_PAGE,
              }).map((_, i) => (
                <SkeletonCard key={i} />
              ))}
            </div>
          </div>
        )}

        {/* Error State */}
        {!loading && error && (
          <div className="text-center py-16 md:py-20 px-5">
            <div className="w-20 h-20 bg-secondary-light rounded-full flex items-center justify-center mx-auto mb-6">
              <WifiOff
                className="w-9 h-9 text-secondary"
                strokeWidth={1.5}
                aria-hidden="true"
              />
            </div>

            <h3 className="section-heading mb-3">
              Unable to Load Menu
            </h3>

            <p
              role="alert"
              className="body-text text-muted max-w-md mx-auto mb-6"
            >
              {error}
            </p>

            <button
              type="button"
              onClick={() =>
                setRetry((prev) => prev + 1)
              }
              className="btn btn-primary"
            >
              <RefreshCw
                className="w-4 h-4"
                aria-hidden="true"
              />

              Try Again
            </button>
          </div>
        )}

        {/* Empty State */}
        {!loading &&
          !error &&
          filtered.length === 0 && (
            <div className="text-center py-16 md:py-20 px-5">
              <div className="w-20 h-20 bg-secondary-light rounded-full flex items-center justify-center mx-auto mb-6">
                <UtensilsCrossed
                  className="w-9 h-9 text-secondary"
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
              </div>

              <h3 className="section-heading mb-3">
                No Dishes Found
              </h3>

              <p className="body-text text-muted max-w-md mx-auto mb-6">
                {menus.length === 0
                  ? "Our menu is currently unavailable."
                  : "Try a different search term or explore another category."}
              </p>

              {menus.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setActiveCategory("All");
                    setSearchQuery("");
                    setCurrentPage(1);
                  }}
                  className="btn btn-outline"
                >
                  Clear Filters
                </button>
              )}
            </div>
          )}

        {/* Dish Cards */}
        {!loading &&
          !error &&
          paginated.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {paginated.map((dish) => (
                <article
                  key={dish._id}
                  className={`surface-card flex flex-col overflow-hidden ${
                    canSelect &&
                    menuIds.includes(dish._id)
                      ? "ring-1 ring-secondary"
                      : ""
                  }`}
                >
                  {/* Dish Image */}
                  <div className="aspect-4/3 overflow-hidden">
                    <DishImage
                      src={dish.image}
                      alt={dish.title}
                      className="w-full h-full object-cover"
                    />
                  </div>

                  {/* Dish Information */}
                  <div className="card-padding flex flex-col flex-1">
                    <p className="text-secondary text-xs uppercase tracking-wider font-semibold mb-2">
                      {dish.category}
                    </p>

                    <h3 className="card-heading mb-3">
                      {dish.title}
                    </h3>

                    <p className="text-muted text-sm leading-relaxed line-clamp-2 mb-5">
                      {dish.description ||
                        "Description unavailable."}
                    </p>

                    <div className="mt-auto space-y-2">
                      <p className="text-primary text-xl font-semibold mb-3">
                        ₹
                        {dish.price.toLocaleString(
                          "en-IN"
                        )}

                        <span className="text-sm font-normal text-muted">
                          {" "}/ guest
                        </span>
                      </p>

                      {/* Role-aware Selection */}
                      {canSelect && (
                        <SelectDishButton
                          dish={dish}
                          selected={menuIds.includes(
                            dish._id
                          )}
                          onToggle={toggleDish}
                        />
                      )}

                      {/* Dish Details */}
                      <button
                        type="button"
                        onClick={() => openDish(dish)}
                        aria-label={`View details for ${dish.title}`}
                        className="btn btn-outline w-full"
                      >
                        View details

                        <span aria-hidden="true">
                          →
                        </span>
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}

        {/* ── Pagination ── */}

        {!loading && !error && totalPages > 1 && (
          <nav
            aria-label="Menu pagination"
            className="mt-10 md:mt-12"
          >
            <div className="flex flex-wrap items-center justify-center gap-2">
              {/* Previous Page */}
              <button
                type="button"
                onClick={() =>
                  goToPage(currentPage - 1)
                }
                disabled={currentPage === 1}
                aria-label="Previous page"
                className="w-11 h-11 inline-flex items-center justify-center rounded-lg border border-outline bg-surface text-secondary hover:bg-secondary-light hover:border-secondary disabled:opacity-40 disabled:cursor-not-allowed transition-colors motion-reduce:transition-none"
              >
                <ChevronLeft
                  className="w-5 h-5"
                  aria-hidden="true"
                />
              </button>

              {/* Page Numbers */}
              {Array.from(
                { length: totalPages },
                (_, i) => i + 1
              ).map((page) => (
                <button
                  key={page}
                  type="button"
                  onClick={() => goToPage(page)}
                  aria-label={`Page ${page}`}
                  aria-current={
                    page === currentPage
                      ? "page"
                      : undefined
                  }
                  className={`w-11 h-11 rounded-lg border text-sm font-semibold transition-colors motion-reduce:transition-none ${
                    page === currentPage
                      ? "bg-primary text-white border-primary"
                      : "bg-surface border-outline text-ink hover:bg-secondary-light hover:border-secondary"
                  }`}
                >
                  {page}
                </button>
              ))}

              {/* Next Page */}
              <button
                type="button"
                onClick={() =>
                  goToPage(currentPage + 1)
                }
                disabled={currentPage === totalPages}
                aria-label="Next page"
                className="w-11 h-11 inline-flex items-center justify-center rounded-lg border border-outline bg-surface text-secondary hover:bg-secondary-light hover:border-secondary disabled:opacity-40 disabled:cursor-not-allowed transition-colors motion-reduce:transition-none"
              >
                <ChevronRight
                  className="w-5 h-5"
                  aria-hidden="true"
                />
              </button>
            </div>

            <p className="text-center text-sm text-muted mt-4">
              Page {currentPage} of {totalPages}
            </p>
          </nav>
        )}
      </section>

      {/* ── Selected Menu Summary ── */}

      {canSelect && (
        <MenuSelectionSummary
          menuIds={menuIds}
          menus={menus}
          catalogReady={!loading && !error}
          removeDish={removeDish}
          replaceMenuIds={replaceMenuIds}
          clearDraft={clearDraft}
        />
      )}

      {/* ── Dish Detail Modal ── */}

      {selectedDish && (
        <DishModal
          dish={selectedDish}
          similar={similarDishes}
          onClose={closeDish}
          onViewDish={openDish}
          canSelect={
            canSelect && !loading && !error
          }
          selected={menuIds.includes(
            selectedDish._id
          )}
          onToggle={toggleDish}
        />
      )}
    </div>
  );
};

export default Menu;