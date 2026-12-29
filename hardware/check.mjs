// Deliberately conservative classroom policy, independent of the Arduino size report.
const flash = 0x10000000, ram = 0x20000000;
export const limits = { flash: 1536*1024, ram: 192*1024 };

export function inspect(uf2, elf) {
  const view = bytes => new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  const f = view(uf2), e = view(elf);
  const pages = f.byteLength/512;
  if (!Number.isInteger(pages) || !pages || pages*256>limits.flash)
    throw Error("Invalid or oversized UF2");
  for (let i=0;i<pages;i++) {
    const word = n => f.getUint32(i*512+n*4,true);
    if (word(0)!==0x0a324655 || word(1)!==0x9e5d5157 ||
        word(2)!==0x2000 || word(3)!==flash+i*256 || word(4)!==256 ||
        word(5)!==i || word(6)!==pages || word(7)!==0xe48bff56 ||
        word(127)!==0x0ab16f30)
      throw Error("Invalid, noncontiguous or non-RP2040 UF2");
  }
  // ELF32 little-endian ARM. Count every allocated RAM section including
  // zero-initialized and NOLOAD data. Reject unknown memory regions.
  const u32 = n => e.getUint32(n,true), u16 = n => e.getUint16(n,true);
  if(e.byteLength<52 || u32(0)!==0x464c457f || u16(4)!==257 || u16(18)!==40 ||
     u16(46)!==40 || u32(32)+40*u16(48)>e.byteLength) throw Error("Invalid ARM ELF");
  const strings=u16(50);
  if (strings>=u16(48)) throw Error("Invalid ELF section table");
  const names=u32(32)+40*strings;
  function sectionName(offset) {
    if (!strings) return "";
    let name="";
    for(let i=offset;i<u32(names+20) && name.length<64;++i) {
      const ch=e.getUint8(u32(names+16)+i);
      if(!ch) break;
      name+=String.fromCharCode(ch);
    }
    return name;
  }
  let bytes=0, code=false;
  const usage=[];
  for(let i=0;i<u16(48);++i) {
    const p=u32(32)+40*i, addr=u32(p+12), size=u32(p+20);
    if (!(u32(p+8)&2) || !size) continue;
    if (addr>=ram && addr+size<=ram+264*1024) {
      const name=sectionName(u32(p));
      usage.push(name+" "+size+" @ "+addr.toString(16)+" type "+u32(p+4));
      // The Pico SDK reserves the unused RAM tail as a dynamic heap.
      // Exclude only that linker reservation, never .bss or other NOLOAD data.
      if (name===".heap" && u32(p+4)===8) continue;
      bytes+=size;
    }
    else if (addr>=flash && addr+size<=flash+limits.flash) code=true;
    else throw Error("ELF section outside XIAO memory budget");
  }
  if (typeof process!=="undefined" && process.env.CI) console.log("RAM sections",usage);
  if(!code || !bytes || bytes>limits.ram) throw Error("Invalid static memory allocation ("+bytes+" bytes of RAM)");
  return {flash:pages*256, ram:bytes};
}
