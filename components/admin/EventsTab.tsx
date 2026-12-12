"use client";

import { useEffect, useState } from "react";
import { Pencil, Plus, Trash2, Upload, X } from "lucide-react";
import type { DepartmentRow, EventRow, EventSpeakerRow, EventType, FeeType, RegistrationTrack } from "@/types/db";

const EVENT_TYPES: EventType[] = ["competition", "workshop", "stall", "exhibition", "panel", "talk", "online", "pass"];
const REGISTRATION_TRACKS: { value: RegistrationTrack; label: string }[] = [
  { value: "competition", label: "Competition (per-event fee)" },
  { value: "general", label: "General Registration (bundled)" },
];

interface DetailForm {
  department: string;
  name: string;
  event_type: EventType;
  registration_track: RegistrationTrack;
  description: string;
  venue: string;
  event_date: string;
  duration: string;
  budget_estimate: string;
  image_path: string;
  prizes: string;
  rules: string;
  contact_name: string;
  contact_phone: string;
  contact_email: string;
  event_day: string;
  is_team_event: boolean;
  min_team_size: number | null;
  max_team_size: number | null;
  team_limit_per_college: number | null;
  registration_fee: number | null;
  fee_type: FeeType;
  capacity: number | null;
}

function toDetailForm(event: EventRow): DetailForm {
  return {
    department: event.department,
    name: event.name,
    event_type: event.event_type,
    registration_track: event.registration_track,
    description: event.description ?? "",
    venue: event.venue ?? "",
    event_date: event.event_date ?? "",
    duration: event.duration ?? "",
    budget_estimate: event.budget_estimate ?? "",
    image_path: event.image_path ?? "",
    prizes: event.prizes ?? "",
    rules: event.rules ?? "",
    contact_name: event.contact_name ?? "",
    contact_phone: event.contact_phone ?? "",
    contact_email: event.contact_email ?? "",
    event_day: event.event_day ? event.event_day.slice(0, 10) : "",
    is_team_event: Boolean(event.is_team_event),
    min_team_size: event.min_team_size,
    max_team_size: event.max_team_size,
    team_limit_per_college: event.team_limit_per_college,
    registration_fee: event.registration_fee,
    fee_type: event.fee_type,
    capacity: event.capacity,
  };
}

function emptyDetailForm(defaultDepartment: string): DetailForm {
  return {
    department: defaultDepartment,
    name: "",
    event_type: "competition",
    registration_track: "competition",
    description: "",
    venue: "",
    event_date: "",
    duration: "",
    budget_estimate: "",
    image_path: "",
    prizes: "",
    rules: "",
    contact_name: "",
    contact_phone: "",
    contact_email: "",
    event_day: "",
    is_team_event: false,
    min_team_size: null,
    max_team_size: null,
    team_limit_per_college: null,
    registration_fee: null,
    fee_type: "per_team",
    capacity: null,
  };
}

const EMPTY_SPEAKER_FORM = { name: "", bio: "", photo: null as File | null };

type EventWithCount = EventRow & { confirmed_count: number };

