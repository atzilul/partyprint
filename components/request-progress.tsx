import {Check,Sparkles} from 'lucide-react';

// Contact details are explicitly saved before the optional idea screen.
// `intro` is the opening screen: the three steps are shown as still ahead, none of them current.
export default function RequestProgress({stage,onStep,disabled=false,complete=false,intro=false}:{stage:0|1|2;onStep?:(step:number)=>void;disabled?:boolean;complete?:boolean;intro?:boolean}){
 const labels=['החולצות','פרטי קשר','הרעיון שלכם'];
 return <div className="pp-progress" data-stage={intro?0:stage+1} data-complete={complete}>
  <div className="pp-progress-caption"><span><Sparkles size={15} aria-hidden="true"/>{complete?'יש! הרעיון שלכם הגיע לסטודיו':intro||stage===0?'3 צעדים קצרים':stage===1?'כמעט שם':'צעד אחרון'}</span>{!intro&&<b>{complete?'הפנייה נשמרה':'צעד '+(stage+1)+' מתוך 3'}</b>}</div>
  <div className="pp-progress-track" role="progressbar" aria-label="ההתקדמות שלכם" aria-valuemin={0} aria-valuemax={3} aria-valuenow={intro?0:stage+1} aria-valuetext={complete?'הפנייה נשמרה בסטודיו':intro?'3 צעדים קצרים':'צעד '+(stage+1)+' מתוך 3: '+labels[stage]}><span className={'pp-progress-fill pp-progress-fill-'+(intro?'intro':stage)}/></div>
  <ol className="pp-steps" aria-label="שלבי הפנייה">{labels.map((label,i)=><li key={label} aria-current={!intro&&stage===i?'step':undefined} className={!intro&&stage>=i?'is-active':''}>{onStep&&i<2?<button type="button" disabled={disabled} onClick={()=>onStep(i)} aria-label={'שלב '+(i+1)+': '+label}><span aria-hidden="true">{stage>i?<Check size={14}/>:i+1}</span>{label}</button>:<span className="pp-progress-future"><span aria-hidden="true">{complete?<Check size={14}/>:i+1}</span>{label}</span>}</li>)}</ol>
 </div>;
}
