import { describe, expect, it } from 'vitest'
import { deriveHumanDesignBodygraph } from './bodygraph'
import type { HumanDesignActivation } from './types'

const activations=(gates:number[]):HumanDesignActivation[]=>gates.map((gate,index)=>({side:'personality',body:`B${index}`,label:`B${index}`,gate,line:1,longitude:index,retrograde:false,status:'candidate-closed'}))
describe('Human Design structural candidate rules',()=>{
  it('derives a generator from a defined sacral without a throat motor connection',()=>{const graph=deriveHumanDesignBodygraph(activations([2,14]));expect(graph.definedCenters).toEqual(expect.arrayContaining(['g','sacral']));expect(graph.type).toBe('generator');expect(graph.authority).toBe('sacral')})
  it('derives emotional authority before sacral authority',()=>{const graph=deriveHumanDesignBodygraph(activations([59,6]));expect(graph.type).toBe('generator');expect(graph.authority).toBe('emotional')})
  it('keeps an empty definition as reflector candidate',()=>{const graph=deriveHumanDesignBodygraph(activations([1]));expect(graph.type).toBe('reflector');expect(graph.authority).toBe('lunar');expect(graph.definition).toBe('none')})
})
