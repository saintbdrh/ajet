/** Line icons for the home "Six ways" cards (Figma style: 32px, gold stroke). Decorative. */
const paths: Record<string, string> = {
  // Helicopter: rotor, cabin, skid
  charter: "M4 6h24M16 6v4m-9 4h13a5 5 0 0 1 5 5v1H9a2 2 0 0 1-2-2zm18 2h3m-18 8h14m-11 0v-4m8 4v-4",
  // Covered dish
  catering: "M5 22h22M7 22a9 9 0 0 1 18 0M16 9v4m-3-4h6M4 26h24",
  // Camera
  photography: "M5 11h5l2-3h8l2 3h5v14H5zm11 3a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9z",
  // Car
  transfers: "M5 20v-5l3-6h16l3 6v5zm0 0v3h4v-3m14 0v3h4v-3M8 15h16M9 18h2m10 0h2",
  // Plane to city
  express: "M4 24h24M7 20l12-9 6-1-1 6-9 6m-8-2 5 1 1 5",
  // Lake between hills
  lake: "M3 19l7-8 5 5 4-4 10 7M6 23c3-1.5 5 1.5 8 0s5 1.5 8 0 4 1 6 0",
};

export default function ServiceIcon({ id }: { id: keyof typeof paths | string }) {
  return (
    <svg className="fig-icon" viewBox="0 0 32 32" width="32" height="32" aria-hidden="true">
      <path d={paths[id] ?? paths.charter} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
