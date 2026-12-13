"use client";

import { useNavigation } from "@/contexts/NavigationContext";

export default function RouteLoader() {
  const { isNavigating } = useNavigation();

  if (!isNavigating) return null;

  return (
    <div className="route-loader-overlay">
      <div className="route-loader-container">
        <div className="route-loader-ring route-loader-ring-outer">
          <svg viewBox="0 0 100 100">
            <circle cx="50" cy="50" r="45" className="ring-track" />
            <circle
              cx="50"
              cy="50"
              r="45"
              className="ring-progress ring-progress-1"
            />
          </svg>
        </div>

        {/* Inner ring: counter-rotating */}
        <div className="route-loader-ring route-loader-ring-inner">
          <svg viewBox="0 0 100 100">
            <circle cx="50" cy="50" r="32" className="ring-track" />
            <circle
              cx="50"
              cy="50"
              r="32"
              className="ring-progress ring-progress-2"
            />
          </svg>
        </div>

        <div className="route-loader-orb">
          <div className="orb-inner" />
          <div className="orb-glow" />
        </div>

        <div className="route-loader-particles">
          {[...Array(6)].map((_, i) => (
            <div
              key={i}
              className="particle"
              style={
                {
                  "--delay": `${i * 0.2}s`,
                  "--angle": `${i * 60}deg`,
                } as React.CSSProperties
              }
            />
          ))}
        </div>
      </div>

      <div className="route-loader-text">
        <span>Loading</span>
        <span className="dots-animated">
          <span>.</span>
          <span>.</span>
          <span>.</span>
        </span>
      </div>
    </div>
  );
}
