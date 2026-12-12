"use client";

import { useEffect, useState } from "react";
import { Upload } from "lucide-react";

const HOMEPAGE_IMAGE_KEY = "homepage_brochure_image";
const GUEST_PHOTO_KEY = "live_show_guest_photo";

export default function SettingsTab() {
  const [settings, setSettings] = useState<Record<string, string | null>>({});
  const [loading, setLoading] = useState(true);
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);

  const load = () => {
    setLoading(true);
    fetch("/api/admin/settings")
      .then((res) => res.json())
      .then((json) => {
        if (json.success) setSettings(json.data as Record<string, string | null>);
        setLoading(false);
      });
  };

  useEffect(load, []);

  const uploadImage = async (key: string, file: File) => {
    setUploadingKey(key);
    const formData = new FormData();
    formData.set("key", key);
    formData.set("image", file);
    const res = await fetch("/api/admin/settings/image", { method: "POST", body: formData });
    const result = await res.json();
    setUploadingKey(null);
    if (!result.success) {
      alert(result.error ?? "Could not upload image");
      return;
    }
    load();
  };

  if (loading) return <div className="text-center py-12 text-zinc-500">Loading...</div>;

  return (
    <div>
      <h2 className="text-xl font-semibold text-white mb-6">Site Settings</h2>

      <div className="flex flex-wrap gap-5">
        <ImageSettingCard
          title="Homepage Pass / Brochure Image"
          description="Shown in a dedicated section on the homepage. Replace it any time — no code deploy needed."
          imageKey={HOMEPAGE_IMAGE_KEY}
          currentImage={settings[HOMEPAGE_IMAGE_KEY]}
          uploading={uploadingKey === HOMEPAGE_IMAGE_KEY}
          onUpload={uploadImage}
        />
        <ImageSettingCard
          title="Live Show Guest — Revealed Photo"
          description={
            'The real photo shown when a visitor clicks "Reveal" on the Special Guest card. The default silhouette graphic is only a teaser, not this photo with a filter — upload the actual photo here for the reveal to show a real face.'
          }
          imageKey={GUEST_PHOTO_KEY}
          currentImage={settings[GUEST_PHOTO_KEY]}
          uploading={uploadingKey === GUEST_PHOTO_KEY}
          onUpload={uploadImage}
        />
      </div>
    </div>
  );
}

function ImageSettingCard({
  title,
  description,
  imageKey,
  currentImage,
  uploading,
  onUpload,
}: {
  title: string;
  description: string;
  imageKey: string;
  currentImage: string | null | undefined;
  uploading: boolean;
  onUpload: (key: string, file: File) => void;
}) {
  return (
    <div className="bg-zinc-950 rounded-lg border border-zinc-800 p-5 w-full max-w-lg">
      <h3 className="text-sm font-semibold text-white mb-1">{title}</h3>
      <p className="text-xs text-zinc-500 mb-4">{description}</p>
      {currentImage && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={currentImage} alt={title} className="w-full max-h-64 object-contain rounded-lg border border-zinc-800 mb-4 bg-zinc-900" />
      )}
      <label className="flex items-center justify-center gap-2 bg-zinc-900 border border-zinc-700 rounded-lg py-2.5 text-sm text-zinc-300 hover:text-white hover:border-zinc-600 cursor-pointer">
        <Upload className="h-4 w-4" />
        {uploading ? "Uploading..." : "Upload new image"}
        <input
          type="file"
          accept="image/*"
          className="hidden"
          disabled={uploading}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onUpload(imageKey, file);
            e.target.value = "";
          }}
        />
      </label>
    </div>
  );
}
