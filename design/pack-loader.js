// Offline web edition. Accept only the build pinned by the downloaded project.
// No archive extraction, server, remote requests or access to nearby files.
(() => {
  'use strict';
  const $ = id => document.getElementById('pack'+id);
  const pin = window.OpenStonePin;
  const decoder = new TextDecoder();
  const asHex = buffer => Array.from(new Uint8Array(buffer), n => n.toString(16).padStart(2,'0')).join('');
  const hash = async bytes => asHex(await crypto.subtle.digest('SHA-256', bytes));
  const manage = location.hash === '#packs';
  let db, busy = false, active = false;
  const message = text => { $('Status').textContent = text };
  function lock(value) {
    busy = value;
    for (const id of ['Pick','File','Remember','Play','Forget']) $(id).disabled = busy;
    if (!db) $('Remember').disabled = true;
    $('Drop').setAttribute('aria-busy', String(busy));
    $('Progress').hidden = !busy;
    if (busy) $('Progress').value = 0;
  }
  function available(ready) {
    active = ready;
    $('Play').hidden = $('Forget').hidden = !ready;
  }
  function database() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open('openstone.resource.v1', 1);
      request.onupgradeneeded = () => request.result.createObjectStore('pack');
      request.onsuccess = () => resolve(request.result);
      request.onblocked = request.onerror = () => reject(new Error('本机缓存不可用'));
    });
  }
  // Commit the index last. An interrupted import can never appear ready.
  function cache(operation, ...args) {
    return new Promise((resolve, reject) => {
      const tx = db.transaction('pack', operation === 'get' ? 'readonly' : 'readwrite');
      const request = tx.objectStore('pack')[operation](...args);
      tx.oncomplete = () => resolve(request.result);
      tx.onabort = () => reject(tx.error || new Error('缓存写入失败'));
    });
  }
  async function rememberPart(value,key) {
    try {
      await cache('put',value,key);
    } catch (err) {
      // A failed write should never keep a verified file from opening.
      if (err.name === 'QuotaExceededError') throw err;
      await new Promise(resolve => setTimeout(resolve,250));
      await cache('put',value,key);
    }
  }
  function validateBrowser(){
    if (!pin || !crypto.subtle) throw Error('请完整解压项目，用新版 Chrome、Edge 或 Safari 打开 index.html。');
  }
  async function readManifest(bytes) {
    if (!(bytes instanceof ArrayBuffer) || bytes.byteLength > 8*1024*1024 || await hash(bytes) !== pin.manifest)
      throw Error('资源包与此版本不匹配，请使用配套的 OpenStone 2.2 资源包。');
    const m = JSON.parse(decoder.decode(bytes));
    m.end = pin.bytes - bytes.byteLength - 12;
    if (m.format !== 1 || m.chunk !== 8*1024*1024 || m.blocks.length !== Math.ceil(m.end/m.chunk) ||
        !Number.isSafeInteger(m.page) || m.page < 1 || m.page > 80*1024*1024)
      throw Error('资源索引无效，请更换资源包。');
    return m;
  }
  async function inspect(file) {
    validateBrowser();
    if (!file || !/\.ospack$/i.test(file.name)) throw Error('请选择 .ospack 文件。GitHub 下载的 ZIP 请先解压。');
    if (file.size !== pin.bytes) throw Error('文件大小不符，请检查资源包版本和下载进度。');
    const footer = await file.slice(-12).arrayBuffer();
    const size = new DataView(footer).getUint32(0,true);
    if (decoder.decode(footer.slice(4)) !== 'OSPACK01' || size < 1 || size > 8*1024*1024)
      throw Error('无法识别此资源包，请使用完整的 .ospack 文件。');
    const bytes = await file.slice(-12-size,-12).arrayBuffer();
    return {bytes, m:await readManifest(bytes)};
  }
  async function launch(source, m) {
    // Hash the actual in-memory document before using it, including on
    // cached launches. Images are served only as typed, bounded Blob slices.
    const raw = await source.slice(8,8+m.page).arrayBuffer();
    if (await hash(raw) !== m.pageHash) throw Error('游戏文件校验失败，请重新选择完整资源包。');
    const urls = new Map();
    const mime = {png:'image/png',jpg:'image/jpeg',webp:'image/webp'};
    function imageURL(path) {
      if (urls.has(path)) return urls.get(path);
      const record = m.images[path], type = mime[path.split('.').pop()];
      if (!Array.isArray(record) || !type) return '';
      const [start,length] = record;
      if (start < 8+m.page || length <= 0 || start+length > m.end) return '';
      const url = URL.createObjectURL(source.slice(start,start+length,type));
      urls.set(path,url);
      return url;
    }
    const html = decoder.decode(raw).replace(/(url\(|href=")(Cards\/[\w./-]+\.(?:png|jpg|webp))(?=[)"])/g,
      (_,prefix,path) => prefix+imageURL(path));
    message('正在打开游戏…');
    $('Progress').value = 100;
    // Keep the same top-level origin and save keys as on the next visit.
    db?.close();
    if (manage) location.hash = '';
    document.open();
    window.OpenStoneAsset = imageURL;
    document.write(html);
    document.close();
  }
  async function restore() {
    validateBrowser();
    const m = await readManifest(await cache('get','ready'));
    message('正在读取本机资源…');
    const chunks = [];
    for (let i=0; i<m.blocks.length; i++) {
      const part = await cache('get',i);
      if (!(part instanceof Blob) || part.size !== Math.min(m.end-i*m.chunk,m.chunk))
        throw Error('缓存不完整，请重新选择资源包。');
      chunks.push(part);
      $('Progress').value = 98*chunks.length/m.blocks.length;
    }
    await launch(new Blob(chunks),m);
  }
  async function verifiedBlock(file,m,i) {
    const start = i*m.chunk;
    const part = await file.slice(start, Math.min(start+m.chunk,m.end)).arrayBuffer();
    if (await hash(part) !== m.blocks[i])
      throw Error('资源包校验失败，文件可能已损坏。请重新获取完整文件。');
    return part;
  }
  async function importFile(file) {
    message('正在核对资源包…');
    const {bytes,m} = await inspect(file);
    const remember = $('Remember').checked;
    let storing = !!db && remember;
    // A bad replacement must never erase an already working installation.
    if (storing && active) {
      for (let i=0; i<m.blocks.length; i++) {
        await verifiedBlock(file,m,i);
        $('Progress').value = 50*(i+1)/m.blocks.length;
        message('正在核对替换文件　'+Math.floor(100*(i+1)/m.blocks.length)+'%');
      }
    }
    const start = active && storing ? 50 : 0;
    if (storing) {
      try {
        await cache('clear');
        available(false);
      } catch (reason) { console.warn('Pack cache unavailable',reason.name, reason.message); storing = false }
    }
    try {
      for (let i=0; i<m.blocks.length; i++) {
        const part = await verifiedBlock(file,m,i);
        if (storing) {
          try { await rememberPart(new Blob([part]),i) }
          catch (reason) { console.warn('Pack cache unavailable',reason.name, reason.message); storing = false; await cache('clear').catch(()=>{}) }
        }
        const percent = start + Math.floor((99-start)*(i+1)/m.blocks.length);
        $('Progress').value = percent;
        message((storing?'校验并保存到本机':'正在校验')+'　'+percent+'%');
      }
      if (storing) {
        try { await rememberPart(bytes,'ready') }
        catch (reason) { console.warn('Pack cache unavailable',reason.name, reason.message); storing = false; await cache('clear').catch(()=>{}) }
      }
    } catch (e) {
      if (storing) await cache('clear').catch(()=>{});
      throw e;
    }
    if (remember && !storing) {
      message('浏览器无法保存缓存。本次可正常游玩，下次需重新选择文件。');
      await new Promise(done => setTimeout(done,1800));
    }
    await launch(file,m);
  }
  async function run(task) {
    if (busy) return;
    lock(true);
    try { await task() }
    catch (e) {
      if (!$('Pick')) throw e;
      message(e instanceof DOMException ? '无法读取文件或缓存，请保留本机资源包并重新选择。' : e.message);
      lock(false);
    }
  }
  $('Pick').onclick = () => $('File').click();
  $('File').onchange = () => {
    const file = $('File').files[0];
    $('File').value = '';
    if (file) run(()=>importFile(file));
  };
  $('Play').onclick = () => run(restore);
  $('Forget').onclick = () => run(async () => {
    await cache('clear');
    available(false);
    message('已移除游戏资源缓存。套牌、战绩和本机原文件均已保留。');
    lock(false);
  });
  for (const type of ['dragover','drop']) document.addEventListener(type, e => e.preventDefault());
  const drop = $('Drop');
  drop.ondragover = () => { if (!busy) drop.classList.add('dragging') };
  drop.ondragleave = e => { if (!drop.contains(e.relatedTarget)) drop.classList.remove('dragging') };
  document.addEventListener('drop', e => {
    drop.classList.remove('dragging');
    if (e.dataTransfer.files.length) run(()=>importFile(e.dataTransfer.files[0]));
  });
  run(async () => {
    validateBrowser();
    try {
      db = await database();
      available(!!await cache('get','ready'));
    } catch {
      db = null;
      $('Remember').checked = false;
      message('浏览器未开放缓存，可直接选择资源包游玩。');
    }
    if (active && !manage) return restore();
    if (active) message('此设备已保存游戏资源，可以直接继续。');
    lock(false);
    if (!db) $('Remember').disabled = true;
  });
})();
