"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Alert, Button, Input, Select, Textarea } from "@blih/ui";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { createAdminNotification } from "@/lib/adminApi";
import { getErrorMessage } from "@blih/api-client";
import { usePageTitle } from "@/hooks/usePageTitle";

function NotificationForm() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [type, setType] = useState("ADMIN_MESSAGE");
  const [audience, setAudience] = useState<"ALL" | "TALENT" | "COMPANY" | "ADMIN" | "USER">("ALL");
  const [userId, setUserId] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true); setError(null);
    try {
      await createAdminNotification({ title, message, type, audience, userId: audience === "USER" ? userId : undefined });
      router.push("/admin/notifications");
    } catch (err) { setError(getErrorMessage(err)); setSaving(false); }
  }

  return (
    <main className="w-full max-w-3xl mx-auto px-6 py-8 space-y-6">
      <div className="pb-6 border-b border-[#D9CEDF]">
        <h1 className="font-display text-2xl font-bold text-[#17131F]">Send Notification</h1>
        <p className="text-sm text-[#6E6678]">Deliver an in-app message to an account or audience.</p>
      </div>
      {error && <Alert variant="error">{error}</Alert>}
      <form onSubmit={submit} className="bg-white border border-[#D9CEDF] rounded-xl p-6 space-y-5">
        <Input label="Title" value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={120} />
        <Textarea label="Message" value={message} onChange={(e) => setMessage(e.target.value)} required rows={6} maxLength={1000} />
        <Input label="Notification type" value={type} onChange={(e) => setType(e.target.value)} required maxLength={64} />
        <Select label="Audience" value={audience} onChange={(e) => setAudience(e.target.value as typeof audience)} options={[
          { value: "ALL", label: "All active users" }, { value: "TALENT", label: "Talents" },
          { value: "COMPANY", label: "Companies" }, { value: "ADMIN", label: "Administrators" },
          { value: "USER", label: "One user" },
        ]} />
        {audience === "USER" && <Input label="User ID" value={userId} onChange={(e) => setUserId(e.target.value)} required />}
        <div className="flex justify-end gap-3">
          <Button type="button" variant="outline" onClick={() => router.back()}>Cancel</Button>
          <Button type="submit" variant="primary" isLoading={saving}>Send Notification</Button>
        </div>
      </form>
    </main>
  );
}

export default function NewNotificationPage() {
  usePageTitle("Send Notification | Admin");
  return <AuthGuard allowedRoles={["ADMIN"]}><NotificationForm /></AuthGuard>;
}
