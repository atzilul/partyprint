/** Shared by the admin screens and the server: who can handle an order and how a typed-in order is labelled. No server imports here. */
export type AssigneeRole='owner'|'manager'|'designer'|'printer';
export type OrderAssignee={email:string;name:string;role:AssigneeRole};
export const ASSIGNEE_ROLE_LABELS:Record<AssigneeRole,string>={owner:'בעל האתר',manager:'ניהול',designer:'עיצוב',printer:'הדפסה'};
/** How an order reached the studio when a manager typed it in. */
export const MANUAL_CHANNELS={phone:'טלפון',whatsapp:'WhatsApp',other:'אחר'} as const;
export type ManualChannel=keyof typeof MANUAL_CHANNELS;
/** The stored source of a typed-in order. */
export function manualSource(channel:ManualChannel){return 'manual-'+channel}
export function isManualSource(source?:string){return !!source&&source.startsWith('manual-')&&Object.hasOwn(MANUAL_CHANNELS,source.slice(7))}
/** A source as staff read it: typed-in orders name their channel, site orders keep their source. */
export function sourceLabel(source?:string,fallback='לא תועד'){
 if(!source)return fallback;
 return isManualSource(source)?'הוזנה ידנית · '+MANUAL_CHANNELS[source.slice(7) as ManualChannel]:source;
}
