export type ApiEnvelope<T> = {
  success: boolean;
  message: string;
  data: T;
  meta?: {
    page: number;
    per_page: number;
    total: number;
  };
};

export type AdminUser = {
  id: number;
  name: string;
  email: string;
  role: "customer" | "admin";
};

export type AdminLoginData = {
  user: AdminUser;
  access_token: string;
  token_type: string;
  expires_in: number;
};

export type DashboardEventSummary = {
  event_id: number;
  title: string;
  tickets_sold: number;
  total_orders: number;
  revenue: string;
};

export type DashboardSummary = {
  tickets_sold: number;
  total_orders: number;
  successful_payments: number;
  total_revenue: string;
  pending_orders: number;
  pending_verification_payments: number;
  per_event: DashboardEventSummary[];
};

export type AdminPayment = {
  id: number;
  order_id: number;
  method: "bank_transfer" | "qris" | "midtrans";
  amount: string;
  status: "pending" | "pending_verification" | "verified" | "rejected";
  rejection_reason: string | null;
  verified_by: number | null;
  verified_at: string | null;
  created_at: string;
  updated_at: string;
  order?: {
    order_code: string;
    status: string;
    customer: {
      id: number;
      name: string;
      email: string;
    };
  };
};

export type AdminArtistEventSummary = {
  id: number;
  title: string;
  event_date: string;
  location: string;
  status: "draft" | "published" | "cancelled" | "completed";
};

export type AdminArtist = {
  id: number;
  name: string;
  description: string | null;
  photo: string | null;
  genre?: string | null;
  origin?: string | null;
  instagram_url?: string | null;
  spotify_url?: string | null;
  events?: AdminArtistEventSummary[];
  created_at?: string;
  updated_at?: string;
};

export type AdminArtistInput = {
  name: string;
  description: string | null;
  photo: string | null;
  genre?: string | null;
  origin?: string | null;
  instagram_url?: string | null;
  spotify_url?: string | null;
};

export type AdminCategory = {
  id: number;
  event_id: number;
  name: string;
  price: string;
  quota: number;
};

export type AdminCategoryAvailability = {
  category_id: number;
  name: string;
  quota: number;
  sold: number;
  reserved: number;
  available: number;
};

export type AdminEvent = {
  id: number;
  title: string;
  description: string;
  location: string;
  event_date: string;
  start_time: string | null;
  image: string | null;
  status: "draft" | "published" | "cancelled" | "completed";
  sales_status: "not_started" | "open" | "closed";
  artists?: AdminArtist[] | null;
  ticket_categories?: AdminCategory[] | null;
};

export type AdminOrder = {
  id: number;
  order_code: string;
  user_id: number;
  total_amount: string;
  status: "pending" | "paid" | "cancelled" | "expired";
  expires_at: string | null;
  created_at: string;
  customer?: {
    id: number;
    name: string;
    email: string;
  };
  event?: {
    id: number;
    title: string;
  };
  items: Array<{
    id: number;
    ticket_category_id: number;
    quantity: number;
    unit_price: string;
    subtotal: string;
    seat_labels?: string[];
    category_name?: string;
  }>;
  payment?: {
    method: string;
    amount: string;
    status: string;
    rejection_reason: string | null;
  };
};

export class AdminApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "AdminApiError";
    this.status = status;
  }
}

const TOKEN_KEY = "concert_admin_access_token";
const USER_KEY = "concert_admin_user";

export function getAdminApiBaseUrl(): string {
  return (process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080/api/v1").replace(/\/+$/, "");
}

export function getAdminApiOrigin(): string {
  const base = getAdminApiBaseUrl();
  try {
    return new URL(base).origin;
  } catch {
    return base.replace(/\/api\/v1$/i, "");
  }
}

export function resolveMediaUrl(raw: string | null | undefined): string | null {
  const trimmed = raw?.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed) || trimmed.startsWith("blob:") || trimmed.startsWith("data:")) {
    return trimmed;
  }
  if (trimmed.startsWith("/api/v1/media/")) {
    return `${getAdminApiOrigin()}${trimmed}`;
  }
  if (trimmed.startsWith("/")) {
    return trimmed;
  }
  return null;
}

