"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  BarChart3,
  Bell,
  Building,
  Building2,
  CheckSquare,
  Image as ImageIcon,
  LogOut,
  Mail,
  MapPin,
  Menu,
  MessageSquareText,
  Settings,
  Ticket,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import ParticipantsTab from "./ParticipantsTab";
import AddParticipantTab from "./AddParticipantTab";
import PassesTab from "./PassesTab";
import AttendanceTab from "./AttendanceTab";
import SponsorsTab from "./SponsorsTab";
import GalleryTab from "./GalleryTab";
import VolunteersTab from "./VolunteersTab";
import EventsTab from "./EventsTab";
import DepartmentsTab from "./DepartmentsTab";
import VenuesTab from "./VenuesTab";
import AnnouncementsTab from "./AnnouncementsTab";
import FaqsTab from "./FaqsTab";
import CoordinatorsTab from "./CoordinatorsTab";
import SponsorShowcaseTab from "./SponsorShowcaseTab";
import ContactMessagesTab from "./ContactMessagesTab";
import AnalyticsTab from "./AnalyticsTab";
import SettingsTab from "./SettingsTab";

type Tab =
  | "participants"
  | "add-participant"
  | "passes"
  | "attendance"
  | "events"
  | "departments"
  | "venues"
  | "announcements"
  | "faqs"
  | "volunteers"
  | "coordinators"
  | "sponsor-inquiries"
  | "sponsor-showcase"
  | "gallery"
  | "contact-messages"
  | "analytics"
  | "settings";

interface NavItem {
  id: Tab;
  label: string;
  icon: typeof Users;
}

const NAV_GROUPS: { title: string; items: NavItem[] }[] = [
  {
    title: "Registrations",
    items: [
      { id: "participants", label: "Participants", icon: Users },
      { id: "add-participant", label: "Add Participant", icon: UserPlus },
      { id: "passes", label: "Live Show Passes", icon: Ticket },
      { id: "attendance", label: "Attendance", icon: CheckSquare },
    ],
  },
  {
    title: "Content",
    items: [
      { id: "events", label: "Events", icon: Ticket },
      { id: "departments", label: "Departments", icon: Building2 },
      { id: "venues", label: "Venues", icon: MapPin },
      { id: "announcements", label: "Announcements", icon: Bell },
      { id: "faqs", label: "FAQs", icon: MessageSquareText },
    ],
  },
  {
    title: "People",
    items: [
      { id: "volunteers", label: "Volunteers", icon: Users },
      { id: "coordinators", label: "Coordinators", icon: Users },
    ],
  },
  {
    title: "Marketing",
    items: [
      { id: "sponsor-inquiries", label: "Sponsor Inquiries", icon: Building },
      { id: "sponsor-showcase", label: "Sponsor Showcase", icon: Building },
      { id: "gallery", label: "Gallery", icon: ImageIcon },
      { id: "contact-messages", label: "Contact Messages", icon: Mail },
    ],
  },
  {
    title: "Insights",
    items: [{ id: "analytics", label: "Analytics", icon: BarChart3 }],
  },
  {
    title: "Site",
    items: [{ id: "settings", label: "Settings", icon: Settings }],
  },
];

export default function AdminDashboard({ username }: { username: string }) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<Tab>("participants");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const activeLabel = NAV_GROUPS.flatMap((g) => g.items).find((item) => item.id === activeTab)?.label ?? "";

  const handleLogout = async () => {
    await fetch("/api/admin/logout", { method: "POST" });
    router.replace("/admin/login");
    router.refresh();
  };

  const selectTab = (id: Tab) => {
    setActiveTab(id);
    setSidebarOpen(false);
  };

  const sidebarContent = (
    <>
      <div className="p-4 border-b border-zinc-800 flex items-center justify-between lg:block">
        <div>
          <h1 className="text-lg font-bold text-white">
            LUM<span className="text-primary">ORA</span> Admin
          </h1>
          <p className="text-xs text-zinc-500 mt-1 truncate">{username}</p>
        </div>
        <button
          onClick={() => setSidebarOpen(false)}
          aria-label="Close menu"
          className="text-zinc-400 hover:text-white lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>
      <nav className="flex-1 overflow-y-auto p-3 space-y-6">
        {NAV_GROUPS.map((group) => (
          <div key={group.title}>
            <p className="text-xs font-semibold text-zinc-600 uppercase tracking-wide px-2 mb-1">{group.title}</p>
            <div className="space-y-0.5">
              {group.items.map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  onClick={() => selectTab(id)}
                  className={`w-full flex items-center gap-2 px-2 py-2 rounded-lg text-sm text-left ${
                    activeTab === id ? "bg-primary/10 text-primary" : "text-zinc-400 hover:text-white hover:bg-zinc-900"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  {label}
                </button>
              ))}
            </div>
          </div>
        ))}
      </nav>
      <div className="p-3 border-t border-zinc-800">
        <button onClick={handleLogout} className="w-full flex items-center gap-2 px-2 py-2 rounded-lg text-sm text-zinc-400 hover:text-white hover:bg-zinc-900">
          <LogOut className="h-4 w-4" /> Logout
        </button>
      </div>
    </>
  );

  return (
    <div className="min-h-screen bg-black text-white lg:flex">
      <div className="sticky top-0 z-30 flex items-center justify-between border-b border-zinc-800 bg-zinc-950 p-4 lg:hidden">
        <button
          onClick={() => setSidebarOpen(true)}
          aria-label="Open menu"
          className="text-zinc-400 hover:text-white"
        >
          <Menu className="h-5 w-5" />
        </button>
        <span className="text-sm font-semibold text-white">{activeLabel}</span>
        <div className="w-5" />
      </div>

      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/70 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 shrink-0 flex-col border-r border-zinc-800 bg-zinc-950 transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {sidebarContent}
      </aside>

      <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 overflow-x-hidden">
        {activeTab === "participants" && <ParticipantsTab />}
        {activeTab === "add-participant" && <AddParticipantTab />}
        {activeTab === "passes" && <PassesTab />}
        {activeTab === "attendance" && <AttendanceTab />}
        {activeTab === "events" && <EventsTab />}
        {activeTab === "departments" && <DepartmentsTab />}
        {activeTab === "venues" && <VenuesTab />}
        {activeTab === "announcements" && <AnnouncementsTab />}
        {activeTab === "faqs" && <FaqsTab />}
        {activeTab === "volunteers" && <VolunteersTab />}
        {activeTab === "coordinators" && <CoordinatorsTab />}
        {activeTab === "sponsor-inquiries" && <SponsorsTab />}
        {activeTab === "sponsor-showcase" && <SponsorShowcaseTab />}
        {activeTab === "gallery" && <GalleryTab />}
        {activeTab === "contact-messages" && <ContactMessagesTab />}
        {activeTab === "analytics" && <AnalyticsTab />}
        {activeTab === "settings" && <SettingsTab />}
      </main>
    </div>
  );
}
