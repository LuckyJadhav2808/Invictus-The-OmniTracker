"use client";

import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/components/shared/AuthProvider";
import { useRouter } from "next/navigation";
import {
  getRegisteredUsers,
  customDeleteUser,
  customUpdateUser,
  customRegisterUser,
  getReportedIssues,
  createReportedIssue,
  updateIssueStatus,
  deleteReportedIssue,
  getGlobalAnnouncement,
  setGlobalAnnouncement,
  clearGlobalAnnouncement,
  getAuditLogs,
  addAuditLog,
  type IssueReport,
  type GlobalAnnouncement,
  type AuditLogItem,
} from "@/lib/custom-auth";
import { type User } from "@/types";
import { strobiToast } from "@/lib/utils/toasts";
import {
  ShieldAlert,
  Users,
  AlertTriangle,
  Plus,
  Search,
  Trash2,
  ShieldCheck,
  UserCheck,
  Lock,
  Megaphone,
  History,
  HardDrive,
  Shield,
  Edit3,
  Zap,
  ArrowLeft,
} from "lucide-react";
import { InAppCicdPanel } from "@/components/admin/InAppCicdPanel";
import { ResponsiveFormContainer } from "@/components/shared/ResponsiveFormContainer";
import { NeobrutalistSelect } from "@/components/shared/NeobrutalistSelect";
import { DeleteConfirmationModal } from "@/components/shared/DeleteConfirmationModal";
import { StrobiCompanion } from "@/components/mascot/StrobiCompanion";
import { soundFX } from "@/components/shared/SoundFX";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

type AdminUser = User & { status?: "active" | "suspended" };