export async function uploadAdminMedia(file: File): Promise<{ filename: string; url: string }> {
  const token = getAdminToken();
  const formData = new FormData();
  formData.append("file", file);

  let res: Response;
  try {
    res = await fetch(`${getAdminApiBaseUrl()}/admin/uploads`, {
      method: "POST",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData,
    });
  } catch {
    throw new AdminApiError("Tidak dapat terhubung ke server backend.", 0);
  }

  let payload: Partial<ApiEnvelope<{ filename: string; url: string }>> | null = null;
  try {
    payload = (await res.json()) as Partial<ApiEnvelope<{ filename: string; url: string }>>;
  } catch {
    payload = null;
  }

  if (!res.ok || payload?.success === false || !payload?.data?.url) {
    if (res.status === 401 || res.status === 403) {
      clearAdminSession();
    }
    const msg =
      typeof payload?.message === "string" && payload.message.trim().length > 0
        ? payload.message
        : `Upload gagal (${res.status})`;
    throw new AdminApiError(msg, res.status);
  }

  return payload.data;
}

export function getAdminToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(TOKEN_KEY);
}

export function getAdminUser(): AdminUser | null {
  if (typeof window === "undefined") return null;
  const raw = window.localStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as AdminUser;
  } catch {
    return null;
  }
}

export function setAdminSession(token: string, user: AdminUser): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(TOKEN_KEY, token);
  window.localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearAdminSession(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(TOKEN_KEY);
  window.localStorage.removeItem(USER_KEY);
}

