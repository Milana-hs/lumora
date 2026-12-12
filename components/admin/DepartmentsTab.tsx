"use client";

import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import type { DepartmentRow } from "@/types/db";

export default function DepartmentsTab() {
  const [departments, setDepartments] = useState<DepartmentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [newDept, setNewDept] = useState({ name: "", description: "" });

  const fetchData = async () => {
    const res = await fetch("/api/admin/departments");
    const json = await res.json();
    if (json.success) setDepartments(json.data as DepartmentRow[]);
    setLoading(false);
  };

  const load = () => {
    setLoading(true);
    fetchData();
  };

  useEffect(() => {
    fetch("/api/admin/departments")
      .then((res) => res.json())
      .then((json) => {
        if (json.success) setDepartments(json.data as DepartmentRow[]);
        setLoading(false);
      });
  }, []);

  const addDepartment = async () => {
    if (!newDept.name.trim()) return;
    const fd = new FormData();
    fd.append("name", newDept.name.trim());
    fd.append("description", newDept.description.trim());
    const res = await fetch("/api/admin/departments", { method: "POST", body: fd });
    const result = await res.json();
    if (result.success) {
      setNewDept({ name: "", description: "" });
      setShowAdd(false);
      load();
    } else {
      alert(result.error ?? "Could not add department");
    }
  };

  const updateDescription = async (id: string, description: string) => {
    const fd = new FormData();
    fd.append("description", description);
    await fetch(`/api/admin/departments/${id}`, { method: "PATCH", body: fd });
  };

  const updateName = async (id: string, name: string, previousName: string) => {
    if (!name.trim() || name === previousName) return;
    const fd = new FormData();
    fd.append("name", name.trim());
    await fetch(`/api/admin/departments/${id}`, { method: "PATCH", body: fd });
    load();
  };

  const uploadImage = async (id: string, file: File) => {
    const fd = new FormData();
    fd.append("image", file);
    await fetch(`/api/admin/departments/${id}`, { method: "PATCH", body: fd });
    load();
  };

  const remove = async (id: string) => {
    if (!confirm("Delete this department? Events keep their own department name field.")) return;
    await fetch(`/api/admin/departments/${id}`, { method: "DELETE" });
    load();
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-semibold text-white">Departments ({departments.length})</h2>
        <button onClick={() => setShowAdd((v) => !v)} className="flex items-center gap-2 bg-primary text-white px-4 py-2 rounded-lg hover:opacity-90">
          <Plus className="h-4 w-4" /> Add Department
        </button>
      </div>

      {showAdd && (
        <div className="bg-zinc-950 rounded-lg border border-zinc-800 p-4 mb-6 space-y-3">
          <input
            value={newDept.name}
            onChange={(e) => setNewDept((v) => ({ ...v, name: e.target.value }))}
            placeholder="Department name"
            className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-white placeholder-zinc-500"
          />
          <textarea
            value={newDept.description}
            onChange={(e) => setNewDept((v) => ({ ...v, description: e.target.value }))}
            placeholder="Short description"
            rows={2}
            className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-white placeholder-zinc-500"
          />
          <button onClick={addDepartment} className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700">
            Save
          </button>
        </div>
      )}

      {loading ? (
        <div className="text-center py-12 text-zinc-500">Loading...</div>
      ) : (
        <div className="space-y-3">
          {departments.map((dept) => (
            <div key={dept.id} className="bg-zinc-950 border border-zinc-800 rounded-lg p-4 flex flex-col sm:flex-row gap-4">
              {dept.image_path && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={dept.image_path} alt={dept.name} className="w-full sm:w-32 h-20 object-cover rounded" />
              )}
              <div className="flex-1">
                <div className="flex items-center justify-between gap-2">
                  <input
                    defaultValue={dept.name}
                    onBlur={(e) => updateName(dept.id, e.target.value, dept.name)}
                    className="flex-1 px-2 py-1 bg-transparent border border-transparent hover:border-zinc-700 focus:border-zinc-700 rounded font-semibold text-white"
                  />
                  <button onClick={() => remove(dept.id)} className="text-red-400 hover:text-red-300 shrink-0">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <textarea
                  defaultValue={dept.description ?? ""}
                  onBlur={(e) => updateDescription(dept.id, e.target.value)}
                  rows={2}
                  className="w-full mt-2 px-2 py-1 bg-zinc-900 border border-zinc-700 rounded text-sm text-white"
                />
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => e.target.files?.[0] && uploadImage(dept.id, e.target.files[0])}
                  className="mt-2 text-xs text-zinc-400"
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
