// Shared by the listing and export so exported rows match the selected filters.
export function israelDay(now=new Date()) {return new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Jerusalem',year:'numeric',month:'2-digit',day:'2-digit'}).format(now)}
export function orderQuery(params:URLSearchParams, today=israelDay()) {
 const clauses:string[]=[],args:string[]=[];
 const status=params.get('status')||'',q=(params.get('q')||'').trim().slice(0,100);
 if(status){clauses.push('status=?');args.push(status)}
 if(q){const search='%'+q.replace(/[\\%_]/g,'\\$&')+'%';clauses.push("(json_extract(data,'$.name') LIKE ? ESCAPE '\\' OR json_extract(data,'$.phone') LIKE ? ESCAPE '\\' OR id LIKE ? ESCAPE '\\' OR json_extract(data,'$.email') LIKE ? ESCAPE '\\')");args.push(search,search,search,search)}
 const due="coalesce(json_extract(data,'$.dueDate'),'')";
 const focus=params.get('focus')||'';if(focus==='archive')clauses.push("(json_extract(data,'$.archivedAt') IS NOT NULL OR json_extract(data,'$.cancelledAt') IS NOT NULL)");else clauses.push("json_extract(data,'$.archivedAt') IS NULL AND json_extract(data,'$.cancelledAt') IS NULL");if(focus==='task')clauses.push("json_extract(data,'$.taskDue')<=strftime('%Y-%m-%dT%H:%M','now') AND coalesce(json_extract(data,'$.taskDone'),0)=0");if(focus==='balance')clauses.push("json_extract(data,'$.mode')!='lead' AND json_extract(data,'$.price')>coalesce((SELECT sum(CASE WHEN json_extract(j.value,'$.kind')='refund' THEN -json_extract(j.value,'$.amount') ELSE json_extract(j.value,'$.amount') END) FROM json_each(data,'$.payments') j),0)");
 if(focus==='overdue'){clauses.push(`status!='shipped' AND ${due}!='' AND ${due}<?`);args.push(today)}
 if(focus==='today'){clauses.push(`status!='shipped' AND ${due}=?`);args.push(today)}
 if(focus==='no_mail')clauses.push("coalesce(json_extract(data,'$.emailStatus'),'')!='accepted'");
 if(focus==='changes')clauses.push("json_extract(data,'$.approval.state')='changes'");
 if(focus==='followup')clauses.push("status='review' AND max(updated_at,coalesce(json_extract(data,'$.followUpAt'),''))<=strftime('%Y-%m-%dT%H:%M:%fZ','now','-3 days')");
 // Shipped at least 3 days ago (by last change) and no review request noted yet: time to ask for a photo and a review.
 if(focus==='reviews')clauses.push("status='shipped' AND updated_at<=strftime('%Y-%m-%dT%H:%M:%fZ','now','-3 days') AND json_extract(data,'$.reviewAskedAt') IS NULL");
 if(focus==='open')clauses.push("status!='shipped'");
 if(focus==='lead')clauses.push("json_extract(data,'$.mode')='lead'");
 // Who handles the order: one address, or 'none' for orders nobody was assigned to.
 const assignee=(params.get('assignee')||'').trim().toLowerCase().slice(0,160);
 if(assignee==='none')clauses.push("coalesce(json_extract(data,'$.assignee'),'')=''");else if(assignee){clauses.push("json_extract(data,'$.assignee')=?");args.push(assignee)}
 // Calendar filters refer to the agreed target date, not the request creation date.
 for(const [key,op] of [['from','>='],['to','<=']]){const day=params.get(key)||'';if(/^\d{4}-\d{2}-\d{2}$/.test(day)){clauses.push(`${due}!='' AND ${due}${op}?`);args.push(day)}}
 const sorts:Record<string,string>={newest:'created_at DESC,id DESC',oldest:'created_at ASC,id ASC',updated:'updated_at DESC,id DESC',due:`CASE WHEN ${due}='' THEN 1 ELSE 0 END,${due} ASC,created_at DESC`,value:"CAST(json_extract(data,'$.price') AS REAL) DESC,created_at DESC"};
 return {where:clauses.join(' AND ')||'1=1',args,sort:sorts[params.get('sort')||'']||sorts.newest};
}
// Neutralize spreadsheet formula injection, including whitespace-prefixed formulas.
export function csvCell(value:unknown){let s=String(value??'');if(/^[\s\uFEFF]*[=+@-]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'}
