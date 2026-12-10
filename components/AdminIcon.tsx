// Line icons for the admin menu: one 24px grid, 1.75 stroke, round caps, drawn in currentColor so they follow the text.
// Decorative only (the button text names the screen), so they are hidden from screen readers.

const paths: Record<string, string> = {
  today: "M4 12a8 8 0 1 0 16 0a8 8 0 1 0 -16 0 M12 8v4l2.5 2.5",
  quotes: "M5 5h14v10h-6l-4 4v-4H5z M8.5 9h7 M8.5 12h4",
  calendar: "M4 6.5h16v13H4z M4 10.5h16 M8.5 4v4 M15.5 4v4 M8 14h2 M14 14h2",
  schedule: "M4 5h16v14H4z M4 9.5h16 M4 14.5h16 M9 5v14 M11 7.2h5 M13 12h5 M10.5 17h3",
  coordinates: "M12 3v3 M12 18v3 M3 12h3 M18 12h3 M12 16a4 4 0 1 0 0-8a4 4 0 1 0 0 8 M12 12.01v-.02",
  customers: "M9 11a3.5 3.5 0 1 0 0-7a3.5 3.5 0 1 0 0 7 M3 20c.6-3.4 3-5.5 6-5.5s5.4 2.1 6 5.5 M16 4.5a3.5 3.5 0 0 1 0 6.5 M18 14.8c1.6.8 2.7 2.6 3 5.2",
  flights: "M3 14l7-2.5L7 5h2.5l5 6L20 9.5c1-.3 1.8.6 1.2 1.5L20 12.5l-14 4z M4 20h16",
  reports: "M5 20V10 M10 20V5 M15 20v-7 M20 20v-11 M3 20h18",
  website: "M4 5h16v14H4z M4 9h16 M7 7h.01 M9.5 7h.01 M8 13l2 2l-2 2 M12.5 17H16",
  content: "M5 6V5h14v1 M12 5v14 M9 19h6",
  photos: "M4 6h16v12H4z M8.5 11a1.5 1.5 0 1 0 0-3a1.5 1.5 0 1 0 0 3 M4 16l4.5-4l3.5 3l3-2.5l5 4",
  media: "M3 7h5l2 2h11v10H3z M3 7V5h6l2 2",
  aircraft: "M4 9h13l3 3l-3 3H9l-2 3H5l1-3H4z M10 9V6 M5 6h10",
  destinations: "M12 21s-6-5.6-6-11a6 6 0 0 1 12 0c0 5.4-6 11-6 11z M12 12.5a2.5 2.5 0 1 0 0-5a2.5 2.5 0 1 0 0 5",
  routes: "M6 19a2 2 0 1 0 0-4a2 2 0 1 0 0 4 M18 9a2 2 0 1 0 0-4a2 2 0 1 0 0 4 M8 17h6a3 3 0 0 0 0-6h-4a3 3 0 0 1 0-6h6",
  prices: "M4 12.5V4h8.5l8 8l-8.5 8.5z M8.5 9a.5.5 0 1 0 0-1a.5.5 0 1 0 0 1",
  seo: "M10.5 17a6.5 6.5 0 1 0 0-13a6.5 6.5 0 1 0 0 13 M15.5 15.5L21 21",
  banner: "M5 21V4 M5 4h11l-2 4l2 4H5",
  blog: "M5 4h14v16H5z M8 8h8 M8 12h8 M8 16h5",
  services: "M4 4h7v7H4z M13 4h7v7h-7z M4 13h7v7H4z M13 13h7v7h-7z",
  shop: "M5 8h14l-1 12H6z M9 8V6a3 3 0 0 1 6 0v2",
  inbox: "M4 13l2.5-8h11L20 13v6H4z M4 13h5l1 2h4l1-2h5",
  hr: "M4 8h16v11H4z M9 8V5.5h6V8 M4 13h16",
  users: "M12 11a4 4 0 1 0 0-8a4 4 0 1 0 0 8 M4.5 21c.7-4 3.7-6.5 7.5-6.5s6.8 2.5 7.5 6.5",
  notifications: "M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z M10 20.5a2.2 2.2 0 0 0 4 0",
  templates: "M4 6h16v12H4z M4 7l8 6l8-6",
  settings: "M12 15a3 3 0 1 0 0-6a3 3 0 1 0 0 6 M12 3v2.5 M12 18.5V21 M3 12h2.5 M18.5 12H21 M5.6 5.6l1.8 1.8 M16.6 16.6l1.8 1.8 M5.6 18.4l1.8-1.8 M16.6 7.4l1.8-1.8",
  profile: "M12 12a4 4 0 1 0 0-8a4 4 0 1 0 0 8 M5 21c.6-3.8 3.4-6 7-6s6.4 2.2 7 6",
  menu: "M4 7h16 M4 12h16 M4 17h16",
  close: "M6 6l12 12 M18 6L6 18",
  chevron: "M8 10l4 4l4-4",
};

export default function AdminIcon({ name, size = 20 }: { name: string; size?: number }) {
  const d = paths[name];
  if (!d) return null;
  return (
    <svg className="admin-icon" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d={d} />
    </svg>
  );
}
