"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";

type InventorySortOption =
  | "newest"
  | "price_asc"
  | "price_desc"
  | "year_desc"
  | "mileage_asc";

function getInventorySortLabel(sort: InventorySortOption) {
  switch (sort) {
    case "price_asc":
      return "Price: Low to High";
    case "price_desc":
      return "Price: High to Low";
    case "year_desc":
      return "Year: Newest First";
    case "mileage_asc":
      return "Mileage: Low to High";
    case "newest":
    default:
      return "Newest arrivals";
  }
}

type InventorySortControlProps = {
  activeSort: InventorySortOption;
};

export function InventorySortControl({ activeSort }: InventorySortControlProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  return (
    <div className="store-sort-form">
      <label className="store-sort-label" htmlFor="inventory-sort">
        Sort by
      </label>
      <select
        id="inventory-sort"
        name="sort"
        className="store-sort-select"
        aria-label="Sort inventory"
        defaultValue={activeSort}
        disabled={isPending}
        onChange={(event) => {
          const params = new URLSearchParams(searchParams.toString());
          params.set("sort", event.target.value);

          startTransition(() => {
            router.replace(`${pathname}?${params.toString()}`, { scroll: false });
          });
        }}
      >
        <option value="newest">{getInventorySortLabel("newest")}</option>
        <option value="price_asc">{getInventorySortLabel("price_asc")}</option>
        <option value="price_desc">{getInventorySortLabel("price_desc")}</option>
        <option value="year_desc">{getInventorySortLabel("year_desc")}</option>
        <option value="mileage_asc">{getInventorySortLabel("mileage_asc")}</option>
      </select>
    </div>
  );
}
