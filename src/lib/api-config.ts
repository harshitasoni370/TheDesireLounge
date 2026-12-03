const apiEnvironment = process.env.NEXT_PUBLIC_API_ENV?.trim().toLowerCase() || "production";

if (apiEnvironment !== "uat" && apiEnvironment !== "production") {
  throw new Error(`Unsupported API environment "${apiEnvironment}". Use "uat" or "production".`);
}

export const API_BASE_URL =
  apiEnvironment === "uat"
    ? "https://fumesandflavoursapi.cylsysuat.com/api"
    : "https://restaurents-api.cylsys.com/api";
