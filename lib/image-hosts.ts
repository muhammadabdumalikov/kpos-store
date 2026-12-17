// Hosts uploads are served from. Files live in S3-compatible storage, so the
// host moves with the deployment (Hetzner → MinIO → CDN domain). Extra hosts
// can be added at build time via IMAGE_HOSTS (comma-separated) without a code
// change.
export const imageHosts = [
  "cdn.kpos.uz",
  "minio-z4488o8g0g4s4wcssww8g8s0.116.202.26.85.sslip.io",
  ...(process.env.IMAGE_HOSTS ?? "")
    .split(",")
    .map((h) => h.trim())
    .filter(Boolean),
];
