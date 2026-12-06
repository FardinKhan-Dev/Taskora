const LOCAL_DEV_ORIGIN_REGEX =
  /^https?:\/\/(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+)(:\d+)?$/;

export const isOriginAllowed = (origin: string | undefined): boolean => {
  // Allow non-browser / same-origin requests with no Origin header
  if (!origin) return true;

  const configuredOrigins = [
    process.env.CORS_ORIGIN,
    process.env.FRONTEND_URL,
  ]
    .filter(Boolean)
    .flatMap((val) => val!.split(',').map((s) => s.trim()))
    .filter(Boolean);

  if (configuredOrigins.includes(origin)) {
    return true;
  }

  if (process.env.NODE_ENV !== 'production' && LOCAL_DEV_ORIGIN_REGEX.test(origin)) {
    return true;
  }

  return false;
};

export const corsOriginHandler = (
  origin: string | undefined,
  callback: (err: Error | null, allow: boolean) => void
) => {
  if (isOriginAllowed(origin)) {
    callback(null, true);
  } else {
    callback(new Error(`Origin ${origin} not allowed by CORS`), false);
  }
};
