"use client";

import Image from "next/image";
import { useMemo, useRef, useState } from "react";

import { getVehicleImageUrl } from "@repo/db";

type VehicleCarouselProps = {
  imageUrls: string[];
  alt: string;
};

export function VehicleCarousel({ imageUrls, alt }: VehicleCarouselProps) {
  const images = useMemo(
    () =>
      imageUrls
        .filter(Boolean)
        .map((imageUrl) => ({
          original: imageUrl,
          hero: getVehicleImageUrl(imageUrl, {
            width: 1440,
            height: 1080,
            quality: 62,
            resize: "cover",
          }),
          thumb: getVehicleImageUrl(imageUrl, {
            width: 480,
            height: 360,
            quality: 56,
            resize: "cover",
          }),
        })),
    [imageUrls],
  );
  const [activeIndex, setActiveIndex] = useState(0);
  const touchStartXRef = useRef<number | null>(null);
  const touchStartYRef = useRef<number | null>(null);

  if (images.length === 0) {
    return null;
  }

  const activeImage = images[activeIndex]!;
  const showPrevious = () =>
    setActiveIndex((current) => (current === 0 ? images.length - 1 : current - 1));
  const showNext = () =>
    setActiveIndex((current) => (current === images.length - 1 ? 0 : current + 1));

  const handleTouchStart = (event: React.TouchEvent<HTMLDivElement>) => {
    const touch = event.touches[0];

    if (!touch) {
      return;
    }

    touchStartXRef.current = touch.clientX;
    touchStartYRef.current = touch.clientY;
  };

  const handleTouchEnd = (event: React.TouchEvent<HTMLDivElement>) => {
    const startX = touchStartXRef.current;
    const startY = touchStartYRef.current;
    const touch = event.changedTouches[0];

    touchStartXRef.current = null;
    touchStartYRef.current = null;

    if (startX === null || startY === null || !touch) {
      return;
    }

    const deltaX = touch.clientX - startX;
    const deltaY = touch.clientY - startY;

    if (Math.abs(deltaX) < 40 || Math.abs(deltaX) <= Math.abs(deltaY)) {
      return;
    }

    if (deltaX < 0) {
      showNext();
      return;
    }

    showPrevious();
  };

  return (
    <div className="vehicle-gallery">
      <div
        className="vehicle-gallery-main"
        onTouchStart={images.length > 1 ? handleTouchStart : undefined}
        onTouchEnd={images.length > 1 ? handleTouchEnd : undefined}
      >
        <Image
          src={activeImage.hero}
          alt={alt}
          width={1440}
          height={1080}
          className="vehicle-gallery-image"
        />

        {images.length > 1 ? (
          <div className="vehicle-gallery-controls">
            <button
              type="button"
              className="vehicle-gallery-control"
              aria-label="Previous photo"
              onClick={showPrevious}
            >
              <span aria-hidden="true">&larr;</span>
            </button>
            <button
              type="button"
              className="vehicle-gallery-control"
              aria-label="Next photo"
              onClick={showNext}
            >
              <span aria-hidden="true">&rarr;</span>
            </button>
          </div>
        ) : null}
      </div>

      {images.length > 1 ? (
        <div className="vehicle-gallery-strip">
          {images.map((image, index) => (
            <button
              key={image.original}
              type="button"
              className={`vehicle-gallery-thumb ${
                index === activeIndex ? "vehicle-gallery-thumb--active" : ""
              }`}
              onClick={() => setActiveIndex(index)}
              aria-label={`Show photo ${index + 1}`}
            >
              <Image
                src={image.thumb}
                alt={`${alt} photo ${index + 1}`}
                width={480}
                height={360}
                className="vehicle-gallery-thumb-image"
              />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
