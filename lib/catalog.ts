export const DEFAULT_SHIRT_PRICE = 112.25;
export const EXTRA_SHIRT_PRICE = DEFAULT_SHIRT_PRICE;
export const CUSTOM_PRICES: Record<number, number> = {5:561.25,10:1122.50,15:1683.75,20:2245};
export const SINGLE_PACK_INDEX=5;
export const SINGLE_SHIRT_PRICE=180;
export const packs=[
{name:'יום הולדת משפחתי',tag:'SUPER FAMILY',n:4,price:449,desc:'הילד גיבור־על. כל המשפחה לצידו.',icon:'✳',cls:'orange',image:'/family-shared-v2.webp'},
{name:'הכלה והחברות',tag:'BRIDE SQUAD',n:6,price:673.50,desc:'שש חברות. עיר אחת. ערב שלכן.',icon:'♡',cls:'pink',image:'/bride-shared-v2.webp'},
{name:'החתן והחבר׳ה',tag:'THE WOLF PACK',n:6,price:673.50,desc:'הקאסט שלכם. המסיבה שלכם.',icon:'✦',cls:'blue',image:'/groom-shared-v2.webp'},
{name:'צוות עם אופי',tag:'TEAM SPIRIT',n:10,price:1122.50,desc:'מעצבים את האנשים שמאחורי הצוות.',icon:'↗',cls:'green',image:'/tech-team.webp'},
{name:'הרעיון שלכם',tag:'YOUR OWN THING',n:5,price:561.25,desc:'כל רעיון, כל אירוע. עיצוב שנולד מכם.',icon:'✺',cls:'custom',image:'/shirts.webp'},
{name:'חולצה אחת. מתנה אישית.',tag:'ONE OF A KIND',n:1,price:SINGLE_SHIRT_PRICE,desc:'אדם אחד, סיפור אחד ועיצוב שנוצר במיוחד בשבילו.',icon:'✦',cls:'single',image:'/shirts.webp'}
];
/**
 * The team package can be ordered with a separate design for every shirt instead of one
 * shared design. It costs a fixed surcharge per shirt on top of the quantity price.
 */
export const INDIVIDUAL_DESIGN_PACK=3;
export const INDIVIDUAL_DESIGN_SURCHARGE=50;
/** A revision round after the included one. Like the surcharge above, this is the default; the admin price list sets the fee in force. */
export const EXTRA_REVISION_PRICE=100;
export type DesignMode='shared'|'individual';
/** The design choice that applies to a package; anything but the team package is always one shared design. */
export function designModeFor(pack:number,value:unknown):DesignMode{return pack===INDIVIDUAL_DESIGN_PACK&&value==='individual'?'individual':'shared';}
export function designSurcharge(pack:number,quantity:number,value:unknown,perShirt:number=INDIVIDUAL_DESIGN_SURCHARGE){return designModeFor(pack,value)==='individual'?perShirt*quantity:0;}
/** The package name as staff and customers read it, with the design choice when it is not the default. */
export function packageLabel(pack:number,value:unknown){return packs[pack].name+(designModeFor(pack,value)==='individual'?' · עיצוב אישי לכל חולצה':'');}
// Four is the starting suggestion; customers can reduce the same order to one.
export const DEFAULT_SHIRT_QUANTITY=4;
export const MIN_SHIRT_QUANTITY=1;
export const MAX_SHIRT_QUANTITY=100;
export function isOrderQuantity(value:unknown):value is number{
 return typeof value==='number'&&Number.isInteger(value)&&value>=MIN_SHIRT_QUANTITY&&value<=MAX_SHIRT_QUANTITY;
}
export function isPackageQuantity(pack:number,value:unknown):value is number{
 return Number.isInteger(pack)&&pack>=0&&pack<packs.length&&(pack===SINGLE_PACK_INDEX?value===1:isOrderQuantity(value));
}
export function calculatePrice(pack:number,quantity:number){
 if(!isPackageQuantity(pack,quantity))throw new Error('Invalid package or quantity');
 if(pack===SINGLE_PACK_INDEX)return SINGLE_SHIRT_PRICE;
 if(pack===4)return Math.round(DEFAULT_SHIRT_PRICE*quantity*100)/100;
 return packs[pack].price+(quantity-packs[pack].n)*EXTRA_SHIRT_PRICE;
}
export const SIZES=['S','M','L','XL','2XL','3XL'] as const;
export const CHILD_SIZES=['2','4','6','8','10','12','14','16','18'] as const;
export const COLORS=['white','black','gray'] as const;
export const COLOR_LABELS={white:'לבן',black:'שחור',gray:'אפור'};
export type ShirtSizeType='adult'|'child';
export type ShirtSelection={size:string;color:string;sizeType?:ShirtSizeType};
export function isAllowedShirtSize(size:unknown,sizeType:unknown):boolean{
 const type=sizeType===undefined?'adult':sizeType;
 if(typeof size!=='string')return false;
 if(type==='adult')return SIZES.some(value=>value===size);
 if(type==='child')return CHILD_SIZES.some(value=>value===size);
 return false;
}
export function shirtSizeLabel(shirt:Pick<ShirtSelection,'size'|'sizeType'>):string{
 return shirt.sizeType==='child'?'ילד, גיל '+shirt.size:'מבוגר '+shirt.size;
}
export function validateShirts(value:unknown,quantity:number):value is ShirtSelection[]{
 return Array.isArray(value)&&value.length===quantity&&value.every(item=>{
  if(!item||typeof item!=='object')return false;
  const shirt=item as Record<string,unknown>;
  return isAllowedShirtSize(shirt.size,shirt.sizeType)&&COLORS.some(color=>color===shirt.color);
 });
}
