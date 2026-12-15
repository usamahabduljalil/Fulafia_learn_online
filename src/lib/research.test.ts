import { describe, expect, it } from "vitest";
import { windowSignals } from "./research";
describe("research signal availability",()=>{
  it("does not fabricate zero values for missing sensors",()=>{
    const result=windowSignals(0,0,0,0,0,0,0);
    expect(result).toEqual({availability:{face:false,focus:false,audio:false},attention:null,screenFocus:null,voice:null});
  });
  it("distinguishes observed absence and silence from a failed sensor",()=>{
    const result=windowSignals(15,0,30,0,30,0,0);
    expect(result.attention).toBe(0);expect(result.voice).toBe(0);expect(result.screenFocus).toBe(0);
    expect(Object.values(result.availability).every(Boolean)).toBe(true);
  });
  it("requires minimum coverage and computes observed proportions",()=>{
    expect(windowSignals(9,9,23,23,23,0,0).attention).toBeNull();
    const result=windowSignals(10,8,24,21,24,5,1);
    expect(result.attention).toBe(80);expect(result.screenFocus).toBe(88);expect(result.voice).toBe(45);
  });
  it("caps participation at 100",()=>expect(windowSignals(15,15,30,30,30,30,20).voice).toBe(100));
});
