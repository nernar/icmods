export const useBaseFetch = async (url, options = {}, skipAuth = false) => {
  const config = useRuntimeConfig();
  let base = import.meta.server ? config.apiBaseUrl : config.public.apiBaseUrl;

  if (!options.headers) {
    options.headers = {};
  }

  try {
    const vintl = useVIntl();
    if (
      vintl?.locale &&
      !options.headers["Accept-Language"] &&
      !options.headers["accept-language"]
    ) {
      options.headers["Accept-Language"] = String(vintl.locale);
    }
  } catch {
    // vintl may be unavailable outside Nuxt setup context
  }

  if (import.meta.server) {
    options.headers["x-ratelimit-key"] = config.rateLimitKey;
  }

  if (!skipAuth) {
    const auth = await useAuth();

    options.headers.Authorization = auth.value.token;
  }

  if (options.apiVersion || options.internal) {
    // Base may end in /vD/ or /vD. We would need to replace the digit with the new version number
    // and keep the trailing slash if it exists
    const baseVersion = base.match(/\/v\d\//);

    const replaceStr = options.internal ? `/_internal/` : `/v${options.apiVersion}/`;

    if (baseVersion) {
      base = base.replace(baseVersion[0], replaceStr);
    } else {
      base = base.replace(/\/v\d$/, replaceStr);
    }

    delete options.apiVersion;
  }

  const fullUrl = `${base}${url}`;
  try {
    return await $fetch(fullUrl, options);
  } catch (err) {
    const status = err?.statusCode ?? err?.response?.status;
    const desc = err?.data?.description ?? err?.data?.error;
    if (import.meta.server) {
      console.error(`[useBaseFetch] ${options.method || "GET"} ${fullUrl} -> ${status ?? "ERR"}`, desc || err?.message || err);
    }
    throw err;
  }
};
