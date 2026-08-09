import { describe,expect,it } from 'vitest'
import { calculateAspectEvents } from './aspectEvents'

describe('astrology exact aspect events',()=>{
  it('returns ordered, bounded and reproducible candidate events',()=>{const input={centerUtc:'2000-01-01T04:00:00.000Z',latitude:31.2304,longitude:121.4737,daysBefore:15,daysAfter:15};const first=calculateAspectEvents(input);const second=calculateAspectEvents(input);expect(first).toEqual(second);expect(first.length).toBeGreaterThan(0);expect(first.every(item=>item.orb<=0.75&&item.status==='candidate-closed')).toBe(true);expect(first.map(item=>item.utc)).toEqual([...first.map(item=>item.utc)].sort())})
})
