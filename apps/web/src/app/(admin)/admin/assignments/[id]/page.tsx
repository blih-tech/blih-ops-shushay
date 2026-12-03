"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Alert, Badge, Button, Spinner, Textarea } from "@blih/ui";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { fetchAdminAssignment, reviewAdminAssignment } from "@/lib/adminApi";
import type { AdminAssignmentSubmission } from "@/types/admin";
import { getErrorMessage } from "@blih/api-client";
import { usePageTitle } from "@/hooks/usePageTitle";

function AssignmentReview() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [item, setItem] = useState<AdminAssignmentSubmission | null>(null);
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  useEffect(() => { fetchAdminAssignment(id).then((data) => { setItem(data); setFeedback(data.feedback || ""); }).catch((err) => setError(getErrorMessage(err))); }, [id]);
  async function review(status: "APPROVED" | "REJECTED") {
    setSaving(true); setError(null);
    try { setItem(await reviewAdminAssignment(id, status, feedback)); router.refresh(); }
    catch (err) { setError(getErrorMessage(err)); }
    finally { setSaving(false); }
  }
  if (!item && !error) return <div className="p-12 flex justify-center"><Spinner size="lg" /></div>;
  if (!item) return <main className="p-6"><Alert variant="error">{error}</Alert></main>;
  return <main className="w-full max-w-4xl mx-auto px-6 py-8 space-y-6">
    <div className="pb-6 border-b border-[#D9CEDF] flex items-start justify-between gap-4">
      <div><h1 className="font-display text-2xl font-bold">{item.assignment.title}</h1><p className="text-sm text-[#6E6678]">{item.assignment.lesson.course.title} · {item.user.talentProfile?.fullName || item.user.email}</p></div>
      <Badge variant={item.status === "APPROVED" ? "verified" : item.status === "REJECTED" ? "danger" : "secondary"}>{item.status}</Badge>
    </div>
    {error && <Alert variant="error">{error}</Alert>}
    <section className="bg-white border border-[#D9CEDF] rounded-xl p-6 space-y-4">
      <h2 className="font-display text-lg font-bold">Submission</h2>
      <p className="text-sm whitespace-pre-wrap">{item.content || "No written response."}</p>
      {item.fileUrl && <a className="text-sm text-[#1E5BFF] underline" href={item.fileUrl} target="_blank" rel="noreferrer">Open submitted file</a>}
      <Textarea label="Review feedback" value={feedback} onChange={(e) => setFeedback(e.target.value)} rows={5} maxLength={5000} placeholder="Explain the approval or required revision." disabled={item.status === "APPROVED"} />
      {item.status === "APPROVED" ? (
        <Alert variant="success">This assignment is approved and cannot be changed.</Alert>
      ) : (
        <div className="flex justify-end gap-3"><Button variant="destructive" disabled={saving} onClick={() => review("REJECTED")}>Request Revision</Button><Button variant="primary" isLoading={saving} onClick={() => review("APPROVED")}>Approve Assignment</Button></div>
      )}
    </section>
  </main>;
}

export default function AssignmentReviewPage() {
  usePageTitle("Review Assignment | Admin");
  return <AuthGuard allowedRoles={["ADMIN"]}><AssignmentReview /></AuthGuard>;
}
