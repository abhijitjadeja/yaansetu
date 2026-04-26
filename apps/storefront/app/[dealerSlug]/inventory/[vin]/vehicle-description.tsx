"use client";

import { useId, useState } from "react";

type VehicleDescriptionProps = {
  description: string;
};

const COLLAPSED_CHARACTER_COUNT = 280;

export function VehicleDescription({ description }: VehicleDescriptionProps) {
  const normalizedDescription = description.trim();
  const contentId = useId();
  const [isExpanded, setIsExpanded] = useState(false);

  if (!normalizedDescription) {
    return null;
  }

  const shouldCollapse = normalizedDescription.length > COLLAPSED_CHARACTER_COUNT;
  const previewText = shouldCollapse
    ? `${normalizedDescription.slice(0, COLLAPSED_CHARACTER_COUNT).trimEnd()}...`
    : normalizedDescription;

  return (
    <div className="vehicle-description-block">
      <p id={contentId} className="vehicle-description">
        {isExpanded ? normalizedDescription : previewText}
      </p>
      {shouldCollapse ? (
        <button
          type="button"
          className="vehicle-description-toggle"
          aria-expanded={isExpanded}
          aria-controls={contentId}
          onClick={() => setIsExpanded((current) => !current)}
        >
          {isExpanded ? "Show less" : "Read more"}
        </button>
      ) : null}
    </div>
  );
}