export default function EventsTab() {
  const [events, setEvents] = useState<EventWithCount[]>([]);
  const [loading, setLoading] = useState(true);
  const [departments, setDepartments] = useState<DepartmentRow[]>([]);
  const [isCreating, setIsCreating] = useState(false);
  const [creatingBusy, setCreatingBusy] = useState(false);
  const [editingEvent, setEditingEvent] = useState<EventRow | null>(null);
  const [detailForm, setDetailForm] = useState<DetailForm | null>(null);
  const [speakers, setSpeakers] = useState<EventSpeakerRow[]>([]);
  const [speakerForm, setSpeakerForm] = useState(EMPTY_SPEAKER_FORM);
  const [addingSpeaker, setAddingSpeaker] = useState(false);
  const [speakerPhotoPreview, setSpeakerPhotoPreview] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);

  useEffect(() => {
    if (!speakerForm.photo) {
      setSpeakerPhotoPreview(null);
      return;
    }
    const url = URL.createObjectURL(speakerForm.photo);
    setSpeakerPhotoPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [speakerForm.photo]);

  useEffect(() => {
    if (!imageFile) {
      setImagePreview(null);
      return;
    }
    const url = URL.createObjectURL(imageFile);
    setImagePreview(url);
    return () => URL.revokeObjectURL(url);
  }, [imageFile]);

  const fetchData = async () => {
    const res = await fetch("/api/admin/events");
    const json = await res.json();
    if (json.success) setEvents(json.data as EventWithCount[]);
    setLoading(false);
  };

  const load = () => {
    setLoading(true);
    fetchData();
  };

  useEffect(() => {
    fetch("/api/admin/events")
      .then((res) => res.json())
      .then((json) => {
        if (json.success) setEvents(json.data as EventWithCount[]);
        setLoading(false);
      });
    fetch("/api/admin/departments")
      .then((res) => res.json())
      .then((json) => {
        if (json.success) setDepartments(json.data as DepartmentRow[]);
      });
  }, []);

  const updateEvent = async (id: string, patch: Record<string, unknown>) => {
    await fetch(`/api/admin/events/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    load();
  };

  const deleteEvent = async (id: string) => {
    if (!confirm("Delete this event?")) return;
    const res = await fetch(`/api/admin/events/${id}`, { method: "DELETE" });
    const result = await res.json();
    if (!result.success) alert(result.error ?? "Could not delete event");
    load();
  };

  const openCreate = () => {
    setIsCreating(true);
    setEditingEvent(null);
    setDetailForm(emptyDetailForm(departments[0]?.name ?? ""));
    setSpeakers([]);
    setSpeakerForm(EMPTY_SPEAKER_FORM);
  };

  const openDetails = (event: EventRow) => {
    setIsCreating(false);
    setEditingEvent(event);
    setDetailForm(toDetailForm(event));
    setSpeakers([]);
    setSpeakerForm(EMPTY_SPEAKER_FORM);
    setImageFile(null);
    setImagePreview(null);
    fetch(`/api/admin/events/${event.id}/speakers`)
      .then((res) => res.json())
      .then((json) => {
        if (json.success) setSpeakers(json.data as EventSpeakerRow[]);
      });
  };

  const uploadEventImage = async () => {
    if (!imageFile || !editingEvent || !detailForm) return;
    setUploadingImage(true);
    const formData = new FormData();
    formData.set("image", imageFile);

    const res = await fetch(`/api/admin/events/${editingEvent.id}/image`, {
      method: "POST",
      body: formData,
    });
    const result = await res.json();
    setUploadingImage(false);
    if (!result.success) {
      alert(result.error ?? "Could not upload image");
      return;
    }
    setDetailForm((f) => f && { ...f, image_path: result.data.image_path });
    setImageFile(null);
    setImagePreview(null);
  };

  const closeModal = () => {
    setIsCreating(false);
    setEditingEvent(null);
    setDetailForm(null);
    setSpeakers([]);
  };

  const detailFormPayload = (form: DetailForm) => ({
    department: form.department || undefined,
    name: form.name || undefined,
    event_type: form.event_type,
    registration_track: form.registration_track,
    description: form.description || undefined,
    venue: form.venue || undefined,
    event_date: form.event_date || undefined,
    duration: form.duration || undefined,
    budget_estimate: form.budget_estimate || undefined,
    image_path: form.image_path || undefined,
    prizes: form.prizes || undefined,
    rules: form.rules || undefined,
    contact_name: form.contact_name || undefined,
    contact_phone: form.contact_phone || undefined,
    contact_email: form.contact_email || undefined,
    event_day: form.event_day || undefined,
    is_team_event: form.is_team_event,
    min_team_size: form.min_team_size ?? undefined,
    max_team_size: form.max_team_size ?? undefined,
    team_limit_per_college: form.team_limit_per_college ?? undefined,
    registration_fee: form.registration_fee ?? undefined,
    fee_type: form.fee_type,
    capacity: form.capacity ?? undefined,
  });

  const createEvent = async () => {
    if (!detailForm || !detailForm.department.trim() || !detailForm.name.trim()) {
      alert("Department and event name are required");
      return;
    }
    setCreatingBusy(true);
    const res = await fetch("/api/admin/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(detailFormPayload(detailForm)),
    });
    const result = await res.json();
    setCreatingBusy(false);
    if (!result.success) {
      alert(result.error ?? "Could not add event");
      return;
    }
    load();
    // Stay in the same modal, now in edit mode, so the just-created event's speakers
    // can be added right away without a separate re-open step.
    setIsCreating(false);
    setEditingEvent({
      ...detailForm,
      id: result.data.id,
      is_team_event: detailForm.is_team_event ? 1 : 0,
      min_team_size: detailForm.min_team_size,
      max_team_size: detailForm.max_team_size,
      team_limit_per_college: detailForm.team_limit_per_college,
      capacity: detailForm.capacity,
      is_registrable: 1,
      is_featured: 0,
      registration_fee: detailForm.registration_fee,
      fee_type: detailForm.fee_type,
      created_at: "",
      updated_at: ""
    });
  };

  const saveDetails = async () => {
    if (!editingEvent || !detailForm) return;
    await updateEvent(editingEvent.id, detailFormPayload(detailForm));
    closeModal();
  };

  const addSpeaker = async () => {
    if (!editingEvent || !speakerForm.name.trim()) return;
    setAddingSpeaker(true);
    const formData = new FormData();
    formData.set("name", speakerForm.name);
    formData.set("bio", speakerForm.bio);
    if (speakerForm.photo) formData.set("photo", speakerForm.photo);

    const res = await fetch(`/api/admin/events/${editingEvent.id}/speakers`, { method: "POST", body: formData });
    const result = await res.json();
    setAddingSpeaker(false);
    if (!result.success) {
      alert(result.error ?? "Could not add speaker");
      return;
    }
    setSpeakerForm(EMPTY_SPEAKER_FORM);
    const refreshed = await fetch(`/api/admin/events/${editingEvent.id}/speakers`).then((r) => r.json());
    if (refreshed.success) setSpeakers(refreshed.data as EventSpeakerRow[]);
  };

  const removeSpeaker = async (speakerId: string) => {
    if (!editingEvent) return;
    if (!confirm("Remove this speaker?")) return;
    await fetch(`/api/admin/events/${editingEvent.id}/speakers/${speakerId}`, { method: "DELETE" });
    setSpeakers((prev) => prev.filter((s) => s.id !== speakerId));
  };

  const grouped = events.reduce<Record<string, EventWithCount[]>>((acc, e) => {
    (acc[e.department] ??= []).push(e);
    return acc;
  }, {});

  const modalOpen = isCreating || (editingEvent && detailForm);

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-semibold text-white">Events ({events.length})</h2>
        <button onClick={openCreate} className="flex items-center gap-2 bg-primary text-white px-4 py-2 rounded-lg hover:opacity-90">
          <Plus className="h-4 w-4" /> Add Event
        </button>
      </div>

      {loading ? (
        <div className="text-center py-12 text-zinc-500">Loading...</div>
      ) : (
        Object.entries(grouped).map(([department, deptEvents]) => (
          <div key={department} className="mb-8">
            <h3 className="text-lg font-semibold text-primary mb-3">{department}</h3>
            <div className="bg-zinc-950 rounded-lg border border-zinc-800 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-zinc-800">
                  <thead className="bg-zinc-900">
                    <tr>
                      {["Name", "Type", "Team Event", "Min-Max Size", "Fee (₹)", "Fee Basis", "Capacity", "Open", "Featured", "Actions"].map((h) => (
                        <th key={h} className="px-4 py-2 text-left text-xs font-medium text-zinc-400 uppercase tracking-wider">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-800">
                    {deptEvents.map((event) => (
                      <tr key={event.id} className="hover:bg-zinc-900">
                        <td className="px-4 py-3 text-sm text-white">{event.name}</td>
                        <td className="px-4 py-3 text-sm text-zinc-400">{event.event_type}</td>
                        <td className="px-4 py-3">
                          <input
                            type="checkbox"
                            checked={Boolean(event.is_team_event)}
                            onChange={(e) => updateEvent(event.id, { is_team_event: e.target.checked })}
                            title="Mark as team event"
                          />
                        </td>
                        <td className="px-4 py-3 text-sm text-zinc-400">
                          {event.is_team_event
                            ? `${event.min_team_size ?? "?"}-${event.max_team_size ?? "?"}`
                            : "-"}
                        </td>
                        <td className="px-4 py-3">
                          <input
                            type="number"
                            defaultValue={event.registration_fee ?? ""}
                            onBlur={(e) =>
                              updateEvent(event.id, {
                                registration_fee: e.target.value ? Number(e.target.value) : undefined,
                              })
                            }
                            className="w-24 px-2 py-1 bg-zinc-900 border border-zinc-700 rounded text-white text-sm"
                          />
                        </td>
                        <td className="px-4 py-3">
                          <select
                            value={event.fee_type}
                            onChange={(e) => updateEvent(event.id, { fee_type: e.target.value as FeeType })}
                            title="Whether the fee above is charged once per team, or multiplied by team size"
                            className="px-2 py-1 bg-zinc-900 border border-zinc-700 rounded text-white text-sm"
                          >
                            <option value="per_team">Per team</option>
                            <option value="per_person">Per person</option>
                          </select>
                        </td>
                        <td className="px-4 py-3 text-sm whitespace-nowrap">
                          {event.capacity != null ? (
                            <span className={event.confirmed_count >= event.capacity ? "text-red-400 font-semibold" : "text-zinc-300"}>
                              {event.confirmed_count} / {event.capacity}
                              {event.confirmed_count >= event.capacity && " (full)"}
                            </span>
                          ) : (
                            <span className="text-zinc-500">{event.confirmed_count} (no limit)</span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <input
                            type="checkbox"
                            checked={Boolean(event.is_registrable)}
                            onChange={(e) => updateEvent(event.id, { is_registrable: e.target.checked })}
                          />
                        </td>
                        <td className="px-4 py-3">
                          <input
                            type="checkbox"
                            checked={Boolean(event.is_featured)}
                            onChange={(e) => updateEvent(event.id, { is_featured: e.target.checked })}
                          />
                        </td>
                        <td className="px-4 py-3 space-x-2 whitespace-nowrap">
                          <button onClick={() => openDetails(event)} className="text-primary hover:opacity-80">
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button onClick={() => deleteEvent(event.id)} className="text-red-400 hover:text-red-300">
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        ))
      )}

      {modalOpen && detailForm && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
          <div className="bg-zinc-950 rounded-lg border border-zinc-800 w-full max-w-lg max-h-[90vh] overflow-auto">
            <div className="flex items-center justify-between p-4 border-b border-zinc-800">
              <h3 className="text-lg font-semibold text-white">{isCreating ? "New Event" : editingEvent?.name}</h3>
              <button onClick={closeModal} className="text-zinc-400 hover:text-white">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="p-4 space-y-4">
              {!isCreating && editingEvent?.image_path && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={editingEvent.image_path} alt={editingEvent.name} className="w-full h-32 object-cover rounded-lg border border-zinc-800" />
              )}

              <div className="grid grid-cols-2 gap-3">
                <FormField label="Department *">
                  <select
                    value={detailForm.department}
                    onChange={(e) => setDetailForm((f) => f && { ...f, department: e.target.value })}
                    className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-white"
                  >
                    {departments.length === 0 && <option value="">No departments yet</option>}
                    {departments.map((d) => (
                      <option key={d.id} value={d.name}>{d.name}</option>
                    ))}
                  </select>
                </FormField>
                <FormField label="Event Type">
                  <select
                    value={detailForm.event_type}
                    onChange={(e) => setDetailForm((f) => f && { ...f, event_type: e.target.value as EventType })}
                    className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-white"
                  >
                    {EVENT_TYPES.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </FormField>
              </div>

              <FormField label="Event Name *">
                <input
                  value={detailForm.name}
                  onChange={(e) => setDetailForm((f) => f && { ...f, name: e.target.value })}
                  className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-white"
                />
              </FormField>

              <FormField label="Registration Track">
                <select
                  value={detailForm.registration_track}
                  onChange={(e) => setDetailForm((f) => f && { ...f, registration_track: e.target.value as RegistrationTrack })}
                  title="Whether this event has its own fee, or is bundled into the flat General Registration fee"
                  className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-white"
                >
                  {REGISTRATION_TRACKS.map((t) => (
                    <option key={t.value} value={t.value}>{t.label}</option>
                  ))}
                </select>
              </FormField>

              <FormField label="Team Event">
                <label className="flex items-center gap-2 text-sm text-zinc-300">
                  <input
                    type="checkbox"
                    checked={detailForm.is_team_event}
                    onChange={(e) => setDetailForm((f) => f && { ...f, is_team_event: e.target.checked })}
                  />
                  This is a team event
                </label>
              </FormField>

              {detailForm.is_team_event && (
                <div className="grid grid-cols-3 gap-3">
                  <FormField label="Min Team Size">
                    <input
                      type="number"
                      min="1"
                      value={detailForm.min_team_size ?? ""}
                      onChange={(e) => setDetailForm((f) => f && { ...f, min_team_size: e.target.value ? Number(e.target.value) : null })}
                      className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-white"
                    />
                  </FormField>
                  <FormField label="Max Team Size">
                    <input
                      type="number"
                      min="1"
                      value={detailForm.max_team_size ?? ""}
                      onChange={(e) => setDetailForm((f) => f && { ...f, max_team_size: e.target.value ? Number(e.target.value) : null })}
                      className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-white"
                    />
                  </FormField>
                  <FormField label="Teams per College">
                    <input
                      type="number"
                      min="1"
                      value={detailForm.team_limit_per_college ?? ""}
                      onChange={(e) => setDetailForm((f) => f && { ...f, team_limit_per_college: e.target.value ? Number(e.target.value) : null })}
                      className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-white"
                    />
                  </FormField>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <FormField label="Registration Fee (₹)">
                  <input
                    type="number"
                    min="0"
                    value={detailForm.registration_fee ?? ""}
                    onChange={(e) => setDetailForm((f) => f && { ...f, registration_fee: e.target.value ? Number(e.target.value) : null })}
                    placeholder="0"
                    className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-white placeholder-zinc-500"
                  />
                </FormField>
                <FormField label="Fee Basis">
                  <select
                    value={detailForm.fee_type}
                    onChange={(e) => setDetailForm((f) => f && { ...f, fee_type: e.target.value as FeeType })}
                    title="Per team: the fee above is charged once, regardless of team size. Per person: the fee is multiplied by team size."
                    className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-white"
                  >
                    <option value="per_team">Per team (flat fee)</option>
                    <option value="per_person">Per person (× team size)</option>
                  </select>
                </FormField>
              </div>
              {detailForm.is_team_event && detailForm.fee_type === "per_person" && (
                <p className="-mt-2 text-xs text-zinc-500">
                  Each team member pays ₹{detailForm.registration_fee ?? 0}, so total charged = fee × team size.
                </p>
              )}

              <FormField label="Maximum Registrations (capacity)">
                <input
                  type="number"
                  min="1"
                  value={detailForm.capacity ?? ""}
                  onChange={(e) => setDetailForm((f) => f && { ...f, capacity: e.target.value ? Number(e.target.value) : null })}
                  placeholder="No limit"
                  title="Registration closes automatically once this many people/teams are confirmed. Leave blank for no limit."
                  className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-white placeholder-zinc-500"
                />
              </FormField>
              <p className="-mt-2 text-xs text-zinc-500">
                Counts confirmed registrations (plus any payment in progress in the last 20 minutes) toward this
                event. Once reached, new registrations for it are blocked automatically. Leave blank for no cap.
              </p>

              <FormField label="Description">
                <textarea
                  rows={3}
                  value={detailForm.description}
                  onChange={(e) => setDetailForm((f) => f && { ...f, description: e.target.value })}
                  className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-white"
                />
              </FormField>
              <div className="grid grid-cols-2 gap-3">
                <FormField label="Venue">
                  <input
                    value={detailForm.venue}
                    onChange={(e) => setDetailForm((f) => f && { ...f, venue: e.target.value })}
                    className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-white"
                  />
                </FormField>
                <FormField label="Duration">
                  <input
                    value={detailForm.duration}
                    onChange={(e) => setDetailForm((f) => f && { ...f, duration: e.target.value })}
                    placeholder="e.g. 3 hours (9:30 AM - 12:30 PM)"
                    className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-white"
                  />
                </FormField>
              </div>
              <FormField label="Event Date (display text)">
                <input
                  value={detailForm.event_date}
                  onChange={(e) => setDetailForm((f) => f && { ...f, event_date: e.target.value })}
                  placeholder="e.g. 11 September 2026"
                  className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-white"
                />
              </FormField>
              <FormField label="Event Day (used for schedule sorting)">
                <input
                  type="date"
                  value={detailForm.event_day}
                  onChange={(e) => setDetailForm((f) => f && { ...f, event_day: e.target.value })}
                  className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-white"
                />
              </FormField>
              <FormField label="Banner Image">
                <div className="space-y-2">
                  {detailForm.image_path && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={detailForm.image_path} alt="Banner preview" className="w-full h-32 object-cover rounded-lg border border-zinc-700" />
                  )}
                  <div className="flex items-center gap-3">
                    {imagePreview && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={imagePreview} alt="Selected preview" className="w-16 h-16 rounded-lg object-cover border border-zinc-700 shrink-0" />
                    )}
                    <div className="flex-1 space-y-2">
                      <label className="flex items-center justify-center gap-2 bg-zinc-900 border border-zinc-700 rounded-lg py-2 text-sm text-zinc-300 hover:text-white hover:border-zinc-600 cursor-pointer">
                        <Upload className="h-4 w-4" />
                        {imageFile ? imageFile.name : "Choose image"}
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => setImageFile(e.target.files?.[0] ?? null)}
                        />
                      </label>
                      {imageFile && (
                        <button
                          type="button"
                          onClick={uploadEventImage}
                          disabled={uploadingImage}
                          className="w-full bg-primary text-white py-2 rounded-lg hover:opacity-90 disabled:opacity-50 text-sm"
                        >
                          {uploadingImage ? "Uploading..." : "Upload Image"}
                        </button>
                      )}
                    </div>
                  </div>
                  <p className="text-xs text-zinc-500">Or paste image path:</p>
                  <input
                    value={detailForm.image_path}
                    onChange={(e) => setDetailForm((f) => f && { ...f, image_path: e.target.value })}
                    placeholder="/assets/example.jpg"
                    className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-white placeholder-zinc-500 text-sm"
                  />
                </div>
              </FormField>
              <FormField label="Rules & Rounds">
                <textarea
                  rows={3}
                  value={detailForm.rules}
                  onChange={(e) => setDetailForm((f) => f && { ...f, rules: e.target.value })}
                  className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-white"
                />
              </FormField>
              <FormField label="Prizes">
                <textarea
                  rows={2}
                  value={detailForm.prizes}
                  onChange={(e) => setDetailForm((f) => f && { ...f, prizes: e.target.value })}
                  className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-white"
                />
              </FormField>
              <FormField label="Budget Estimate">
                <input
                  value={detailForm.budget_estimate}
                  onChange={(e) => setDetailForm((f) => f && { ...f, budget_estimate: e.target.value })}
                  className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-white"
                />
              </FormField>
              <FormField label="Contact Name">
                <input
                  value={detailForm.contact_name}
                  onChange={(e) => setDetailForm((f) => f && { ...f, contact_name: e.target.value })}
                  className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-white"
                />
              </FormField>
              <div className="grid grid-cols-2 gap-3">
                <FormField label="Contact Phone">
                  <input
                    value={detailForm.contact_phone}
                    onChange={(e) => setDetailForm((f) => f && { ...f, contact_phone: e.target.value })}
                    className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-white"
                  />
                </FormField>
                <FormField label="Contact Email">
                  <input
                    value={detailForm.contact_email}
                    onChange={(e) => setDetailForm((f) => f && { ...f, contact_email: e.target.value })}
                    className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-white"
                  />
                </FormField>
              </div>

              {isCreating ? (
                <button
                  onClick={createEvent}
                  disabled={creatingBusy}
                  className="w-full bg-primary text-white py-2 rounded-lg hover:opacity-90 disabled:opacity-50"
                >
                  {creatingBusy ? "Creating..." : "Create Event"}
                </button>
              ) : (
                <button onClick={saveDetails} className="w-full bg-primary text-white py-2 rounded-lg hover:opacity-90">
                  Save Details
                </button>
              )}

              {!isCreating && editingEvent && (
                <div className="border-t border-zinc-800 pt-4">
                  <h4 className="text-sm font-semibold text-white mb-3">Resource Persons / Speakers</h4>
                  {speakers.length > 0 && (
                    <div className="space-y-2 mb-4">
                      {speakers.map((speaker) => (
                        <div key={speaker.id} className="flex items-start gap-3 bg-zinc-900 border border-zinc-800 rounded-lg p-3">
                          {speaker.photo_path && (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={speaker.photo_path} alt={speaker.name} className="w-12 h-12 rounded-full object-cover shrink-0" />
                          )}
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-white">{speaker.name}</p>
                            {speaker.bio && <p className="text-xs text-zinc-400 mt-0.5 line-clamp-2">{speaker.bio}</p>}
                          </div>
                          <button onClick={() => removeSpeaker(speaker.id)} className="text-red-400 hover:text-red-300 shrink-0">
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-3 space-y-2">
                    <input
                      value={speakerForm.name}
                      onChange={(e) => setSpeakerForm((f) => ({ ...f, name: e.target.value }))}
                      placeholder="Speaker name"
                      className="w-full px-3 py-2 bg-zinc-950 border border-zinc-700 rounded-lg text-white placeholder-zinc-500 text-sm"
                    />
                    <textarea
                      value={speakerForm.bio}
                      onChange={(e) => setSpeakerForm((f) => ({ ...f, bio: e.target.value }))}
                      placeholder="Short bio"
                      rows={2}
                      className="w-full px-3 py-2 bg-zinc-950 border border-zinc-700 rounded-lg text-white placeholder-zinc-500 text-sm"
                    />
                    <div className="flex items-center gap-3">
                      {speakerPhotoPreview && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={speakerPhotoPreview} alt="Selected preview" className="w-12 h-12 rounded-full object-cover border border-zinc-700 shrink-0" />
                      )}
                      <label className="flex-1 flex items-center justify-center gap-2 bg-zinc-950 border border-zinc-700 rounded-lg py-2 text-sm text-zinc-300 hover:text-white hover:border-zinc-600 cursor-pointer">
                        <Upload className="h-4 w-4" />
                        {speakerForm.photo ? speakerForm.photo.name : "Choose photo"}
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => setSpeakerForm((f) => ({ ...f, photo: e.target.files?.[0] ?? null }))}
                        />
                      </label>
                    </div>
                    <button
                      type="button"
                      onClick={addSpeaker}
                      disabled={addingSpeaker || !speakerForm.name.trim()}
                      className="w-full bg-zinc-800 text-white py-2 rounded-lg hover:bg-zinc-700 disabled:opacity-50 text-sm flex items-center justify-center gap-1"
                    >
                      <Plus className="h-3.5 w-3.5" /> {addingSpeaker ? "Adding..." : "Add speaker"}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function FormField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-xs font-medium text-zinc-400 mb-1">{label}</label>
      {children}
    </div>
  );
}