export async function adminRequest<T>(
  path: string,
  options: { method?: string; body?: unknown; auth?: boolean } = {}
): Promise<ApiEnvelope<T>> {
  const { method = "GET", body, auth = true } = options;
  const headers: Record<string, string> = {
    Accept: "application/json",
  };
  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }
  if (auth) {
    const token = getAdminToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  let res: Response;
  try {
    res = await fetch(`${getAdminApiBaseUrl()}${path.startsWith("/") ? path : `/${path}`}`, {
      method,
      headers,
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  } catch {
    throw new AdminApiError("Tidak dapat terhubung ke server backend.", 0);
  }

  let payload: Partial<ApiEnvelope<T>> | null = null;
  try {
    payload = (await res.json()) as Partial<ApiEnvelope<T>>;
  } catch {
    payload = null;
  }

  if (!res.ok || payload?.success === false) {
    if (auth && (res.status === 401 || res.status === 403)) {
      clearAdminSession();
    }
    const msg =
      typeof payload?.message === "string" && payload.message.trim().length > 0
        ? payload.message
        : `Request gagal (${res.status})`;
    throw new AdminApiError(msg, res.status);
  }

  return payload as ApiEnvelope<T>;
}

export async function adminLogin(email: string, password: string): Promise<AdminUser> {
  const res = await adminRequest<AdminLoginData>("/auth/login", {
    method: "POST",
    auth: false,
    body: { email, password },
  });
  if (res.data.user.role !== "admin") {
    throw new AdminApiError("Akun ini bukan akun admin.", 403);
  }
  setAdminSession(res.data.access_token, res.data.user);
  return res.data.user;
}

export async function fetchAdminDashboard(): Promise<DashboardSummary> {
  const res = await adminRequest<DashboardSummary>("/admin/dashboard");
  return res.data;
}

export async function fetchAdminPayments(
  status: "pending" | "pending_verification" | "verified" | "rejected" = "pending_verification"
): Promise<AdminPayment[]> {
  const res = await adminRequest<AdminPayment[]>(`/admin/payments?status=${status}&per_page=50`);
  return Array.isArray(res.data) ? res.data : [];
}

export async function verifyAdminPayment(
  paymentId: number,
  action: "approve" | "reject",
  rejectionReason?: string
): Promise<AdminPayment> {
  const res = await adminRequest<AdminPayment>(`/admin/payments/${paymentId}/verify`, {
    method: "POST",
    body: action === "reject" ? { action, rejection_reason: rejectionReason } : { action },
  });
  return res.data;
}

export async function fetchAdminPaymentProofUrl(paymentId: number): Promise<string> {
  const token = getAdminToken();
  const res = await fetch(`${getAdminApiBaseUrl()}/admin/payments/${paymentId}/proof`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) {
    throw new AdminApiError(`Gagal memuat bukti pembayaran (${res.status})`, res.status);
  }
  const blob = await res.blob();
  return URL.createObjectURL(blob);
}

export async function fetchAdminEvents(): Promise<AdminEvent[]> {
  const res = await adminRequest<AdminEvent[]>("/events?status=published&per_page=50", { auth: false });
  return Array.isArray(res.data) ? res.data : [];
}

export async function fetchAllAdminEvents(): Promise<AdminEvent[]> {
  const res = await adminRequest<AdminEvent[]>("/admin/events?per_page=50");
  return Array.isArray(res.data) ? res.data : [];
}

export async function fetchAdminEventAvailability(eventId: number): Promise<AdminCategoryAvailability[]> {
  const res = await adminRequest<AdminCategoryAvailability[]>(`/admin/events/${eventId}/availability`);
  return Array.isArray(res.data) ? res.data : [];
}

export async function updateEventSalesStatus(
  eventId: number,
  salesStatus: "not_started" | "open" | "closed"
): Promise<AdminEvent> {
  const res = await adminRequest<AdminEvent>(`/admin/events/${eventId}/sales-status`, {
    method: "PUT",
    body: { sales_status: salesStatus },
  });
  return res.data;
}

export async function fetchAdminOrders(): Promise<AdminOrder[]> {
  const res = await adminRequest<AdminOrder[]>("/admin/orders?per_page=50");
  return Array.isArray(res.data) ? res.data : [];
}

export async function fetchArtists(): Promise<AdminArtist[]> {
  const res = await adminRequest<AdminArtist[]>("/artists?per_page=50", { auth: false });
  return Array.isArray(res.data) ? res.data : [];
}

export async function createArtist(input: AdminArtistInput): Promise<AdminArtist> {
  const res = await adminRequest<AdminArtist>("/admin/artists", {
    method: "POST",
    body: input,
  });
  return res.data;
}

export async function updateArtist(id: number, input: AdminArtistInput): Promise<AdminArtist> {
  const res = await adminRequest<AdminArtist>(`/admin/artists/${id}`, {
    method: "PUT",
    body: input,
  });
  return res.data;
}

export async function deleteArtist(id: number): Promise<void> {
  await adminRequest<unknown>(`/admin/artists/${id}`, { method: "DELETE" });
}

export type AdminEventInput = {
  title: string;
  description: string;
  location: string;
  event_date: string;
  start_time: string | null;
  image: string | null;
  status: "draft" | "published" | "cancelled" | "completed";
  sales_status: "not_started" | "open" | "closed";
};

export async function createEvent(input: AdminEventInput): Promise<AdminEvent> {
  const res = await adminRequest<AdminEvent>("/admin/events", {
    method: "POST",
    body: input,
  });
  return res.data;
}

export async function updateEvent(id: number, input: AdminEventInput): Promise<AdminEvent> {
  const res = await adminRequest<AdminEvent>(`/admin/events/${id}`, {
    method: "PUT",
    body: input,
  });
  return res.data;
}

export async function deleteEvent(id: number): Promise<void> {
  await adminRequest<unknown>(`/admin/events/${id}`, { method: "DELETE" });
}

export async function replaceEventArtists(eventId: number, artistIds: number[]): Promise<AdminEvent> {
  const res = await adminRequest<AdminEvent>(`/admin/events/${eventId}/artists`, {
    method: "PUT",
    body: { artist_ids: artistIds },
  });
  return res.data;
}

export async function fetchEventCategories(eventId: number): Promise<AdminCategory[]> {
  const res = await adminRequest<AdminCategory[]>(`/admin/events/${eventId}/ticket-categories?per_page=50`);
  return Array.isArray(res.data) ? res.data : [];
}

export async function createCategory(
  eventId: number,
  input: { name: string; price: string; quota: number }
): Promise<AdminCategory> {
  const res = await adminRequest<AdminCategory>(`/admin/events/${eventId}/ticket-categories`, {
    method: "POST",
    body: input,
  });
  return res.data;
}

export async function updateCategory(
  categoryId: number,
  input: { name: string; price: string; quota: number }
): Promise<AdminCategory> {
  const res = await adminRequest<AdminCategory>(`/admin/ticket-categories/${categoryId}`, {
    method: "PUT",
    body: input,
  });
  return res.data;
}

export async function deleteCategory(categoryId: number): Promise<void> {
  await adminRequest<unknown>(`/admin/ticket-categories/${categoryId}`, { method: "DELETE" });
}

export type AdminTicketValidationResult = {
  outcome: "checked_in" | "already_used" | "cancelled";
  ticket: {
    id: number;
    code: string;
    seat_label?: string;
    status: "valid" | "used" | "cancelled";
    created_at: string;
    category_name?: string;
    order_code?: string;
    customer?: {
      name: string;
      email: string;
    };
    event?: {
      id: number;
      title: string;
      event_date: string;
      location: string;
    };
  };
};

export async function validateAdminTicket(code: string): Promise<AdminTicketValidationResult> {
  const res = await adminRequest<AdminTicketValidationResult>("/admin/tickets/validate", {
    method: "POST",
    body: { code: code.trim() },
  });
  return res.data;
}

export type Article = {
  id: number;
  title: string;
  slug: string;
  category: string;
  excerpt: string | null;
  content: string;
  cover_image: string | null;
  author_name: string;
  status: "draft" | "published";
  published_at: string | null;
  created_at: string;
  updated_at: string;
};

export type ArticleInput = {
  title: string;
  slug?: string;
  category: string;
  excerpt?: string | null;
  content: string;
  cover_image: string | null;
  author_name: string;
  status: "draft" | "published";
};

export async function fetchPublicArticles(params?: {
  q?: string;
  category?: string;
}): Promise<Article[]> {
  const sp = new URLSearchParams({ per_page: "50" });
  if (params?.q?.trim()) sp.set("q", params.q.trim());
  if (params?.category?.trim()) sp.set("category", params.category.trim());
  const res = await adminRequest<Article[]>(`/articles?${sp.toString()}`, { auth: false });
  return Array.isArray(res.data) ? res.data : [];
}

export async function fetchPublicArticleBySlug(slug: string): Promise<Article> {
  const res = await adminRequest<Article>(`/articles/${encodeURIComponent(slug)}`, { auth: false });
  return res.data;
}

export async function fetchAdminArticles(): Promise<Article[]> {
  const res = await adminRequest<Article[]>("/admin/articles?per_page=100");
  return Array.isArray(res.data) ? res.data : [];
}

export async function createArticle(input: ArticleInput): Promise<Article> {
  const res = await adminRequest<Article>("/admin/articles", {
    method: "POST",
    body: input,
  });
  return res.data;
}

export async function updateArticle(id: number, input: ArticleInput): Promise<Article> {
  const res = await adminRequest<Article>(`/admin/articles/${id}`, {
    method: "PUT",
    body: input,
  });
  return res.data;
}

export async function deleteArticle(id: number): Promise<void> {
  await adminRequest<unknown>(`/admin/articles/${id}`, { method: "DELETE" });
}