export default function AdminDashboardPage() {
  const { user, isAdmin, loading } = useAuth();
  const router = useRouter();

  const [usersList, setUsersList] = useState<AdminUser[]>([]);
  const [issuesList, setIssuesList] = useState<IssueReport[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>([]);
  const [announcement, setAnnouncement] = useState<GlobalAnnouncement | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState<"users" | "issues" | "audit_announcements" | "cicd">("users");

  // Announcement Form State
  const [announcementMsg, setAnnouncementMsg] = useState("");
  const [announcementType, setAnnouncementType] = useState<GlobalAnnouncement["type"]>("info");

  // New User Modal State
  const [isAddUserOpen, setIsAddUserOpen] = useState(false);
  const [newEmail, setNewEmail] = useState("");
  const [newName, setNewName] = useState("");
  const [newPassword, setNewPassword] = useState("");

  // New Issue Modal State
  const [isAddIssueOpen, setIsAddIssueOpen] = useState(false);
  const [issueTitle, setIssueTitle] = useState("");
  const [issueDesc, setIssueDesc] = useState("");
  const [issueCategory, setIssueCategory] = useState<IssueReport["category"]>("bug");
  const [issueSeverity, setIssueSeverity] = useState<IssueReport["severity"]>("medium");

  // Edit User Modal State
  const [editingUser, setEditingUser] = useState<AdminUser | null>(null);
  const [editName, setEditName] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [editPassword, setEditPassword] = useState("");

  // Delete User Modal & Storage States
  const [deletingUserId, setDeletingUserId] = useState<string | null>(null);
  const [storageKB, setStorageKB] = useState(0);

  const isAuthorized = Boolean(isAdmin && user?.uid && user?.email);

  const getAdminHeaders = useCallback((): HeadersInit => {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };
    if (user?.email) headers["x-admin-email"] = user.email;
    if (user?.uid) headers["x-admin-uid"] = user.uid;
    return headers;
  }, [user]);

  const actorLabel = user?.email || "admin";

  const refreshData = useCallback(async () => {
    if (!isAuthorized) return;

    try {
      const res = await fetch("/api/admin/users", { headers: getAdminHeaders() });
      if (res.ok) {
        const mongoUsers = (await res.json()) as AdminUser[];
        setUsersList(mongoUsers);
      } else {
        setUsersList(getRegisteredUsers() as AdminUser[]);
      }
    } catch {
      setUsersList(getRegisteredUsers() as AdminUser[]);
    }

    try {
      const res = await fetch("/api/admin/issues", { headers: getAdminHeaders() });
      if (res.ok) {
        const mongoIssues = (await res.json()) as IssueReport[];
        setIssuesList(mongoIssues);
      } else {
        setIssuesList(getReportedIssues());
      }
    } catch {
      setIssuesList(getReportedIssues());
    }

    setAuditLogs(getAuditLogs());
    try {
      const res = await fetch("/api/admin/announcement", { headers: getAdminHeaders() });
      if (res.ok) {
        const mongoAnn = (await res.json()) as GlobalAnnouncement | null;
        setAnnouncement(mongoAnn);
        if (mongoAnn?.message) {
          setAnnouncementMsg(mongoAnn.message);
          setAnnouncementType(mongoAnn.type || "info");
        }
      } else {
        const activeAnn = getGlobalAnnouncement();
        setAnnouncement(activeAnn);
        if (activeAnn) {
          setAnnouncementMsg(activeAnn.message);
          setAnnouncementType(activeAnn.type);
        }
      }
    } catch {
      const activeAnn = getGlobalAnnouncement();
      setAnnouncement(activeAnn);
      if (activeAnn) {
        setAnnouncementMsg(activeAnn.message);
        setAnnouncementType(activeAnn.type);
      }
    }

    let totalBytes = 0;
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key) {
        totalBytes += (key.length + (localStorage.getItem(key)?.length || 0)) * 2;
      }
    }
    setStorageKB(Math.round(totalBytes / 1024));
  }, [isAuthorized, getAdminHeaders]);

  useEffect(() => {
    if (isAuthorized) {
      refreshData();
    }
  }, [isAuthorized, refreshData]);

  if (loading) {
    return (
      <div className="min-h-[100dvh] w-full bg-[var(--pastel-lavender)] flex items-center justify-center p-6">
        <div className="rounded-full bg-white px-6 py-3.5 shadow-[0_8px_24px_rgba(27,25,23,0.08)] flex items-center gap-3 text-[14px] font-semibold text-[#1B1917]">
          <ShieldCheck className="size-4.5 animate-pulse" />
          <span>Verifying admin access…</span>
        </div>
      </div>
    );
  }

  if (!isAuthorized) {
    return (
      <div className="min-h-[100dvh] w-full bg-[var(--pastel-lavender)] p-6 flex items-center justify-center">
        <div className="max-w-md w-full rounded-[28px] bg-white p-8 shadow-[0_14px_34px_rgba(27,25,23,0.1)] text-center space-y-4">
          <div className="size-16 rounded-full bg-[var(--pastel-coral)] flex items-center justify-center mx-auto text-[#1B1917]">
            <ShieldAlert className="size-7" />
          </div>
          <h2 className="font-heading text-[32px] leading-none text-[#1B1917]">
            Access Restricted
          </h2>
          <p className="text-[14px] text-[#57524C] leading-relaxed">
            This admin panel is reserved for authorized administrator accounts.
          </p>
          <button
            type="button"
            onClick={() => router.push("/today")}
            className="w-full h-11 rounded-full bg-[#1B1917] text-[#FAF7F2] text-[14px] font-semibold cursor-pointer active:scale-95 transition-transform"
          >
            Back to Today
          </button>
        </div>
      </div>
    );
  }

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEmail || !newName || !newPassword) return;
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: getAdminHeaders(),
        body: JSON.stringify({ email: newEmail, displayName: newName, password: newPassword }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error || "Failed to create user");

      await customRegisterUser({ email: newEmail, displayName: newName, password: newPassword }).catch(() => {});
      addAuditLog("CREATE_USER", actorLabel, `Created account for ${newName} (${newEmail}).`);
      strobiToast.success(`Created account for ${newName}`);
      setNewEmail("");
      setNewName("");
      setNewPassword("");
      setIsAddUserOpen(false);
      refreshData();
    } catch (err) {
      strobiToast.error(err instanceof Error ? err.message : "Failed to create user");
    }
  };

  const handleToggleUserRole = async (u: AdminUser) => {
    if (u.uid === user?.uid) {
      strobiToast.error("You cannot change your own admin role.");
      return;
    }
    const newRole = u.role === "admin" ? "user" : "admin";
    try {
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: getAdminHeaders(),
        body: JSON.stringify({ uid: u.uid, role: newRole }),
      });
      if (!res.ok) throw new Error("Failed to update role");

      customUpdateUser(u.uid, { role: newRole });
      addAuditLog("UPDATE_ROLE", actorLabel, `Updated role for ${u.displayName} to ${newRole}.`);
      strobiToast.success(`${u.displayName} is now ${newRole.toUpperCase()}`);
      refreshData();
    } catch (err) {
      strobiToast.error(err instanceof Error ? err.message : "Failed to update role");
    }
  };

  const handleToggleUserStatus = async (u: AdminUser) => {
    if (u.uid === user?.uid) {
      strobiToast.error("You cannot suspend your own account.");
      return;
    }
    const newStatus = u.status === "suspended" ? "active" : "suspended";
    try {
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: getAdminHeaders(),
        body: JSON.stringify({ uid: u.uid, status: newStatus }),
      });
      if (!res.ok) throw new Error("Failed to update status");

      addAuditLog("UPDATE_STATUS", actorLabel, `Set status for ${u.displayName} to ${newStatus}.`);
      strobiToast.success(`${u.displayName} set to ${newStatus}`);
      refreshData();
    } catch (err) {
      strobiToast.error(err instanceof Error ? err.message : "Failed to update status");
    }
  };

  const handleSaveUserEdits = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    try {
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: getAdminHeaders(),
        body: JSON.stringify({
          uid: editingUser.uid,
          displayName: editName,
          email: editEmail,
          newPassword: editPassword || undefined,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error || "Failed to update user");

      addAuditLog("EDIT_USER", actorLabel, `Updated ${editName} (${editEmail}).`);
      strobiToast.success(`Updated ${editName}`);
      setEditingUser(null);
      setEditName("");
      setEditEmail("");
      setEditPassword("");
      refreshData();
    } catch (err) {
      strobiToast.error(err instanceof Error ? err.message : "Failed to update user");
    }
  };

  const handleCreateIssue = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!issueTitle) return;
    try {
      const res = await fetch("/api/admin/issues", {
        method: "POST",
        headers: getAdminHeaders(),
        body: JSON.stringify({
          title: issueTitle,
          description: issueDesc,
          category: issueCategory,
          severity: issueSeverity,
          reportedBy: actorLabel,
        }),
      });
      if (!res.ok) throw new Error("Failed to create issue");

      createReportedIssue({
        title: issueTitle,
        description: issueDesc,
        category: issueCategory,
        severity: issueSeverity,
        status: "open",
        reportedBy: actorLabel,
      });

      addAuditLog("REPORT_ISSUE", actorLabel, `Logged issue: ${issueTitle}`);
      strobiToast.success("Issue added to board");
      setIssueTitle("");
      setIssueDesc("");
      setIsAddIssueOpen(false);
      refreshData();
    } catch (err) {
      strobiToast.error(err instanceof Error ? err.message : "Failed to create issue");
    }
  };

  const confirmDeleteUser = async () => {
    if (!deletingUserId) return;
    try {
      const res = await fetch(`/api/admin/users?uid=${deletingUserId}`, {
        method: "DELETE",
        headers: getAdminHeaders(),
      });
      if (!res.ok) throw new Error("Failed to delete user");

      customDeleteUser(deletingUserId);
      addAuditLog("DELETE_USER", actorLabel, `Deleted user ID ${deletingUserId}.`);
      strobiToast.success("User deleted");
      refreshData();
    } catch (err) {
      strobiToast.error(err instanceof Error ? err.message : "Could not delete user");
    } finally {
      setDeletingUserId(null);
    }
  };

  const handleSaveAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (!announcementMsg.trim()) {
        await fetch("/api/admin/announcement", {
          method: "POST",
          headers: getAdminHeaders(),
          body: JSON.stringify({ clear: true }),
        });
        clearGlobalAnnouncement();
        addAuditLog("CLEAR_ANNOUNCEMENT", actorLabel, "Cleared global announcement.");
        strobiToast.success("Announcement cleared");
      } else {
        await fetch("/api/admin/announcement", {
          method: "POST",
          headers: getAdminHeaders(),
          body: JSON.stringify({
            message: announcementMsg.trim(),
            type: announcementType,
            createdBy: actorLabel,
          }),
        });
        setGlobalAnnouncement(announcementMsg.trim(), true, announcementType, actorLabel);
        addAuditLog("BROADCAST_ANNOUNCEMENT", actorLabel, `Published: "${announcementMsg.trim()}"`);
        strobiToast.success("Announcement published");
      }
      refreshData();
    } catch (err) {
      strobiToast.error(err instanceof Error ? err.message : "Failed to update announcement");
    }
  };

  const filteredUsers = usersList.filter(
    (u) =>
      u.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.displayName.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const openIssuesCount = issuesList.filter((i) => i.status === "open").length;

  return (
    <div className="min-h-[100dvh] w-full bg-[var(--pastel-lavender)] text-[#1B1917] pb-28 lg:pb-12">
      <div className="mx-auto w-full max-w-[1040px] px-5 sm:px-8 pt-4 flex flex-col gap-6">
        {/* Top Bar */}
        <header className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              soundFX.playPop();
              router.push("/today");
            }}
            className="h-10 px-4 rounded-full bg-white text-[#1B1917] text-[13.5px] font-semibold inline-flex items-center gap-2 shadow-[0_2px_8px_rgba(23,21,19,0.06)] cursor-pointer"
          >
            <ArrowLeft className="size-4" />
            <span>Today</span>
          </button>

          <button
            type="button"
            onClick={() => router.push("/profile")}
            className="h-10 px-4 rounded-full bg-white text-[#1B1917] text-[13px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <UserCheck className="size-4" />
            <span>My Profile</span>
          </button>
        </header>

        {/* Hero Heading */}
        <section className="flex items-center justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-white text-[#1B1917] font-mono text-[11px] font-semibold">
              <ShieldCheck className="size-3.5" />
              System Admin
            </span>
            <h1 className="font-heading text-[44px] sm:text-[52px] leading-[0.95] tracking-[-0.02em] text-[#1B1917]">
              Control Panel
            </h1>
            <p className="font-mono text-[12.5px] text-[#1B1917]/75 truncate">
              {user?.email}
            </p>
          </div>
          <div className="rotate-6 shrink-0">
            <StrobiCompanion size={64} gear="tasks" state="focus" />
          </div>
        </section>

        {/* 4 Telemetry Cards */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          {[
            { label: "Registered Users", val: usersList.length, sub: "Accounts", icon: Users },
            { label: "Open Issues", val: openIssuesCount, sub: `${issuesList.length} total`, icon: AlertTriangle },
            { label: "Local Storage", val: `${storageKB} KB`, sub: "Client cache", icon: HardDrive },
            { label: "Security", val: "Active", sub: "Audit trail on", icon: Lock },
          ].map((stat) => {
            const Icon = stat.icon;
            return (
              <div key={stat.label} className="rounded-[24px] bg-white p-5 space-y-1.5">
                <div className="flex items-center justify-between text-[#57524C]">
                  <span className="text-[12.5px] font-medium">{stat.label}</span>
                  <Icon className="size-4" />
                </div>
                <p className="font-heading text-[34px] leading-none text-[#1B1917] tabular-nums">
                  {stat.val}
                </p>
                <p className="text-[12px] text-[#57524C]">{stat.sub}</p>
              </div>
            );
          })}
        </section>

        {/* Pill Tabs + Primary Action */}
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <nav className="flex items-center gap-1 rounded-full bg-white p-1 overflow-x-auto no-scrollbar">
            {([
              { id: "users", label: `Users (${usersList.length})`, icon: Users },
              { id: "issues", label: `Issues (${issuesList.length})`, icon: AlertTriangle },
              { id: "audit_announcements", label: "Announcements", icon: Megaphone },
              { id: "cicd", label: "CI/CD", icon: Zap },
            ] as const).map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    soundFX.playPop();
                    setActiveTab(t.id);
                  }}
                  className={cn(
                    "h-9 px-4 rounded-full text-[13px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors shrink-0",
                    activeTab === t.id ? "bg-[#1B1917] text-white" : "text-[#57524C] hover:text-[#1B1917]"
                  )}
                >
                  <Icon className="size-3.5" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </nav>

          {activeTab === "users" && (
            <button
              type="button"
              onClick={() => setIsAddUserOpen(true)}
              className="h-10 px-4 rounded-full bg-[#1B1917] text-[#FAF7F2] text-[13px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="size-4" />
              <span>Add User</span>
            </button>
          )}
          {activeTab === "issues" && (
            <button
              type="button"
              onClick={() => setIsAddIssueOpen(true)}
              className="h-10 px-4 rounded-full bg-[#1B1917] text-[#FAF7F2] text-[13px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="size-4" />
              <span>Report Issue</span>
            </button>
          )}
        </div>

        {/* Tab 1: Users */}
        {activeTab === "users" && (
          <section className="rounded-[26px] bg-white p-5 sm:p-6 space-y-4">
            <div className="relative max-w-sm">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 size-4 text-[#8E877E]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search users by name or email…"
                className="w-full h-10 rounded-full bg-[#F7F4EF] pl-10 pr-4 text-[13.5px] text-[#1B1917] outline-none"
              />
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#F0ECE6] text-[12px] font-semibold text-[#57524C]">
                    <th className="py-3 px-2">User</th>
                    <th className="py-3 px-2">Role</th>
                    <th className="py-3 px-2">Status</th>
                    <th className="py-3 px-2">Joined</th>
                    <th className="py-3 px-2 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0ECE6] text-[13.5px]">
                  {filteredUsers.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-[#57524C]">
                        No users match your search.
                      </td>
                    </tr>
                  ) : (
                    filteredUsers.map((u) => {
                      const isSelf = u.uid === user?.uid;
                      const statusVal = u.status || "active";
                      return (
                        <tr key={u.uid} className="hover:bg-[#FAF7F2]/60 transition-colors">
                          <td className="py-3 px-2">
                            <div className="flex items-center gap-3">
                              <span className="size-9 rounded-full bg-[var(--pastel-gold)] text-[#1B1917] font-heading text-[16px] flex items-center justify-center shrink-0">
                                {u.displayName ? u.displayName.charAt(0).toUpperCase() : "U"}
                              </span>
                              <div className="min-w-0">
                                <p className="font-semibold text-[#1B1917] leading-tight truncate">{u.displayName}</p>
                                <p className="text-[12px] text-[#57524C] font-mono truncate">{u.email}</p>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-2">
                            <button
                              type="button"
                              onClick={() => handleToggleUserRole(u)}
                              disabled={isSelf}
                              className={cn(
                                "px-2.5 py-1 rounded-full text-[11.5px] font-semibold inline-flex items-center gap-1 cursor-pointer disabled:opacity-60",
                                u.role === "admin" ? "bg-[var(--pastel-gold)] text-[#1B1917]" : "bg-[#EFECE6] text-[#1B1917]"
                              )}
                            >
                              <Shield className="size-3" />
                              {u.role || "user"}
                            </button>
                          </td>
                          <td className="py-3 px-2">
                            <button
                              type="button"
                              onClick={() => handleToggleUserStatus(u)}
                              disabled={isSelf}
                              className={cn(
                                "px-2.5 py-1 rounded-full text-[11.5px] font-semibold cursor-pointer disabled:opacity-60",
                                statusVal === "suspended"
                                  ? "bg-[#FDECEC] text-[#B42318]"
                                  : "bg-[var(--pastel-mint)] text-[#1B1917]"
                              )}
                            >
                              {statusVal === "suspended" ? "Suspended" : "Active"}
                            </button>
                          </td>
                          <td className="py-3 px-2 text-[#57524C] text-[12.5px] font-mono">
                            {u.createdAt ? format(new Date(u.createdAt), "MMM d, yyyy") : "—"}
                          </td>
                          <td className="py-3 px-2 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingUser(u);
                                  setEditName(u.displayName);
                                  setEditEmail(u.email);
                                  setEditPassword("");
                                }}
                                aria-label={`Edit ${u.displayName}`}
                                className="size-8 rounded-full bg-[#EFECE6] hover:bg-[#E5E0D7] text-[#1B1917] flex items-center justify-center cursor-pointer"
                              >
                                <Edit3 className="size-3.5" />
                              </button>
                              {!isSelf && (
                                <button
                                  type="button"
                                  onClick={() => setDeletingUserId(u.uid)}
                                  aria-label={`Delete ${u.displayName}`}
                                  className="size-8 rounded-full bg-[#FDECEC] hover:bg-[#FADADA] text-[#B42318] flex items-center justify-center cursor-pointer"
                                >
                                  <Trash2 className="size-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* Tab 2: Issue Board */}
        {activeTab === "issues" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {issuesList.map((issue) => (
              <div key={issue.id} className="rounded-[24px] bg-white p-5 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span
                        className={cn(
                          "px-2.5 py-0.5 rounded-full text-[11px] font-semibold capitalize",
                          issue.severity === "high"
                            ? "bg-[var(--pastel-coral)] text-[#1B1917]"
                            : issue.severity === "medium"
                            ? "bg-[var(--pastel-butter)] text-[#1B1917]"
                            : "bg-[var(--pastel-sky)] text-[#1B1917]"
                        )}
                      >
                        {issue.severity}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-[#EFECE6] text-[#1B1917] text-[11px] font-medium capitalize">
                        {issue.category}
                      </span>
                    </div>
                    <h4 className="text-[16px] font-semibold text-[#1B1917] leading-snug">{issue.title}</h4>
                  </div>

                  <button
                    type="button"
                    aria-label="Delete issue"
                    onClick={async () => {
                      try {
                        await fetch(`/api/admin/issues?id=${issue.id}`, {
                          method: "DELETE",
                          headers: getAdminHeaders(),
                        });
                        deleteReportedIssue(issue.id);
                        addAuditLog("DELETE_ISSUE", actorLabel, `Deleted issue ${issue.id}`);
                        strobiToast.success("Issue deleted");
                        refreshData();
                      } catch {
                        strobiToast.error("Failed to delete issue");
                      }
                    }}
                    className="size-8 rounded-full hover:bg-[#FDECEC] text-[#8E877E] hover:text-[#B42318] flex items-center justify-center cursor-pointer shrink-0"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>

                {issue.description && (
                  <p className="text-[13px] text-[#57524C] rounded-[16px] bg-[#FAF7F2] p-3">
                    {issue.description}
                  </p>
                )}

                <div className="flex items-center justify-between pt-2 border-t border-[#F0ECE6] text-[12px]">
                  <span className="text-[#57524C] font-mono truncate pr-2">{issue.reportedBy}</span>
                  <select
                    value={issue.status}
                    onChange={async (e) => {
                      const newSt = e.target.value as IssueReport["status"];
                      try {
                        await fetch("/api/admin/issues", {
                          method: "PATCH",
                          headers: getAdminHeaders(),
                          body: JSON.stringify({ id: issue.id, status: newSt }),
                        });
                        updateIssueStatus(issue.id, newSt);
                        addAuditLog("UPDATE_ISSUE_STATUS", actorLabel, `Issue ${issue.id} -> ${newSt}`);
                        strobiToast.success("Issue status updated");
                        refreshData();
                      } catch {
                        strobiToast.error("Failed to update status");
                      }
                    }}
                    className={cn(
                      "h-8 px-3 rounded-full text-[12px] font-semibold cursor-pointer outline-none",
                      issue.status === "resolved"
                        ? "bg-[var(--pastel-mint)] text-[#1B1917]"
                        : issue.status === "in_progress"
                        ? "bg-[var(--pastel-butter)] text-[#1B1917]"
                        : "bg-[var(--pastel-coral)] text-[#1B1917]"
                    )}
                  >
                    <option value="open">Open</option>
                    <option value="in_progress">In Progress</option>
                    <option value="resolved">Resolved</option>
                  </select>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Tab 3: Announcements & Audit Logs */}
        {activeTab === "audit_announcements" && (
          <div className="space-y-4">
            <section className="rounded-[26px] bg-white p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-[16px] font-semibold text-[#1B1917] inline-flex items-center gap-2">
                  <Megaphone className="size-4.5" />
                  Global Announcement
                </h3>
                {announcement && (
                  <span className="px-2.5 py-0.5 rounded-full bg-[var(--pastel-mint)] text-[#1B1917] text-[11.5px] font-semibold">
                    Active
                  </span>
                )}
              </div>

              <form onSubmit={handleSaveAnnouncement} className="space-y-3.5">
                <input
                  type="text"
                  value={announcementMsg}
                  onChange={(e) => setAnnouncementMsg(e.target.value)}
                  placeholder="e.g. Scheduled maintenance tonight at 11:00 PM IST."
                  className="w-full h-11 rounded-[14px] bg-[#F7F4EF] px-4 text-[14px] text-[#1B1917] outline-none"
                />

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {(["info", "warning", "success", "alert"] as const).map((st) => (
                      <button
                        type="button"
                        key={st}
                        onClick={() => setAnnouncementType(st)}
                        className={cn(
                          "h-8 px-3 rounded-full text-[12px] font-semibold capitalize cursor-pointer",
                          announcementType === st ? "bg-[#1B1917] text-white" : "bg-[#EFECE6] text-[#57524C]"
                        )}
                      >
                        {st}
                      </button>
                    ))}
                  </div>

                  <div className="flex gap-2">
                    {announcement && (
                      <button
                        type="button"
                        onClick={async () => {
                          await fetch("/api/admin/announcement", {
                            method: "POST",
                            headers: getAdminHeaders(),
                            body: JSON.stringify({ clear: true }),
                          });
                          clearGlobalAnnouncement();
                          setAnnouncementMsg("");
                          strobiToast.success("Banner cleared");
                          refreshData();
                        }}
                        className="h-10 px-4 rounded-full bg-[#FDECEC] text-[#B42318] text-[13px] font-semibold cursor-pointer"
                      >
                        Clear
                      </button>
                    )}
                    <button
                      type="submit"
                      className="h-10 px-5 rounded-full bg-[#1B1917] text-[#FAF7F2] text-[13px] font-semibold cursor-pointer"
                    >
                      Publish
                    </button>
                  </div>
                </div>
              </form>
            </section>

            <section className="rounded-[26px] bg-white p-5 sm:p-6 space-y-3">
              <h3 className="text-[16px] font-semibold text-[#1B1917] inline-flex items-center gap-2">
                <History className="size-4.5" />
                Audit Trail ({auditLogs.length})
              </h3>
              <div className="space-y-2 max-h-[400px] overflow-y-auto pr-1">
                {auditLogs.map((log) => (
                  <div
                    key={log.id}
                    className="rounded-[18px] bg-[#FAF7F2] p-3.5 flex items-start justify-between gap-3 text-[13px]"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="px-2 py-0.5 rounded-full bg-[var(--pastel-gold)] text-[#1B1917] font-mono text-[10.5px] font-semibold">
                          {log.action}
                        </span>
                        <span className="text-[11.5px] text-[#57524C] font-mono">{log.performedBy}</span>
                      </div>
                      <p className="text-[#1B1917]">{log.details}</p>
                    </div>
                    <span className="text-[11px] font-mono text-[#57524C] whitespace-nowrap">
                      {format(new Date(log.timestamp), "MMM d, h:mm a")}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}

        {/* Tab 4: CI/CD */}
        {activeTab === "cicd" && <InAppCicdPanel />}
      </div>

      {/* Add User Modal */}
      <ResponsiveFormContainer
        open={isAddUserOpen}
        onOpenChange={setIsAddUserOpen}
        title="Add account"
        description="Register a new user directly in the database."
      >
        <form onSubmit={handleCreateUser} className="space-y-3.5 pt-2">
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            className="w-full h-11 rounded-[14px] bg-[#FAF7F2] px-4 text-[14px] text-[#1B1917] outline-none"
            placeholder="Full name"
            required
          />
          <input
            type="email"
            value={newEmail}
            onChange={(e) => setNewEmail(e.target.value)}
            className="w-full h-11 rounded-[14px] bg-[#FAF7F2] px-4 text-[14px] text-[#1B1917] outline-none"
            placeholder="Email address"
            required
          />
          <input
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className="w-full h-11 rounded-[14px] bg-[#FAF7F2] px-4 text-[14px] text-[#1B1917] outline-none"
            placeholder="Password (min 6 chars)"
            required
          />
          <button
            type="submit"
            className="w-full h-12 rounded-full bg-[#1B1917] text-[#FAF7F2] text-[14px] font-semibold cursor-pointer"
          >
            Create account
          </button>
        </form>
      </ResponsiveFormContainer>

      {/* Edit User Modal */}
      <ResponsiveFormContainer
        open={!!editingUser}
        onOpenChange={(open) => !open && setEditingUser(null)}
        title="Edit user"
        description="Update profile details or reset password."
      >
        <form onSubmit={handleSaveUserEdits} className="space-y-3.5 pt-2">
          <input
            type="text"
            value={editName}
            onChange={(e) => setEditName(e.target.value)}
            className="w-full h-11 rounded-[14px] bg-[#FAF7F2] px-4 text-[14px] text-[#1B1917] outline-none"
            required
          />
          <input
            type="email"
            value={editEmail}
            onChange={(e) => setEditEmail(e.target.value)}
            className="w-full h-11 rounded-[14px] bg-[#FAF7F2] px-4 text-[14px] text-[#1B1917] outline-none"
            required
          />
          <input
            type="password"
            value={editPassword}
            onChange={(e) => setEditPassword(e.target.value)}
            className="w-full h-11 rounded-[14px] bg-[#FAF7F2] px-4 text-[14px] text-[#1B1917] outline-none"
            placeholder="New password (leave blank to keep)"
          />
          <button
            type="submit"
            className="w-full h-12 rounded-full bg-[#1B1917] text-[#FAF7F2] text-[14px] font-semibold cursor-pointer"
          >
            Save changes
          </button>
        </form>
      </ResponsiveFormContainer>

      {/* Report Issue Modal */}
      <ResponsiveFormContainer
        open={isAddIssueOpen}
        onOpenChange={setIsAddIssueOpen}
        title="Report issue"
        description="Add a bug or request to the admin board."
      >
        <form onSubmit={handleCreateIssue} className="space-y-3.5 pt-2">
          <input
            type="text"
            value={issueTitle}
            onChange={(e) => setIssueTitle(e.target.value)}
            className="w-full h-11 rounded-[14px] bg-[#FAF7F2] px-4 text-[14px] text-[#1B1917] outline-none"
            placeholder="Issue title"
            required
          />
          <textarea
            value={issueDesc}
            onChange={(e) => setIssueDesc(e.target.value)}
            rows={3}
            className="w-full rounded-[14px] bg-[#FAF7F2] p-4 text-[14px] text-[#1B1917] outline-none resize-none"
            placeholder="Details…"
          />
          <div className="grid grid-cols-2 gap-3">
            <NeobrutalistSelect
              value={issueCategory}
              onChange={(val) => setIssueCategory(val as IssueReport["category"])}
              options={[
                { value: "bug", label: "Bug" },
                { value: "feature", label: "Feature" },
                { value: "ui", label: "UI" },
                { value: "other", label: "Other" },
              ]}
            />
            <NeobrutalistSelect
              value={issueSeverity}
              onChange={(val) => setIssueSeverity(val as IssueReport["severity"])}
              options={[
                { value: "low", label: "Low" },
                { value: "medium", label: "Medium" },
                { value: "high", label: "High" },
              ]}
            />
          </div>
          <button
            type="submit"
            className="w-full h-12 rounded-full bg-[#1B1917] text-[#FAF7F2] text-[14px] font-semibold cursor-pointer"
          >
            Submit issue
          </button>
        </form>
      </ResponsiveFormContainer>

      <DeleteConfirmationModal
        open={deletingUserId !== null}
        onOpenChange={(open) => {
          if (!open) setDeletingUserId(null);
        }}
        onConfirm={confirmDeleteUser}
        title="Delete user account"
        description="This permanently removes the user account and associated session keys."
      />
    </div>
  );
}
