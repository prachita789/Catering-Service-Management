import { useState, useEffect } from "react";
import { getWithRetry } from "../api/getWithRetry";
import { Link } from "react-router-dom";
import heroImg from "../assets/hero_image.webp";
import paneerImg from "../assets/menu/paneer-butter-masala.webp";
import { Utensils, IndianRupee, CalendarCheck } from "lucide-react";
import { useAuth } from "../context/useAuth";
import DishImage from "../components/DishImage";

const localImages = {
  "Paneer Butter Masala": paneerImg,
};

const Home = () => {
  const { user, loading: authLoading } = useAuth();
  const canBook = !authLoading && (!user || user.role === "customer");
  const [featuredDishes, setFeaturedDishes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    const fetchFeaturedDishes = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await getWithRetry("/menus", {
          params: {
            featured: true,
          },
          signal: controller.signal,
        });

        if (!Array.isArray(response.data)) {
          throw new Error("Invalid menu response.");
        }

        if (!controller.signal.aborted) {
          setFeaturedDishes(response.data);
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          console.error("Error fetching featured dishes:", err);
          setError("Unable to load signature dishes.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchFeaturedDishes();

    return () => controller.abort();
  }, [retry]);

  return (
    <div className="bg-canvas text-ink">
      {/* Hero Section */}
      <section className="bg-canvas">
        <div
          className="page-container grid grid-cols-1
    lg:grid-cols-2 items-center gap-8 lg:gap-14
    py-10 sm:py-14 lg:py-16"
        >
          {/* Hero Content */}
          <div className="max-w-xl">
            <p
              className="text-xs sm:text-sm uppercase
        tracking-[0.18em] font-semibold text-secondary mb-5"
            >
              Crafted for every occasion
            </p>

            <h1 className="hero-heading font-semibold mb-6">
              Good food.
              <span className="block">Beautiful</span>
              <span className="block text-primary italic">celebrations.</span>
            </h1>

            <p className="body-text text-muted max-w-lg mb-8">
              Thoughtfully crafted menus for weddings, intimate gatherings and
              corporate celebrations. Bring your occasion to life with
              CaterEase.
            </p>

            <div className="flex flex-col sm:flex-row gap-3">
              {canBook && (
                <Link to="/booking" className="btn btn-primary px-7 py-3.5">
                  Plan Your Event
                  <span aria-hidden="true">→</span>
                </Link>
              )}

              <Link to="/menus" className="btn btn-outline px-7 py-3.5">
                Explore Menu
              </Link>
            </div>
          </div>

          {/* Hero Image */}
          <div
            className="overflow-hidden rounded-2xl
      aspect-4/3 lg:aspect-5/4"
          >
            <img
              src={heroImg}
              alt="A beautifully arranged catering buffet"
              className="w-full h-full object-cover"
              fetchPriority="high"
            />
          </div>
        </div>
      </section>

      {/* Signature Dishes Section */}
      <section
        className="section-spacing bg-surface"
        aria-labelledby="signature-heading"
      >
        <div className="page-container">
          {/* Section Heading */}
          <div
            className="flex flex-col sm:flex-row sm:items-end
      justify-between gap-5 mb-8"
          >
            <div className="max-w-2xl">
              <p
                className="text-secondary text-xs uppercase
          tracking-widest font-semibold mb-3"
              >
                Explore the menu
              </p>

              <h2 id="signature-heading" className="section-heading mb-3">
                Our Signature Dishes
              </h2>

              <p className="body-text text-muted">
                Discover featured dishes and find inspiration for your next
                celebration.
              </p>
            </div>

            <Link
              to="/menus"
              className="btn btn-outline self-start sm:self-end shrink-0"
            >
              View Full Menu
              <span aria-hidden="true">→</span>
            </Link>
          </div>

          {/* Loading State */}
          {loading && (
            <p className="text-center text-muted py-10" role="status">
              Loading signature dishes. Your first visit may take a little longer.
            </p>
          )}

          {/* Error State */}
          {!loading && error && (
            <div className="surface-card card-padding text-center">
              <p className="text-muted mb-4" role="alert">
                {error}
              </p>

              <button
                type="button"
                onClick={() => setRetry((prev) => prev + 1)}
                className="btn btn-primary"
              >
                Try Again
              </button>
            </div>
          )}

          {/* Empty State */}
          {!loading && !error && featuredDishes.length === 0 && (
            <div className="surface-card card-padding text-center">
              <p className="text-muted">
                No signature dishes available right now.
              </p>
            </div>
          )}

          {/* Dynamic Dish Cards */}
          {!loading && !error && featuredDishes.length > 0 && (
            <div
              className="grid grid-cols-1 sm:grid-cols-2
        lg:grid-cols-3 gap-6"
            >
              {featuredDishes.map((dish) => (
                <article
                  key={dish._id}
                  className="surface-card overflow-hidden"
                >
                  <div className="aspect-4/3 overflow-hidden bg-secondary-light">
                    <DishImage
                      src={localImages[dish.title] || dish.image}
                      alt={dish.title}
                      className="w-full h-full object-cover"
                    />
                  </div>

                  <div className="card-padding">
                    <p
                      className="text-secondary text-xs uppercase
                tracking-wider font-semibold mb-2"
                    >
                      {dish.category}
                    </p>

                    <h3 className="card-heading mb-3">{dish.title}</h3>

                    <p className="text-primary text-xl font-semibold">
                      ₹{dish.price.toLocaleString("en-IN")}
                      <span className="text-sm font-normal text-muted">
                        {" "}
                        / guest
                      </span>
                    </p>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* How It Works Section */}
      <section
        className="bg-secondary-light section-spacing"
        aria-labelledby="process-heading"
      >
        <div className="page-container">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <p
              className="text-secondary text-xs uppercase
        tracking-widest font-semibold mb-3"
            >
              Your event, simplified
            </p>

            <h2 id="process-heading" className="section-heading mb-3">
              How it works
            </h2>

            <p className="body-text">
              Plan your catering in three simple steps.
            </p>
          </div>

          <ol className="grid grid-cols-1 md:grid-cols-3 gap-8 lg:gap-12">
            {[
              {
                number: "01",
                title: "Choose your menu",
                description:
                  "Explore available dishes and select your preferred menu when creating a booking.",
              },
              {
                number: "02",
                title: "Share event details",
                description:
                  "Provide your event date, venue, guest count and any additional requirements.",
              },
              {
                number: "03",
                title: "Await confirmation",
                description:
                  "Submit your booking request and track its status while it is reviewed.",
              },
            ].map((step) => (
              <li
                key={step.number}
                className="border-t border-secondary/30 pt-5"
              >
                <span
                  className="font-heading text-4xl text-secondary font-semibold lining-nums"
                  aria-hidden="true"
                >
                  {step.number}
                </span>

                <h3 className="card-heading mt-4 mb-2">{step.title}</h3>

                <p className="body-text">{step.description}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Why CaterEase Section */}
      <section
        className="section-spacing bg-canvas"
        aria-labelledby="benefits-heading"
      >
        <div
          className="page-container grid grid-cols-1
    lg:grid-cols-2 items-center gap-10 lg:gap-16"
        >
          {/* Section Introduction */}
          <div className="max-w-lg">
            <p
              className="text-secondary text-xs uppercase
        tracking-widest font-semibold mb-3"
            >
              Designed around you
            </p>

            <h2 id="benefits-heading" className="section-heading mb-4">
              Event planning, made simpler.
            </h2>

            <p className="body-text text-muted">
              Take control of your catering requirements, from choosing dishes
              to tracking your booking.
            </p>
          </div>

          {/* Platform Benefits */}
          <div className="divide-y divide-outline">
            {[
              {
                icon: Utensils,
                title: "Custom menu selection",
                description:
                  "Choose the available dishes that best suit your event and guests.",
              },
              {
                icon: IndianRupee,
                title: "Transparent pricing",
                description:
                  "View individual dish prices before submitting your booking request.",
              },
              {
                icon: CalendarCheck,
                title: "Booking status tracking",
                description:
                  "Check your booking status on the My Bookings page.",
              },
            ].map(({ icon: Icon, title, description }) => (
              <div key={title} className="flex items-start gap-4 py-5">
                <div
                  className="w-12 h-12 shrink-0 rounded-xl
            bg-secondary-light flex items-center justify-center"
                >
                  <Icon
                    className="w-6 h-6 text-secondary"
                    strokeWidth={1.5}
                    aria-hidden="true"
                  />
                </div>

                <div className="min-w-0">
                  <h3 className="card-heading mb-1">{title}</h3>

                  <p className="muted-text">{description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Booking CTA */}
      {canBook && (
        <section className="bg-secondary-light section-spacing">
          <div className="page-container text-center">
            <div className="max-w-3xl mx-auto">
              <p className="text-secondary text-xs sm:text-sm uppercase tracking-widest font-semibold mb-4">
                Let's Celebrate Together
              </p>

              <h2 className="section-heading mb-5">
                Ready to plan your next event?
              </h2>

              <p className="body-text max-w-xl mx-auto mb-8">
                Choose your favorite dishes, share your event details and submit
                a booking request tailored to your occasion.
              </p>

              <Link to="/booking" className="btn btn-primary px-8 py-3.5">
                Plan Your Event
                <span aria-hidden="true">→</span>
              </Link>
            </div>
          </div>
        </section>
      )}
    </div>
  );
};

export default Home;
