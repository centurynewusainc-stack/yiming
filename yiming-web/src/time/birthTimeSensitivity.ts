import { calculateAstrologyCoreChart } from '../games/astrology/engine'
import { calculateHumanDesignCoreChart } from '../games/human-design/engine'
import { calculateZiweiCoreChart } from '../games/ziwei/engine'
import { calculateBaziPillars } from '../games/bazi/engine/baziEngineAdapter'
import type { PreciseBirthMoment } from './preciseBirthMoment'

export type BirthTimeSensitivityLevel='stable'|'critical'|'changed'
export type BirthTimeSensitivitySample = { offsetMinutes:number; localDate:string; localTime:string; hourBranch:string; baziHourPillar:string; ascendant?:string; ascendantSign?:string; midheaven?:string; midheavenSign?:string; humanDesignGates:string; ziweiLifePalace?:string; ziweiBodyPalace?:string; warnings:string[] }
export type BirthTimeSensitivityResult = { samples:BirthTimeSensitivitySample[]; fields:Array<{key:string;label:string;level:BirthTimeSensitivityLevel;values:string[]}>; metadata:{timezoneId:string;latitude?:number;longitude?:number;tzdbVersion:string;rangeMinutes:number;offsets:number[]}; boundaries:string[] }
const BRANCHES=['子','丑','寅','卯','辰','巳','午','未','申','酉','戌','亥']
const shiftCivil=(date:string,time:string,offset:number)=>{const [year,month,day]=date.split('-').map(Number);const [hour,minute]=time.split(':').map(Number);const value=new Date(Date.UTC(year,month-1,day,hour,minute+offset));return {localDate:value.toISOString().slice(0,10),localTime:value.toISOString().slice(11,16),hour:value.getUTCHours()}}
const unique=(values:Array<string|undefined>)=>[...new Set(values.filter((value):value is string=>Boolean(value)))]

export function calculateBirthTimeSensitivity(moment:PreciseBirthMoment,gender:'male'|'female'='female'):BirthTimeSensitivityResult{
  const range=Math.max(5,Math.min(180,moment.uncertaintyMinutes || 60)); const offsets=[-range,-60,-30,-15,-5,0,5,15,30,60,range].filter((value)=>Math.abs(value)<=range).filter((value,index,all)=>all.indexOf(value)===index).sort((a,b)=>a-b)
  const samples=offsets.map((offsetMinutes)=>{const shifted=shiftCivil(moment.localDate,moment.localTime,offsetMinutes);const warnings:string[]=[];let ascendant;let ascendantSign;let midheaven;let midheavenSign;let ziweiLifePalace;let ziweiBodyPalace;let humanDesignGates='计算失败';let baziHourPillar='计算失败'
    try{const [year,month,day]=shifted.localDate.split('-').map(Number);const [hour,minute]=shifted.localTime.split(':').map(Number);baziHourPillar=calculateBaziPillars({year,month,day,hour,minute}).hour}catch(cause){warnings.push(cause instanceof Error?cause.message:'八字时柱计算失败')}
    try{const chart=calculateHumanDesignCoreChart({birthDate:shifted.localDate,birthTime:shifted.localTime,timezone:moment.timezoneId});humanDesignGates=chart.bodygraph.activeGates.join('、')||'无'}catch(cause){warnings.push(cause instanceof Error?cause.message:'人类图候选计算失败')}
    if(moment.location)try{const chart=calculateAstrologyCoreChart({birthDate:shifted.localDate,birthTime:shifted.localTime,timezone:moment.timezoneId,latitude:moment.location.latitude,longitude:moment.location.longitude,altitudeMeters:moment.location.altitudeMeters});ascendantSign=chart.ascendant.sign;midheavenSign=chart.midheaven.sign;ascendant=`${chart.ascendant.sign} ${chart.ascendant.degreeInSign.toFixed(2)}°`;midheaven=`${chart.midheaven.sign} ${chart.midheaven.degreeInSign.toFixed(2)}°`}catch(cause){warnings.push(cause instanceof Error?cause.message:'占星候选计算失败')}
    try{const chart=calculateZiweiCoreChart({birthDate:shifted.localDate,birthTime:shifted.localTime,timezone:moment.timezoneId,gender,...(moment.location?{latitude:moment.location.latitude,longitude:moment.location.longitude,altitudeMeters:moment.location.altitudeMeters}:{}),leapMonthPolicy:'same-month'});ziweiLifePalace=chart.lifePalace;ziweiBodyPalace=chart.bodyPalace}catch(cause){warnings.push(cause instanceof Error?cause.message:'紫微候选计算失败')}
    return {offsetMinutes,localDate:shifted.localDate,localTime:shifted.localTime,hourBranch:BRANCHES[Math.floor(((shifted.hour+1)%24)/2)],baziHourPillar,ascendant,ascendantSign,midheaven,midheavenSign,humanDesignGates,ziweiLifePalace,ziweiBodyPalace,warnings}
  })
  const definitions=[['baziHourPillar','八字时柱','baziHourPillar'],['ascendant','上升点','ascendantSign'],['midheaven','天顶','midheavenSign'],['humanDesignGates','人类图激活闸门','humanDesignGates'],['ziweiLifePalace','紫微命宫','ziweiLifePalace'],['ziweiBodyPalace','紫微身宫','ziweiBodyPalace']] as const
  const center=samples.find((sample)=>sample.offsetMinutes===0)
  const fields=definitions.map(([key,label,compareKey])=>{const values=unique(samples.map((sample)=>sample[key]));const compared=unique(samples.map((sample)=>sample[compareKey]));const centerValue=center?.[compareKey];const nearChanged=samples.some((sample)=>Math.abs(sample.offsetMinutes)<=15&&sample.offsetMinutes!==0&&sample[compareKey]&&sample[compareKey]!==centerValue);const level:BirthTimeSensitivityLevel=compared.length<=1?'stable':nearChanged?'critical':'changed';return {key,label,level,values}})
  return {samples,fields,metadata:{timezoneId:moment.timezoneId,latitude:moment.location?.latitude,longitude:moment.location?.longitude,tzdbVersion:moment.tzdbVersion,rangeMinutes:range,offsets},boundaries:['这是时间敏感性比较，不是出生时刻反推结论。','临界表示中心前后 15 分钟内发生离散边界变化；变化表示更远采样点出现变化。','上升点和天顶的度数会连续变化，此处以星座是否跨界判定稳定级别。','人类图与紫微结果均处于项目候选规则层，未经外部双来源评审不得作为确定事实。']}
}
