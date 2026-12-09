// Loads the game bundle from text parts. Artwork images are stored as base64 text (the GitHub
// connector cannot upload binary files); they are decoded here into data: URLs before the game starts,
// and image/fetch requests for the artwork paths are redirected to those data: URLs.
(async () => {
  const artNames = [
    'chilli_ba6893b9.jpg', '_____9811787f.jpg', 'liam_84bff50e.jpg', 'gg_1f287e80.jpg',
    'kpp_32a6c508.jpg', 'IMG_0884__2__7ac2a616.jpeg', 'IMG_0885_e8ff80c7.jpeg', 'IMG_0888__1__e2de232a.jpeg'
  ];
  const artMap = new Map();
  await Promise.all(artNames.map(async (n) => {
    try {
      const r = await fetch('./assets/aistudio/' + n + '.b64');
      if (!r.ok) return;
      const b64 = (await r.text()).trim();
      artMap.set(n, 'data:image/webp;base64,' + b64);
    } catch (e) {}
  }));
  const remap = (u) => {
    if (typeof u !== 'string') return u;
    const clean = u.split('?')[0].split('#')[0];
    const idx = clean.lastIndexOf('/assets/aistudio/');
    if (idx === -1) return u;
    const name = clean.slice(idx + '/assets/aistudio/'.length);
    return artMap.get(name) || u;
  };
  try {
    const desc = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src');
    if (desc && desc.set) {
      Object.defineProperty(HTMLImageElement.prototype, 'src', {
        configurable: true,
        enumerable: desc.enumerable,
        get() { return desc.get.call(this); },
        set(v) { desc.set.call(this, remap(v)); }
      });
    }
    const origSetAttr = Element.prototype.setAttribute;
    Element.prototype.setAttribute = function (name, value) {
      if (this instanceof HTMLImageElement && String(name).toLowerCase() === 'src') value = remap(value);
      return origSetAttr.call(this, name, value);
    };
    const origFetch = window.fetch;
    window.fetch = function (input, init) {
      if (typeof input === 'string') input = remap(input);
      else if (input instanceof Request && remap(input.url) !== input.url) input = new Request(remap(input.url), input);
      return origFetch.call(this, input, init);
    };
  } catch (e) {}
  const names = ['./assets/app.part1.txt', './assets/app.part2.txt', './assets/app.part3.txt'];
  const parts = await Promise.all(names.map((u) => fetch(u).then((r) => { if (!r.ok) throw new Error('part ' + u); return r.text(); })));
  const blob = new Blob(parts, { type: 'text/javascript' });
  await new Promise((res, rej) => { const sc = document.createElement('script'); sc.src = URL.createObjectURL(blob); sc.onload = res; sc.onerror = () => rej(new Error('script load failed')); document.head.appendChild(sc); });
})().catch((e) => {
  document.body.insertAdjacentHTML('beforeend', '<p style="padding:20px;font-family:sans-serif">שגיאה בטעינת המשחק: ' + String(e) + '</p>');
});
