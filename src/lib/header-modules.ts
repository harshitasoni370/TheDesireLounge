export interface HeaderModule {
  uidModuleId: string;
  moduleName: string;
  moduleType: string | null;
  subtitle: string | null;
  url: string | null;
  icon: string;
  status: string;
}

export interface HeaderModuleGroup {
  uidHeaderId: string;
  headerName: string;
  headerCode: string;
  status: string;
  modules: HeaderModule[];
}

type RecordValue = Record<string, unknown>;

function isRecord(value: unknown): value is RecordValue {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function requiredString(record: RecordValue, key: string) {
  const value = record[key];
  if (typeof value !== "string" || !value.trim()) {
    throw new Error(`Header modules response is missing "${key}".`);
  }
  return value.trim();
}

function optionalString(value: unknown) {
  if (value === null || value === undefined) return null;
  if (typeof value !== "string") throw new Error("Header modules response contains an invalid text field.");
  return value.trim() || null;
}

function firstString(record: RecordValue, keys: string[]) {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return null;
}

function optionalUrl(value: unknown) {
  const url = optionalString(value);
  if (!url) return null;
  if (url.startsWith("/") && !url.startsWith("//")) return url;

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(url);
  } catch (error) {
    throw new Error("Header modules response contains an invalid URL.", { cause: error });
  }
  if (!["http:", "https:"].includes(parsedUrl.protocol) || parsedUrl.username || parsedUrl.password) {
    throw new Error("Header modules URLs must use HTTP(S) and cannot include credentials.");
  }
  return parsedUrl.toString();
}

function findGroups(payload: unknown, depth = 0): unknown[] | null {
  if (Array.isArray(payload)) return payload;
  if (!isRecord(payload) || depth >= 5) return null;
  for (const key of ["headers", "items", "records", "data", "result", "item"]) {
    const value = payload[key];
    if (Array.isArray(value)) return value;
    if (isRecord(value)) {
      const groups = findGroups(value, depth + 1);
      if (groups) return groups;
    }
  }
  return null;
}

function unwrapGroups(payload: unknown): unknown[] {
  const groups = findGroups(payload);
  if (!groups) throw new Error("Header modules response has an unsupported format.");
  return groups;
}

export function getHeaderModuleGroups(payload: unknown): HeaderModuleGroup[] {
  return unwrapGroups(payload)
    .map((value): HeaderModuleGroup => {
      if (!isRecord(value)) throw new Error("Header modules response contains an invalid group.");
      const modules = value.modules ?? value.headerModules ?? value.items;
      if (!Array.isArray(modules)) throw new Error("Header modules response contains an invalid modules list.");
      const headerName = firstString(value, ["headerName", "strHeaderName", "name"]);
      const headerCode = firstString(value, ["headerCode", "strHeaderCode", "code"]);
      const headerStatus =
        firstString(value, ["status", "strStatus"]) ??
        (value.isActive === false || value.bolIsActive === false ? "INACTIVE" : "ACTIVE");

      return {
        uidHeaderId:
          firstString(value, ["uidHeaderId", "uidHeaderModuleId", "headerId", "id"]) ??
          requiredString(value, "uidHeaderId"),
        headerName: headerName ?? requiredString(value, "headerName"),
        headerCode: headerCode ?? requiredString(value, "headerCode"),
        status: headerStatus,
        modules: modules.map((module): HeaderModule => {
          if (!isRecord(module)) throw new Error("Header modules response contains an invalid module.");
          const moduleType = optionalString(module.moduleType ?? module.strModuleType ?? module.type);
          const icon = optionalString(module.icon ?? module.strIcon ?? module.imageUrl);
          const moduleName =
            firstString(module, ["moduleName", "strModuleName", "name"]) ??
            requiredString(module, "moduleName");
          return {
            uidModuleId:
              firstString(module, ["uidModuleId", "uidHeaderModuleId", "moduleId", "id"]) ??
              requiredString(module, "uidModuleId"),
            moduleName,
            moduleType,
            subtitle: optionalString(
              module.subtitle ??
                module.strModuleSubtitle ??
                module.strModuleDescription ??
                module.strDescription ??
                module.description,
            ),
            url: optionalUrl(
              module.url ??
                module.moduleUrl ??
                module.strUrl ??
                module.link ??
                module.moduleLink ??
                module.strLink ??
                module.socialUrl,
            ),
            icon: icon ?? "",
            status:
              firstString(module, ["status", "strStatus"]) ??
              (module.isActive === false || module.bolIsActive === false ? "INACTIVE" : "ACTIVE"),
          };
        }),
      };
    })
    .filter((group) => group.status.toUpperCase() === "ACTIVE")
    .map((group) => ({
      ...group,
      modules: group.modules.filter((module) => module.status.toUpperCase() === "ACTIVE"),
    }))
    .filter((group) => group.modules.length > 0);
}
