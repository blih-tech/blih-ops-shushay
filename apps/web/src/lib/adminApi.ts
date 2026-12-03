import type {
  AdminStats,
  AdminUserListResponse,
  AdminTalentListResponse,
  AdminCompanyListResponse,
  AdminJobListResponse,
  AdminJobDetail,
  AdminApplicationListResponse,
  AdminPaymentListResponse,
  AdminSubscriptionListResponse,
  AdminCertificateListResponse,
  AdminNotificationListResponse,
  AdminUserDetail,
  AdminTalentDetail,
  AdminCompanyDetail,
  AdminApplicationDetail,
  AdminPaymentDetail,
  AdminSubscriptionDetail,
  AdminCertificateDetail,
  AdminNotificationDetail,
} from "../types/admin";
import { apiFetch, buildQueryString } from "./api";

// ─── Dashboard Stats ──────────────────────────────────────────────────────────

export async function fetchAdminStats(): Promise<AdminStats> {
  return apiFetch<AdminStats>("/admin/stats");
}

// ─── Users ────────────────────────────────────────────────────────────────────

export async function fetchAdminUsers(params?: {
  page?: number;
  limit?: number;
  search?: string;
  role?: string;
}): Promise<AdminUserListResponse> {
  return apiFetch<AdminUserListResponse>(`/admin/users${buildQueryString(params ?? {})}`);
}

export async function deleteAdminUser(userId: string): Promise<{ success: boolean }> {
  return apiFetch<{ success: boolean }>(`/admin/users/${userId}`, {
    method: "DELETE",
  });
}

export async function createAdminUser(email: string): Promise<{
  id: string;
  email: string;
  role: string;
  createdAt: string;
  inviteLink?: string;
}> {
  return apiFetch(`/admin/users/create-admin`, {
    method: "POST",
    body: JSON.stringify({ email }),
  });
}

export async function resendAdminUserInvite(userId: string): Promise<{
  success: boolean;
  email: string;
  role: string;
  inviteLink?: string;
}> {
  return apiFetch(`/admin/users/${userId}/resend-invite`, {
    method: "POST",
  });
}

export async function updateAdminUserStatus(
  userId: string,
  isActive: boolean,
): Promise<{ id: string; isActive: boolean }> {
  return apiFetch(`/admin/users/${userId}/status`, {
    method: "PATCH",
    body: JSON.stringify({ isActive }),
  });
}

export async function updateAdminUserRole(
  userId: string,
  role: string,
): Promise<{ id: string; role: string }> {
  return apiFetch(`/admin/users/${userId}/role`, {
    method: "PATCH",
    body: JSON.stringify({ role }),
  });
}

export async function grantAdminSkillsAccess(
  userId: string,
  courseId?: string,
): Promise<{ alreadyGranted: boolean; enrollment?: any }> {
  return apiFetch(`/admin/users/${userId}/skills-access`, {
    method: "POST",
    body: courseId ? JSON.stringify({ courseId }) : undefined,
  });
}

export async function revokeAdminSkillsAccess(
  userId: string,
  courseId?: string,
): Promise<{ success: boolean }> {
  return apiFetch<{ success: boolean }>(`/admin/users/${userId}/skills-access`, {
    method: "DELETE",
    body: courseId ? JSON.stringify({ courseId }) : undefined,
  });
}

// ─── Talents ──────────────────────────────────────────────────────────────────

export async function fetchAdminTalents(params?: {
  page?: number;
  limit?: number;
  search?: string;
}): Promise<AdminTalentListResponse> {
  const result = await apiFetch<AdminTalentListResponse>(`/admin/talents${buildQueryString(params ?? {})}`);
  // Support legacy callers that expect a flat array — handle both shapes
  if (Array.isArray(result)) {
    return { talents: result as any, total: (result as any).length, page: 1, limit: 50, totalPages: 1 };
  }
  return result;
}

// ─── Companies ────────────────────────────────────────────────────────────────

export async function fetchAdminCompanies(params?: {
  page?: number;
  limit?: number;
  search?: string;
  subscriptionStatus?: string;
}): Promise<AdminCompanyListResponse> {
  const result = await apiFetch<AdminCompanyListResponse>(`/admin/companies${buildQueryString(params ?? {})}`);
  if (Array.isArray(result)) {
    return { companies: result as any, total: (result as any).length, page: 1, limit: 50, totalPages: 1 };
  }
  return result;
}

// ─── Jobs ─────────────────────────────────────────────────────────────────────

export async function fetchAdminJobs(params?: {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  employmentType?: string;
  experienceLevel?: string;
}): Promise<AdminJobListResponse> {
  return apiFetch<AdminJobListResponse>(`/admin/jobs${buildQueryString(params ?? {})}`);
}

export async function fetchAdminJobById(jobId: string): Promise<AdminJobDetail> {
  return apiFetch<AdminJobDetail>(`/admin/jobs/${jobId}`);
}

