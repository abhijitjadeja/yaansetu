"use client";

import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";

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
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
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
  const openLightbox = () => setIsLightboxOpen(true);
  const closeLightbox = () => setIsLightboxOpen(false);

  useEffect(() => {
    if (!isLightboxOpen) {
      return;
    }

    const { body } = document;
    const previousOverflow = body.style.overflow;
    body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeLightbox();
        return;
      }

      if (images.length <= 1) {
        return;
      }

      if (event.key === "ArrowLeft") {
        showPrevious();
      }

      if (event.key === "ArrowRight") {
        showNext();
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [images.length, isLightboxOpen]);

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
        role="button"
        tabIndex={0}
        aria-label="Open photo fullscreen"
        onClick={openLightbox}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            openLightbox();
          }
        }}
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
              onClick={(event) => {
                event.stopPropagation();
                showPrevious();
              }}
            >
              <span aria-hidden="true">&larr;</span>
            </button>
            <button
              type="button"
              className="vehicle-gallery-control"
              aria-label="Next photo"
              onClick={(event) => {
                event.stopPropagation();
                showNext();
              }}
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

      {isLightboxOpen ? (
        <div
          className="vehicle-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={`${alt} photo viewer`}
          onClick={closeLightbox}
        >
          <div
            className="vehicle-lightbox-inner"
            onClick={(event) => event.stopPropagation()}
            onTouchStart={images.length > 1 ? handleTouchStart : undefined}
            onTouchEnd={images.length > 1 ? handleTouchEnd : undefined}
          >
            <button
              type="button"
              className="vehicle-lightbox-close"
              aria-label="Close fullscreen photo"
              onClick={closeLightbox}
            >
              <span aria-hidden="true">×</span>
            </button>

            <div className="vehicle-lightbox-frame">
              <Image
                src={activeImage.original}
                alt={alt}
                fill
                sizes="100vw"
                className="vehicle-lightbox-image"
              />
            </div>

            <div className="vehicle-lightbox-footer">
              <p className="vehicle-lightbox-count">
                {activeIndex + 1} / {images.length}
              </p>

              {images.length > 1 ? (
                <div className="vehicle-lightbox-controls">
                  <button
                    type="button"
                    className="vehicle-gallery-control vehicle-lightbox-control"
                    aria-label="Previous photo"
                    onClick={showPrevious}
                  >
                    <span aria-hidden="true">&larr;</span>
                  </button>
                  <button
                    type="button"
                    className="vehicle-gallery-control vehicle-lightbox-control"
                    aria-label="Next photo"
                    onClick={showNext}
                  >
                    <span aria-hidden="true">&rarr;</span>
                  </button>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
