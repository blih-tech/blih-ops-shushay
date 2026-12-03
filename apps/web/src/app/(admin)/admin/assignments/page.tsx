"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Eye } from "lucide-react";
import { Alert, Badge, Button, Pagination, Select, UniversalSearch } from "@blih/ui";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { AdminTable } from "@/components/admin/AdminTable";
import { fetchAdminAssignments } from "@/lib/adminApi";
import { getErrorMessage } from "@blih/api-client";
import type { AdminAssignmentSubmission } from "@/types/admin";
import { usePageTitle } from "@/hooks/usePageTitle";

function AssignmentList() {
  const [items, setItems] = useState<AdminAssignmentSubmission[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const load = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      const data = await fetchAdminAssignments({ page, limit: 20, search: search || undefined, status: status || undefined });
      setItems(data.submissions); setTotalPages(data.totalPages);
    } catch (err) { setError(getErrorMessage(err)); }
    finally { setLoading(false); }
  }, [page, search, status]);
  useEffect(() => { load(); }, [load]);

  return (
    <main className="w-full px-6 py-6 space-y-6">
      <div className="pb-6 border-b border-[#D9CEDF]">
        <h1 className="font-display text-2xl font-bold text-[#17131F]">Assignment Reviews</h1>
        <p className="text-sm text-[#6E6678]">Approve submitted work before course completion and certificate issuance.</p>
      </div>
      {error && <Alert variant="error">{error}</Alert>}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="flex-1"><UniversalSearch value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search learner, assignment, or course" /></div>
        <Select value={status} onChange={(e) => setStatus(e.target.value)} options={[
          { value: "", label: "All statuses" }, { value: "PENDING", label: "Pending" },
          { value: "APPROVED", label: "Approved" }, { value: "REJECTED", label: "Rejected" },
        ]} />
      </div>
      <AdminTable<AdminAssignmentSubmission>
        loading={loading}
        data={items}
        rowKey={(item) => item.id}
        emptyTitle="No assignment submissions found"
        columns={[
          { key: "learner", header: "Learner", render: (item) => item.user.talentProfile?.fullName || item.user.email },
          { key: "course", header: "Course", render: (item) => item.assignment.lesson.course.title },
          { key: "assignment", header: "Assignment", render: (item) => item.assignment.title },
          { key: "status", header: "Status", render: (item) => <Badge variant={item.status === "APPROVED" ? "verified" : item.status === "REJECTED" ? "danger" : "secondary"}>{item.status}</Badge> },
          { key: "submitted", header: "Submitted", render: (item) => new Date(item.createdAt).toLocaleDateString() },
          { key: "actions", header: "", render: (item) => <Link href={`/admin/assignments/${item.id}`}><Button size="sm" variant="outline" leftIcon={<Eye className="h-4 w-4" />}>Review</Button></Link> },
        ]}
      />
      <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />
    </main>
  );
}

export default function AdminAssignmentsPage() {
  usePageTitle("Assignment Reviews | Admin");
  return <AuthGuard allowedRoles={["ADMIN"]}><AssignmentList /></AuthGuard>;
}
