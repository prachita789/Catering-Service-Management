import { Link } from "react-router-dom";
import { Heart, Cake, BriefcaseBusiness, Trees } from "lucide-react";
import { useAuth } from "../context/AuthContext";

const Footer = () => {
  const { user, loading } = useAuth();

  const canBook = !loading && (!user || user.role === "customer");

  const quickLinks = [
    { name: "Home", path: "/" },
    { name: "Menu", path: "/menus" },
    ...(canBook ? [{ name: "Booking", path: "/booking" }] : []),
  ];

  const occasions = [
    { icon: Heart, name: "Weddings" },
    { icon: Cake, name: "Birthdays" },
    { icon: BriefcaseBusiness, name: "Corporate Events" },
    { icon: Trees, name: "Outdoor Events" },
  ];

  return (
    <footer className="bg-ink text-canvas">
      <div className="page-container py-12 md:py-16">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-10">
          {/* Brand */}
          <div>
            <Link
              to="/"
              className="font-heading text-3xl font-bold text-canvas focus-visible:outline-canvas"
            >
              CaterEase
            </Link>

            <p className="mt-4 text-sm text-outline leading-relaxed max-w-sm">
              Thoughtfully crafted cuisine and personalized catering for life's
              most memorable occasions.
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="font-heading text-xl font-semibold mb-5">
              Quick Links
            </h3>

            <ul className="space-y-3">
              {quickLinks.map((link) => (
                <li key={link.path}>
                  <Link
                    to={link.path}
                    className="text-sm text-outline hover:text-white hover:underline underline-offset-4 transition-colors focus-visible:outline-canvas motion-reduce:transition-none"
                  >
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Event Types */}
          <div>
            <h3 className="font-heading text-xl font-semibold mb-5">
              Every Occasion
            </h3>

            <ul className="space-y-3">
              {occasions.map(({ icon: Icon, name }) => (
                <li
                  key={name}
                  className="flex items-center gap-3 text-sm text-outline"
                >
                  <Icon
                    className="w-4 h-4 text-secondary-light"
                    strokeWidth={1.5}
                    aria-hidden="true"
                  />
                  {name}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Copyright */}
      <div className="border-t border-white/15 px-5 py-5 text-center">
        <p className="text-sm text-outline">
          © {new Date().getFullYear()} CaterEase. All rights reserved.
        </p>

        <p className="text-xs text-secondary-light mt-2">
          Crafted for every occasion.
        </p>
      </div>
    </footer>
  );
};

export default Footer;
