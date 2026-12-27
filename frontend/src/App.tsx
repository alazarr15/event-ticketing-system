import { Route, Routes } from "react-router-dom";
import { AppShell } from "./components/layout/AppShell";
import { RoleRoute } from "./components/guards/RoleRoute";
import { LandingPage } from "./features/landing/LandingPage";
import { LoginPage } from "./features/auth/LoginPage";
import { RegisterPage } from "./features/auth/RegisterPage";
import { EventCatalogPage } from "./features/attendee/EventCatalogPage";
import { MyTicketsPage } from "./features/attendee/MyTicketsPage";
import { OrganizerDashboard } from "./features/organizer/OrganizerDashboard";
import { EventFormPage } from "./features/organizer/EventFormPage";
import { DoorScannerPage } from "./features/checkin/DoorScannerPage";

export default function App() {
  return (
    <AppShell>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/events" element={<EventCatalogPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        <Route
          path="/tickets"
          element={
            <RoleRoute allow={["ATTENDEE"]}>
              <MyTicketsPage />
            </RoleRoute>
          }
        />

        <Route
          path="/organizer"
          element={
            <RoleRoute allow={["ORGANIZER"]}>
              <OrganizerDashboard />
            </RoleRoute>
          }
        />
        <Route
          path="/organizer/events/new"
          element={
            <RoleRoute allow={["ORGANIZER"]}>
              <EventFormPage />
            </RoleRoute>
          }
        />

        <Route
          path="/checkin"
          element={
            <RoleRoute allow={["DOOR_STAFF"]}>
              <DoorScannerPage />
            </RoleRoute>
          }
        />
      </Routes>
    </AppShell>
  );
}
