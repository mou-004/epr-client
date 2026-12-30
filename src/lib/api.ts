
const API_URL = (
  import.meta.env.VITE_API_URL || "https://epr-server.onrender.com/api"
).replace(/\/+$/, "");

type RequestOptions = RequestInit & {
  auth?: boolean;
};

const getToken = (): string | null => {
  return localStorage.getItem("mini_erp_token");
};

async function request<T>(
  path: string,
  options: RequestOptions = {}
): Promise<T> {
  const { auth = true, ...fetchOptions } = options;

  const headers = new Headers(fetchOptions.headers);

  // Set JSON content type when sending a body
  if (fetchOptions.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  // Attach authentication token
  if (auth) {
    const token = getToken();

    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
    }
  }

  let response: Response;

  try {
    response = await fetch(`${API_URL}${path}`, {
      ...fetchOptions,
      headers,
    });
  } catch (error) {
    console.error("API connection error:", error);

    throw new Error(
      "Unable to connect to the server. Please check your internet connection or API URL."
    );
  }

  // Handle server response
  const contentType = response.headers.get("content-type") || "";

  let data: any = {};

  if (contentType.includes("application/json")) {
    data = await response.json().catch(() => ({}));
  } else {
    data = await response.text().catch(() => "");
  }

  // Handle unsuccessful responses
  if (!response.ok) {
    const message =
      typeof data === "object" && data?.message
        ? data.message
        : `Request failed with status ${response.status}`;

    // Clear invalid/expired authentication
    if (response.status === 401 && auth) {
      localStorage.removeItem("mini_erp_token");
      localStorage.removeItem("mini_erp_user");
    }

    throw new Error(message);
  }

  return data as T;
}

export const api = {
  get: <T>(path: string) =>
    request<T>(path, {
      method: "GET",
    }),

  post: <T>(
    path: string,
    body: unknown,
    auth = true
  ) =>
    request<T>(path, {
      method: "POST",
      body: JSON.stringify(body),
      auth,
    }),

  put: <T>(path: string, body: unknown) =>
    request<T>(path, {
      method: "PUT",
      body: JSON.stringify(body),
    }),

  patch: <T>(path: string, body: unknown) =>
    request<T>(path, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),

  delete: <T>(path: string) =>
    request<T>(path, {
      method: "DELETE",
    }),
};

// Export API URL for debugging
export { API_URL };
