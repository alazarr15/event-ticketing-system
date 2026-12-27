export interface ShowcaseEvent {
  id: string;
  title: string;
  category: string;
  venue: string;
  dateLabel: string;
  price: string;
  spotsLabel: string;
  gradient: string;
  tag: "LIVE" | "COMING SOON";
}

export const EVTICK_SHOWCASE_EVENTS: ShowcaseEvent[] = [
  {
    id: "mock-rooftop-cinema",
    title: "Rooftop Cinema: Classic Jazz Docs",
    category: "Film & Sound",
    venue: "Entoto Sky Terrace, Addis",
    dateLabel: "Fri · 7:30 PM",
    price: "18.00",
    spotsLabel: "Preview drop",
    gradient: "from-[#1A1817] via-[#2C211E] to-[#FF4D29]/80",
    tag: "COMING SOON",
  },
  {
    id: "mock-design-week",
    title: "evtick Design Night: Type & Craft",
    category: "Conference",
    venue: "Bole Creative Lab",
    dateLabel: "Sat · 2:00 PM",
    price: "22.00",
    spotsLabel: "Preview drop",
    gradient: "from-[#0F2421] via-[#134E4A] to-[#2DD4BF]/70",
    tag: "COMING SOON",
  },
  {
    id: "mock-night-market",
    title: "After-Hours Vinyl & Espresso",
    category: "Culture",
    venue: "Piassa Courtyard",
    dateLabel: "Sun · 6:00 PM",
    price: "12.00",
    spotsLabel: "Preview drop",
    gradient: "from-[#18181B] via-[#3F2E21] to-[#D97706]/80",
    tag: "COMING SOON",
  },
];

export const EVTICK_MARQUEE_ITEMS = [
  "Addis Tech Summit 2026",
  "Jazz Night Live",
  "Rooftop Cinema",
  "evtick Design Night",
  "After-Hours Vinyl & Espresso",
  "Founders Fireside",
  "Acoustic Sessions",
  "Zero Overselling Guarantee",
];

export const EVTICK_DEMO_LOGINS = [
  {
    role: "ATTENDEE" as const,
    label: "Attendee",
    email: "attendee@demo.com",
    password: "Demo1234!",
    blurb: "Browse events, simulate checkout, view QR passes",
  },
  {
    role: "ORGANIZER" as const,
    label: "Organizer",
    email: "organizer@demo.com",
    password: "Demo1234!",
    blurb: "Publish events, track sales & live check-in counts",
  },
  {
    role: "DOOR_STAFF" as const,
    label: "Door Staff",
    email: "door@demo.com",
    password: "Demo1234!",
    blurb: "Validate single-use ticket codes at the gate",
  },
];
