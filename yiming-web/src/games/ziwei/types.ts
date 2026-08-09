import type { TimePolicyComparison } from '../../time/timePolicyComparison'
export type ZiweiGender = 'male' | 'female'
export type ZiweiLeapMonthPolicy='reject'|'same-month'|'next-month'
export type ZiweiDayBoundaryPolicy='civil-midnight'|'zi-starts-23'
export interface ZiweiInput { birthDate:string;birthTime:string;gender:ZiweiGender;timezone?:string;latitude?:number;longitude?:number;altitudeMeters?:number;ambiguousTime?:'earlier'|'later'|'reject';leapMonthPolicy?:ZiweiLeapMonthPolicy;dayBoundaryPolicy?:ZiweiDayBoundaryPolicy }
export interface ZiweiPolicy { version:'ziwei-core-v3';calendarInput:'solar';timezone:string;dayBoundary:ZiweiDayBoundaryPolicy;hourBoundary:'zi-starts-23';leapMonth:ZiweiLeapMonthPolicy;trueSolarTime:false;starMatrixStatus:'candidate-closed' }
export interface ZiweiPalace { index: number; branch: string; stem: string; ganZhi: string; name: string; isLifePalace: boolean; isBodyPalace: boolean; mainStars: []; candidateMainStars: string[] }
export interface ZiweiCoreChart { id:string;method:'ziwei';policy:ZiweiPolicy;input:ZiweiInput&{timezone:string};resolvedUtc:string;utcOffsetMinutes:number;timePolicyComparison?:TimePolicyComparison;lunar:{year:number;month:number;effectiveMonth:number;day:number;isLeapMonth:boolean;yearGanZhi:string;hourBranch:string;calendarDate:string};lifePalace:string;bodyPalace:string;fiveElementBureau:{element:'水'|'木'|'金'|'土'|'火';number:2|3|4|5|6;label:string;naYin:string};palaces:ZiweiPalace[];boundaries:string[] }
