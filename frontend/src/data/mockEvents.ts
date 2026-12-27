export interface ShowcaseEvent {
  id: string;
  title: string;
  venue: string;
  month: string;
  day: string;
  price: string;
  note: string;
}

export const EVTICK_SHOWCASE_EVENTS: ShowcaseEvent[] = [
  {
    id: "mock-rooftop-cinema",
    title: "Rooftop Cinema: Classic Jazz Docs",
    venue: "Entoto Sky Terrace",
    month: "NOV",
    day: "08",
    price: "18.00",
    note: "Preview listing",
  },
  {
    id: "mock-design-night",
    title: "evtick Design Night: Type & Systems",
    venue: "Bole Creative Lab",
    month: "NOV",
    day: "15",
    price: "22.00",
    note: "Preview listing",
  },
  {
    id: "mock-acoustic-session",
    title: "After-Hours Acoustic Session",
    venue: "Piassa Courtyard",
    month: "NOV",
    day: "22",
    price: "12.00",
    note: "Preview listing",
  },
];

export const EVTICK_DEMO_LOGINS = [
  {
    role: "ORGANIZER" as const,
    label: "Organizer",
    email: "organizer@demo.com",
    password: "Demo1234!",
  },
  {
    role: "ATTENDEE" as const,
    label: "Attendee",
    email: "attendee@demo.com",
    password: "Demo1234!",
  },
  {
    role: "DOOR_STAFF" as const,
    label: "Door Staff",
    email: "door@demo.com",
    password: "Demo1234!",
  },
];
