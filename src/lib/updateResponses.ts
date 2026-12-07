import type { ParentUpdateResult, SupportResource, SupportResponse } from '@/types/domain';

/**
 * Turns the raw POST /classify-update body into what the update sheet shows.
 *
 * Everything here is defensive on purpose. `responses[]` is where the backend puts a
 * distress or "contact your care team" message, so the one thing this must never do is
 * drop one, show one blank, or throw on a shape it did not expect. The rules:
 *
 *  - items keep the order the backend sent them (it sends them in precedence order);
 *  - a `kind` this build has never heard of is kept — its message is still for the person;
 *  - an item with neither a message nor a usable resource is dropped, so nothing renders
 *    as an empty card;
 *  - the acknowledgement is a separate field (`ack_message`) and comes after the items.
 */

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** A trimmed, non-empty string, or null for anything else. */
function text(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function parseResources(raw: unknown): SupportResource[] {
  if (!Array.isArray(raw)) return [];
  const resources: SupportResource[] = [];
  for (const entry of raw) {
    if (!isRecord(entry)) continue;
    const label = text(entry.label);
    const value = text(entry.value);
    if (!label && !value) continue;
    resources.push({
      kind: text(entry.kind) ?? 'unknown',
      label: label ?? value ?? '',
      value: value ?? '',
    });
  }
  return resources;
}

function parseItem(raw: unknown): SupportResponse | null {
  if (!isRecord(raw)) return null;
  const message = text(raw.message);
  const resources = parseResources(raw.resources);
  if (!message && resources.length === 0) return null;
  return {
    kind: text(raw.kind) ?? 'unknown',
    level: text(raw.level),
    message,
    resources,
  };
}

export function parseUpdateResponse(raw: unknown): ParentUpdateResult {
  const body = isRecord(raw) ? raw : {};

  let responses: SupportResponse[];
  if (Array.isArray(body.responses)) {
    responses = body.responses
      .map(parseItem)
      .filter((item): item is SupportResponse => item !== null);
  } else {
    // A backend older than `responses[]` only has `distress.response`. Read it rather than
    // lose it: a distress message must reach the person whichever field carries it.
    const distress = isRecord(body.distress) ? body.distress : null;
    const copy = distress && isRecord(distress.response) ? distress.response : null;
    const item = copy ? parseItem({ ...copy, kind: 'distress', level: distress?.tier }) : null;
    responses = item ? [item] : [];
  }

  // Should the acknowledgement ever arrive inside responses[] as well, show it once.
  const ack = text(body.ack_message);
  const ackMessage = ack && !responses.some(item => item.message === ack) ? ack : null;

  return { responses, ackMessage };
}

/**
 * The link a resource row opens, or null when the row should be shown but not tappable.
 *
 * A phone or text value is reduced to its digits (and a leading +) because `tel:` and
 * `sms:` links with spaces or brackets fail on iOS. A value with letters in it is left
 * alone and not made tappable: stripping the letters from a number like 1-800-ACS-2345
 * would dial somewhere else.
 */
export function resourceHref(resource: SupportResource): string | null {
  if (resource.kind === 'phone' || resource.kind === 'text') {
    if (/[a-z]/i.test(resource.value)) return null;
    const digits = resource.value.replace(/[^\d+]/g, '').replace(/(?!^)\+/g, '');
    if (!/\d/.test(digits)) return null;
    return `${resource.kind === 'phone' ? 'tel' : 'sms'}:${digits}`;
  }
  if (resource.kind === 'url') {
    return /^https?:\/\//i.test(resource.value) ? resource.value : null;
  }
  return null;
}