export async function updateAdminJobStatus(
  jobId: string,
  status: "ACTIVE" | "CLOSED",
): Promise<any> {
  return apiFetch(`/admin/jobs/${jobId}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
}

export async function deleteAdminJob(jobId: string): Promise<{ message: string }> {
  return apiFetch<{ message: string }>(`/admin/jobs/${jobId}`, {
    method: "DELETE",
  });
}

// ─── Applications ─────────────────────────────────────────────────────────────

export async function fetchAdminApplications(params?: {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
}): Promise<AdminApplicationListResponse> {
  return apiFetch<AdminApplicationListResponse>(`/admin/applications${buildQueryString(params ?? {})}`);
}

// ─── Payments ─────────────────────────────────────────────────────────────────

export async function fetchAdminPayments(params?: {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  paymentType?: string;
}): Promise<AdminPaymentListResponse> {
  return apiFetch<AdminPaymentListResponse>(`/admin/payments${buildQueryString(params ?? {})}`);
}

// ─── Subscriptions ────────────────────────────────────────────────────────────

export async function fetchAdminSubscriptions(params?: {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
}): Promise<AdminSubscriptionListResponse> {
  return apiFetch<AdminSubscriptionListResponse>(`/admin/subscriptions${buildQueryString(params ?? {})}`);
}

// ─── Certificates ─────────────────────────────────────────────────────────────

export async function fetchAdminCertificates(params?: {
  page?: number;
  limit?: number;
  search?: string;
  courseId?: string;
}): Promise<AdminCertificateListResponse> {
  return apiFetch<AdminCertificateListResponse>(`/admin/certificates${buildQueryString(params ?? {})}`);
}

export async function deleteAdminCertificate(certId: string): Promise<{ message: string }> {
  return apiFetch<{ message: string }>(`/admin/certificates/${certId}`, {
    method: "DELETE",
  });
}

// ─── Notifications ────────────────────────────────────────────────────────────

export async function fetchAdminNotifications(params?: {
  page?: number;
  limit?: number;
  search?: string;
  type?: string;
  read?: string;
}): Promise<AdminNotificationListResponse> {
  return apiFetch<AdminNotificationListResponse>(`/admin/notifications${buildQueryString(params ?? {})}`);
}

// ─── Single Item Fetchers ──────────────────────────────────────────────────────

export async function fetchAdminUserById(userId: string): Promise<AdminUserDetail> {
  return apiFetch<AdminUserDetail>(`/admin/users/${userId}`);
}

export async function fetchAdminTalentById(talentId: string): Promise<AdminTalentDetail> {
  return apiFetch<AdminTalentDetail>(`/admin/talents/${talentId}`);
}

export async function fetchAdminCompanyById(companyId: string): Promise<AdminCompanyDetail> {
  return apiFetch<AdminCompanyDetail>(`/admin/companies/${companyId}`);
}

export async function fetchAdminApplicationById(appId: string): Promise<AdminApplicationDetail> {
  return apiFetch<AdminApplicationDetail>(`/admin/applications/${appId}`);
}

export async function fetchAdminPaymentById(paymentId: string): Promise<AdminPaymentDetail> {
  return apiFetch<AdminPaymentDetail>(`/admin/payments/${paymentId}`);
}

export async function fetchAdminSubscriptionById(subId: string): Promise<AdminSubscriptionDetail> {
  return apiFetch<AdminSubscriptionDetail>(`/admin/subscriptions/${subId}`);
}

export async function fetchAdminCertificateById(certId: string): Promise<AdminCertificateDetail> {
  return apiFetch<AdminCertificateDetail>(`/admin/certificates/${certId}`);
}

export async function fetchAdminNotificationById(id: string): Promise<AdminNotificationDetail> {
  return apiFetch<AdminNotificationDetail>(`/admin/notifications/${id}`);
}

export function reconcileAdminPayment(paymentId: string) {
  return apiFetch(`/admin/payments/${paymentId}/reconcile`, { method: "POST" });
}

export function updateAdminSubscription(subId: string, action: "ACTIVATE" | "EXTEND" | "CANCEL", days?: number) {
  return apiFetch<AdminSubscriptionDetail>(`/admin/subscriptions/${subId}`, {
    method: "PATCH",
    body: JSON.stringify({ action, days }),
  });
}

export function createAdminNotification(data: {
  title: string; message: string; type?: string;
  audience: "ALL" | "TALENT" | "COMPANY" | "ADMIN" | "USER"; userId?: string;
}) {
  return apiFetch<{ sent: number }>("/admin/notifications", { method: "POST", body: JSON.stringify(data) });
}

export function fetchAdminAssignments(params?: { page?: number; limit?: number; search?: string; status?: string }) {
  return apiFetch<import("@/types/admin").AdminAssignmentListResponse>(`/admin/assignments${buildQueryString(params ?? {})}`);
}

export function fetchAdminAssignment(id: string) {
  return apiFetch<import("@/types/admin").AdminAssignmentSubmission>(`/admin/assignments/${id}`);
}

export function reviewAdminAssignment(id: string, status: "APPROVED" | "REJECTED", feedback?: string) {
  return apiFetch<import("@/types/admin").AdminAssignmentSubmission>(`/admin/assignments/${id}/review`, {
    method: "PATCH", body: JSON.stringify({ status, feedback }),
  });
}
