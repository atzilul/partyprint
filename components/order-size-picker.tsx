'use client';
import {useEffect,useRef,useState} from 'react';
import {Check,ChevronLeft,Shirt,X,LoaderCircle} from 'lucide-react';
import {ShirtOptions,defaultShirts} from './shirt-options';
import {SizeGuide} from '@/app/order-experience';
import {validateShirts} from '@/lib/catalog';
import type {ShirtSelection} from '@/lib/catalog';
import type {Dispatch,SetStateAction} from 'react';
type Props={quantity:number;value:ShirtSelection[]|null;draft:ShirtSelection[];onDraft:Dispatch<SetStateAction<ShirtSelection[]>>;onConfirm:(v:ShirtSelection[])=>void;
 /** The visitor said they do not know the sizes yet; the form then lets them continue without a choice. */
 later:boolean;onLater:()=>void;
 /** Rises each time the form asks for the sizes itself (the visitor tried to continue without them). */
 openRequest:number;disabled?:boolean;onOpenChange:(v:boolean)=>void};
export default function OrderSizePicker({quantity,value,draft,onDraft,onConfirm,later,onLater,openRequest,disabled=false,onOpenChange}:Props){
 const dialog=useRef<HTMLDialogElement>(null);const [open,setOpen]=useState(false),[attempt,setAttempt]=useState(0),[error,setError]=useState('');const complete=validateShirts(value,quantity);
 useEffect(()=>{const node=dialog.current;if(!node)return;if(open&&!node.open)node.showModal();else if(!open&&node.open)node.close();onOpenChange(open);return()=>{};},[open]);
 const active=Array.from({length:quantity},(_,i)=>draft[i]??defaultShirts(1)[0]);
 const change:Dispatch<SetStateAction<ShirtSelection[]>>=update=>{onDraft(previous=>{const visible=Array.from({length:quantity},(_,i)=>previous[i]??defaultShirts(1)[0]);const next=typeof update==='function'?update(visible):update;return [...next,...previous.slice(quantity)];});setError('');};
 function show(){if(disabled)return;setAttempt(0);setError('');if(complete)onDraft(previous=>[...value.map(v=>({...v})),...previous.slice(quantity)]);setOpen(true);}
 // The picker is mounted only on the shirts step: coming back to that step must not replay an old request.
 const seenRequest=useRef(openRequest);
 useEffect(()=>{if(openRequest===seenRequest.current)return;seenRequest.current=openRequest;show();},[openRequest]);
 function confirm(){if(!validateShirts(active,quantity)){setError('בחרו גיל לכל חולצת ילד לפני אישור המידות.');setAttempt(v=>v+1);return;}onConfirm(active.map(v=>({...v})));setOpen(false);}
 return <div className="pp-size-choice" data-complete={complete}>
 <button type="button" className="pp-size-entry" data-state={disabled?'loading':complete?'success':later?'later':'default'} aria-busy={disabled} aria-haspopup="dialog" aria-controls="order-size-dialog" disabled={disabled} onClick={show}><span className="pp-size-entry-icon" aria-hidden="true">{disabled?<LoaderCircle className="pp-spinner" size={24}/>:complete?<Check size={24}/>:<Shirt size={24}/>}<span className="pp-size-entry-swatches"><i/><i/><i/></span></span><span><b>מידות וצבעים</b><small>{complete?(quantity===1?'המידה והצבע נבחרו':'נבחרו מידות ל־'+quantity+' חולצות'):later?'נשלים אחר כך. לחצו כדי לבחור עכשיו':'בוחרים מידה וצבע לכל חולצה'}</small></span><ChevronLeft size={18}/></button>
 <dialog id="order-size-dialog" ref={dialog} className="pp-order-flow pp-size-dialog" aria-labelledby="order-size-dialog-title" onCancel={e=>{e.preventDefault();setOpen(false);}} onClose={()=>setOpen(false)}>
 <header><div><h2 id="order-size-dialog-title">מידות וצבעים לחולצות</h2><p>{quantity===1?'חולצה אחת':quantity+' חולצות'} · אפשר לשנות כל חולצה בנפרד</p></div><button type="button" className="pp-text-button" aria-label="סגירת בחירת המידות" onClick={()=>setOpen(false)}><X size={20}/></button></header>
 <div className="pp-size-dialog-body">{open&&<><ShirtOptions items={active} onChange={change} validationAttempt={attempt}/><div className="pp-size-guide"><SizeGuide/></div></>}<p className="pp-help pp-size-dialog-note">אפשר לשנות את המידות עד אישור ההדפסה.</p>{error&&<p className="pp-error" role="alert">{error}</p>}</div>
 <footer><button type="button" className="pp-primary" onClick={confirm}>אישור המידות לבקשה<Check size={17}/></button><button type="button" className="pp-secondary pp-size-later" onClick={()=>{onLater();setOpen(false);}}>עוד לא יודעים את כל המידות</button><button type="button" className="pp-text-button" onClick={()=>setOpen(false)}>חזרה לטופס</button></footer>
 </dialog></div>;
}
