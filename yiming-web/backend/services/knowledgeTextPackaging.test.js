import { describe,expect,it } from 'vitest'
import { createRequire } from 'node:module'
const require=createRequire(import.meta.url)
const {buildChapters,buildTextImportPackage}=require('./knowledgeTextPackaging')
const item={id:'text_demo',title:'示例书',bookId:'book.demo',editionLabel:'校订版',domain:'bazi',sourceUrl:'https://example.test/book',sourceLabel:'示例来源',rightsBasis:'public_domain_verified',status:'reviewed',createdAt:1,segments:[{id:'seg_1',originalText:'# 卷一'},{id:'seg_2',originalText:'天地玄黄'},{id:'seg_3',originalText:'第二章 用法'},{id:'seg_4',originalText:'宇宙洪荒'}],processedSegmentIds:['seg_1','seg_2','seg_3','seg_4'],appliedCorrections:{seg_2:'天地玄黃'}}
const catalog={books:[{id:'book.demo',domains:['bazi']}],editions:[{id:'edition.demo.reviewed',bookId:'book.demo',label:'校订版',licenseStatus:'public-domain',ingestAllowed:true,reviewStatus:'reviewed'}]}
describe('text book packaging',()=>{
  it('detects chapters and emits locator-complete reviewed passages',()=>{const chapters=buildChapters(item);expect(chapters.map((entry)=>entry.title)).toEqual(['卷一','第二章 用法']);const result=buildTextImportPackage({item,catalog});expect(result.gate.publishAllowed).toBe(true);expect(result.passages).toHaveLength(2);expect(result.passages[0]).toMatchObject({editionId:'edition.demo.reviewed',reviewStatus:'reviewed',correctionProvenance:'ai-suggested-human-approved',locator:{chapter:'卷一'}})})
  it('blocks duplicate and unresolved editions',()=>{const duplicate=buildTextImportPackage({item,catalog,existingPassages:[{passageId:'passage.old',normalizedText:'天地玄黃'}]});expect(duplicate.gate.publishAllowed).toBe(false);expect(duplicate.gate.blockers).toContain('duplicate-passages-detected');const unresolved=buildTextImportPackage({item,catalog:{books:[],editions:[]}});expect(unresolved.gate.blockers).toEqual(expect.arrayContaining(['book-not-in-catalog','edition-not-uniquely-resolved']))})
})
