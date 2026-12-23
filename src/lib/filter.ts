import { issueKey, labelName, personName, PRIORITIES, STATUSES, type Issue, type Issues, type Priority, type StatusId } from "./issues";

export interface Filter {
  query: string;
  status: StatusId[];
  priority: Priority[];
}

export const NO_FILTER: Filter = { query: "", status: [], priority: [] };
export const isFiltered = (filter: Filter) =>
  filter.query.trim() !== "" || filter.status.length > 0 || filter.priority.length > 0;

/** Reads the filter from the URL. Unknown values are ignored, because anyone can edit a link. */
export function parseFilter(params: Pick<URLSearchParams, "get">): Filter {
  const pick = <T extends string>(name: string, options: readonly { id: T }[]) => {
    const wanted = params.get(name)?.split(",") ?? [];
    return options.map((option) => option.id).filter((id) => wanted.includes(id));
  };
  return { query: params.get("q") ?? "", status: pick("status", STATUSES), priority: pick("priority", PRIORITIES) };
}

/** The reverse of parseFilter: "" or a string such as "?q=save&status=todo,done". */
export function filterToSearch(filter: Filter): string {
  const parts = [
    filter.query && `q=${encodeURIComponent(filter.query)}`,
    filter.status.length > 0 && `status=${filter.status.join(",")}`,
    filter.priority.length > 0 && `priority=${filter.priority.join(",")}`,
  ].filter(Boolean);
  return parts.length > 0 ? `?${parts.join("&")}` : "";
}

/** Ignores case and Latin accents. Other scripts keep their marks, which are real letters in Tamil, for example. */
const normalise = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .normalize("NFC")
    .toLowerCase();

/** True when every word of the query appears somewhere in the text. */
export function matches(text: string, query: string): boolean {
  const haystack = normalise(text);
  return normalise(query)
    .split(/\s+/)
    .every((word) => haystack.includes(word));
}

/** What search looks at. Labels and the assignee are included, so "bug asha" works. */
export const searchText = (issue: Issue) =>
  [
    issueKey(issue),
    issue.title,
    issue.description,
    ...issue.labelIds.map(labelName),
    issue.assigneeId === "none" ? "" : personName(issue.assigneeId),
  ].join(" ");

/** The issues to show. Deleted ones are always left out. */
export function applyFilter(issues: Issues, filter: Filter): Issues {
  return Object.fromEntries(
    Object.entries(issues).filter(
      ([, issue]) =>
        issue.deletedAt === null &&
        (filter.status.length === 0 || filter.status.includes(issue.statusId)) &&
        (filter.priority.length === 0 || filter.priority.includes(issue.priority)) &&
        matches(searchText(issue), filter.query),
    ),
  );
}
