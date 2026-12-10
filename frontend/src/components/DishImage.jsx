import { useState } from "react";
import { UtensilsCrossed } from "lucide-react";

function ImageWithFallback({ src, alt, className = "" }) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        role="img"
        aria-label={`${alt} — image unavailable`}
        className={`bg-secondary-light flex flex-col items-center justify-center gap-2 ${className}`}
      >
        <UtensilsCrossed
          className="w-8 h-8 text-secondary"
          aria-hidden="true"
        />

        <span className="text-xs text-secondary">
          Image unavailable
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

export default function DishImage(props) {
  return <ImageWithFallback key={props.src || ""} {...props} />;
}