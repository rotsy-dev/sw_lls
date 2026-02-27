import { createBrowserRouter } from "react-router";
import { LandingPage } from "./components/LandingPage";
import { Login } from "./components/auth/Login";
import { Register } from "./components/auth/Register";
import { ForgotPassword } from "./components/auth/ForgotPassword";
import { ResetPassword } from "./components/auth/ResetPassword";
import { ProtectedLayout } from "./components/ProtectedLayout";
import { Dashboard } from "./components/dashboard/Dashboard";
import { Events } from "./components/Events";
import { Gallery } from "./components/Gallery";
import { Members } from "./components/Members";
import { Chat } from "./components/chat/Chat";
import { ConversationsList } from "../app/components/ConversationsList"; // NOUVEAU
import { PrivateChat } from "../app/components/PrivateChat"; // NOUVEAU
import { AdminLayout } from "./components/admin/AdminLayout";
import { AdminDashboard } from "./components/admin/AdminDashboard";
import { AdminMembers } from "./components/admin/AdminMembers";
import { AdminEvents } from "./components/admin/AdminEvents";
import { AdminGallery } from "./components/admin/AdminGallery";
import { AdminChat } from "./components/admin/AdminChat";

export const router = createBrowserRouter([
  {
    path: "/",
    Component: LandingPage,
  },
  {
    path: "/login",
    Component: Login,
  },
  {
    path: "/register",
    Component: Register,
  },
  {
    path: "/forgot-password",
    Component: ForgotPassword,
  },
  {
    path: "/reset-password",
    Component: ResetPassword,
  },
  {
    path: "/app",
    Component: ProtectedLayout,
    children: [
      { index: true, Component: Dashboard },
      { path: "evenements", Component: Events },
      { path: "galerie", Component: Gallery },
      { path: "membres", Component: Members },
      { path: "chat", Component: Chat },
      { path: "chat/private", Component: ConversationsList }, // NOUVEAU - Liste des conversations
      { path: "chat/private/:conversationId", Component: PrivateChat }, // NOUVEAU - Conversation spécifique
    ],
  },
  {
    path: "/admin",
    Component: AdminLayout,
    children: [
      { index: true, Component: AdminDashboard },
      { path: "membres", Component: AdminMembers },
      { path: "evenements", Component: AdminEvents },
      { path: "galerie", Component: AdminGallery },
      { path: "chat", Component: AdminChat },
    ],
  },
]);